import { NextResponse } from "next/server";
import { joinUpload, mutateDb, readDb } from "@/lib/store";
import { ingestUploadedFile } from "@/lib/source-extractor";
import { DEFAULT_GEMINI_MODEL } from "@/lib/gemini-models";
import type { SourceMaterial } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);

    const singleFile = formData.get("file");
    if (files.length === 0 && singleFile instanceof File) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Select at least one file to upload." },
        { status: 400 }
      );
    }

    // Files too large for one request arrive in parts (see uploadFile in StudioClient).
    const uploadId = formData.get("uploadId");
    if (uploadId !== null) {
      const part = Number(formData.get("part"));
      const parts = Number(formData.get("parts"));
      if (
        !/^[\w-]{8,64}$/.test(String(uploadId)) ||
        !Number.isInteger(part) ||
        !Number.isInteger(parts) ||
        part < 0 ||
        part >= parts ||
        parts > 6
      ) {
        throw new Error("The upload was interrupted. Please try again.");
      }
      const [piece] = files;
      const whole = await joinUpload(
        String(uploadId),
        part,
        parts,
        new Uint8Array(await piece.arrayBuffer())
      );
      if (!whole) return NextResponse.json({ received: part + 1 });
      files.splice(0, files.length, new File([whole], piece.name, { type: piece.type }));
    }

    const customTitle = String(formData.get("title") || "").trim() || undefined;
    const db = await readDb();
    let nextCitation =
      db.sources.reduce((max, s) => Math.max(max, s.citationNumber), 0) + 1;

    const geminiApiKey =
      db.settings.geminiApiKey?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      undefined;
    const geminiModel = db.settings.geminiModel || DEFAULT_GEMINI_MODEL;

    const created: SourceMaterial[] = [];
    for (const file of files) {
      const arrayBuf = await file.arrayBuffer();
      const source = await ingestUploadedFile({
        fileName: file.name,
        mimeType: file.type,
        bytes: new Uint8Array(arrayBuf),
        citationNumber: nextCitation++,
        customTitle: files.length === 1 ? customTitle : undefined,
        geminiApiKey,
        geminiModel,
      });
      created.push(source);
    }

    await mutateDb((state) => {
      state.sources = [...created.slice().reverse(), ...state.sources];
    });

    return NextResponse.json({ sources: created }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process uploaded file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
