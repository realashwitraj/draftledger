import { NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
import { createTextSource, ingestUrlSource } from "@/lib/source-extractor";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ sources: db.sources });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      kind?: "url" | "note" | "transcript";
      url?: string;
      title?: string;
      content?: string;
    };

    const db = await readDb();
    const nextCitation =
      db.sources.reduce((max, s) => Math.max(max, s.citationNumber), 0) + 1;

    const source =
      body.kind === "url"
        ? await ingestUrlSource(body.url || "", nextCitation)
        : createTextSource({
            kind: body.kind === "transcript" ? "transcript" : "note",
            title: body.title || "",
            content: body.content || "",
            citationNumber: nextCitation,
          });

    await mutateDb((state) => {
      state.sources.unshift(source);
    });

    return NextResponse.json({ source }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to add source material.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing source id." }, { status: 400 });
  }

  await mutateDb((state) => {
    state.sources = state.sources.filter((s) => s.id !== id);
  });

  return NextResponse.json({ ok: true });
}
