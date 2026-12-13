import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import { providerHttpError } from "@/lib/generator";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      model?: string;
    };

    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.openrouterApiKey?.trim() ||
      process.env.OPENROUTER_API_KEY?.trim() ||
      "";
    const model =
      body.model?.trim() ||
      db.settings.openrouterModel ||
      "openrouter/free";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter an OpenRouter API key (sk-or-v1-...) first." },
        { status: 400 }
      );
    }

    const started = Date.now();
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3101",
        "X-Title": "DraftLedger",
      },
      body: JSON.stringify({
        model,
        max_tokens: 24,
        temperature: 0,
        messages: [
          { role: "user", content: "Reply with the exact word: READY" },
        ],
      }),
    });

    const textBody = await res.text();
    if (!res.ok) {
      return NextResponse.json(
        { error: providerHttpError("OpenRouter", res.status, textBody).message },
        { status: 400 }
      );
    }

    const data = JSON.parse(textBody) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    const latencyMs = Date.now() - started;

    return NextResponse.json({
      ok: true,
      model: data.model || model,
      latencyMs,
      reply: (data.choices?.[0]?.message?.content || "READY").trim(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "OpenRouter verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
