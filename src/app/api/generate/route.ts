import { NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
import { generateGroundedDraft } from "@/lib/generator";
import { createTextSource, ingestUrlSource } from "@/lib/source-extractor";
import type {
  CarouselTheme,
  PersonaSlug,
  SourceMaterial,
  VoiceProfile,
} from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      persona?: PersonaSlug;
      topic?: string;
      take?: string;
      sourceIds?: string[];
      includeSourcesFooter?: boolean;
      newSource?: {
        kind: "url" | "note" | "transcript";
        url?: string;
        title?: string;
        content?: string;
      };
      voiceProfile?: Partial<VoiceProfile>;
      carouselTheme?: CarouselTheme;
    };

    const topic = (body.topic || "").trim();
    const take = (body.take || "").trim();
    if (topic.length < 3 && take.length < 10) {
      return NextResponse.json(
        {
          error:
            "Enter a topic or at least a sentence or two describing your point of view.",
        },
        { status: 400 }
      );
    }

    const db = await readDb();
    let attachedSources: SourceMaterial[] = db.sources.filter((s) =>
      (body.sourceIds || []).includes(s.id)
    );

    if (body.newSource) {
      const nextCitation =
        db.sources.reduce((max, s) => Math.max(max, s.citationNumber), 0) + 1;
      const created =
        body.newSource.kind === "url"
          ? await ingestUrlSource(body.newSource.url || "", nextCitation)
          : createTextSource({
              kind: body.newSource.kind,
              title: body.newSource.title || "",
              content: body.newSource.content || "",
              citationNumber: nextCitation,
            });
      await mutateDb((state) => {
        state.sources.unshift(created);
      });
      attachedSources = [created, ...attachedSources];
    }

    const indexedSources = attachedSources.map((src, idx) => ({
      ...src,
      citationNumber: idx + 1,
    }));

    const persona: PersonaSlug =
      body.persona || db.voiceProfile.persona || "founders";
    const mergedVoiceProfile: VoiceProfile = {
      ...db.voiceProfile,
      ...body.voiceProfile,
      persona,
    };

    const { draft, migratedGeminiModel } = await generateGroundedDraft({
      persona,
      topic: topic || undefined,
      take,
      sources: indexedSources,
      voiceProfile: mergedVoiceProfile,
      settings: db.settings,
      carouselTheme: body.carouselTheme,
      includeSourcesFooter: Boolean(body.includeSourcesFooter),
    });

    await mutateDb((state) => {
      state.voiceProfile = mergedVoiceProfile;
      if (migratedGeminiModel) {
        state.settings.geminiModel = migratedGeminiModel;
      }
      state.drafts.unshift(draft);
    });

    return NextResponse.json(
      { draft, migratedGeminiModel },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate content.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
