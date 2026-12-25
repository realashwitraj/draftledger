import { NextResponse } from "next/server";
import { readDb, sanitizeSettings } from "@/lib/store";
import { isLiveLinkedInConfigured } from "@/lib/linkedin";
import { autoSend, sweepDueScheduledDrafts } from "@/lib/scheduler";

export async function GET() {
  try {
    await sweepDueScheduledDrafts();
    const db = await readDb();
    const { accessToken: _redacted, ...safeLinkedIn } = db.linkedin;
    const safeSettings = sanitizeSettings(db.settings);

    const activeProvider =
      safeSettings.preferredAiProvider !== "auto"
        ? safeSettings.preferredAiProvider
        : safeSettings.hasGeminiKey
          ? "gemini"
          : safeSettings.hasOpenrouterKey
            ? "openrouter"
            : safeSettings.hasOpenaiKey
              ? "openai"
              : safeSettings.hasAnthropicKey
                ? "anthropic"
                : "grounded-synthesizer";

    return NextResponse.json({
      drafts: db.drafts.map((d) => ({
        ...d,
        scheduledInfographicPng: undefined,
      })),
      sources: db.sources,
      linkedin: safeLinkedIn,
      voiceProfile: db.voiceProfile,
      settings: safeSettings,
      capabilities: {
        liveLinkedInConfigured: isLiveLinkedInConfigured(db.settings),
        llmProvider: activeProvider,
        autoSend,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load workspace.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
