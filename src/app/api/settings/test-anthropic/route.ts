import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import {
  DEFAULT_ANTHROPIC_MODEL,
  verifyAnthropicKey,
} from "@/lib/ai-providers";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      model?: string;
    };

    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.anthropicApiKey?.trim() ||
      process.env.ANTHROPIC_API_KEY?.trim() ||
      "";
    const model =
      body.model?.trim() ||
      db.settings.anthropicModel?.trim() ||
      DEFAULT_ANTHROPIC_MODEL;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter an Anthropic Claude API key (sk-ant-...) first." },
        { status: 400 }
      );
    }

    const result = await verifyAnthropicKey(apiKey, model);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Anthropic API verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
