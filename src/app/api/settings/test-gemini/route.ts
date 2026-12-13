import { NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
import {
  DEFAULT_GEMINI_MODEL,
  generateGeminiWithFallback,
} from "@/lib/gemini-models";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      model?: string;
    };

    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.geminiApiKey?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      "";
    const requestedModel =
      body.model?.trim() || db.settings.geminiModel || DEFAULT_GEMINI_MODEL;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter a Gemini API key first." },
        { status: 400 }
      );
    }

    const started = Date.now();
    const { response, usedModel, migratedFrom } =
      await generateGeminiWithFallback({
        apiKey,
        preferredModel: requestedModel,
        runWithModel: (ai, model) =>
          ai.models.generateContent({
            model,
            contents: "Reply with the exact word: READY",
            config: { maxOutputTokens: 16, temperature: 0 },
          }),
      });

    if (migratedFrom) {
      await mutateDb((state) => {
        state.settings.geminiModel = usedModel;
      });
    }

    const latencyMs = Date.now() - started;
    const text = (response.text || "").trim();

    return NextResponse.json({
      ok: true,
      model: usedModel,
      migratedFrom,
      latencyMs,
      reply: text || "READY",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gemini API verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
