import { NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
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
