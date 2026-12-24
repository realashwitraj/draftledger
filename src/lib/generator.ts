import type {
  AppSettings,
  CarouselSlide,
  ContentDraft,
  GroundedSegment,
  InfographicSpec,
  PersonaSlug,
  SourceMaterial,
  VoiceProfile,
} from "./types";
import { makeId } from "./store";
import {
  DEFAULT_GEMINI_MODEL,
  classifyGeminiError,
  generateGeminiWithFallback,
} from "./gemini-models";
import { aiTellPromptRules } from "./ai-tells";
import { cleanInfographic, cleanSlides } from "./ai-output";
import {
  extractFirstJsonObject,
  providerHttpError,
  sanitizeApiToken,
} from "./http-json";
import { fetchOpenRouterFreeFallbackModels } from "./ai-providers";
export { providerHttpError };

interface GenerateInput {
  persona: PersonaSlug;
  topic?: string;
  take: string;
  sources: SourceMaterial[];
  voiceProfile: VoiceProfile;
  settings?: AppSettings;
  carouselTheme?: ContentDraft["carouselTheme"];
  includeSourcesFooter?: boolean;
}

interface GeneratedPayload {
  postText: string;
  groundedSegments: GroundedSegment[];
  carouselSlides: CarouselSlide[];
  infographic: InfographicSpec;
  usedSources: SourceMaterial[];
  engine: ContentDraft["generationEngine"];
  model?: string;
  migratedGeminiModel?: string;
}

export function stripSourcesFooter(postText: string): string {
  return (postText || "")
    .replace(/\n{1,2}Sources:\n(?:\[\d+\]\s+.+(?:\n|$))+$/i, "")
    .trimEnd();
}

export function applySourcesFooter(
  postText: string,
  sources: SourceMaterial[],
  include: boolean
): string {
  const base = stripSourcesFooter(postText);
  if (!include || sources.length === 0) {
    return base;
  }
  const footerLines = sources.map((s) => {
    const ref = s.url ? ` — ${s.url}` : s.fileName ? ` (${s.fileName})` : "";
    return `[${s.citationNumber}] ${s.title}${ref}`;
  });
  return `${base}\n\nSources:\n${footerLines.join("\n")}`;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s%$]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4)
  );
}

function jaccardOverlap(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let hits = 0;
  for (const word of a) {
    if (b.has(word)) hits++;
  }
  return hits / Math.min(a.size, b.size);
}

export function evaluateGrounding(
  postText: string,
  take: string,
  sources: SourceMaterial[],
  topic?: string
): GroundedSegment[] {
  const bodyOnly = stripSourcesFooter(postText);
  const sentences = bodyOnly
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const povText = [topic || "", take || ""].filter(Boolean).join(" ");
  const povTokens = tokenize(povText);

  return sentences.map((sentence, idx) => {
    const sentTokens = tokenize(sentence);

    let bestSource: {
      source: SourceMaterial;
      score: number;
      excerpt: string;
    } | null = null;
    for (const source of sources) {
      const candidates = source.keyFacts.length
        ? source.keyFacts
        : [source.content.slice(0, 260)];
      for (const candidate of candidates) {
        const score = jaccardOverlap(sentTokens, tokenize(candidate));
        if (!bestSource || score > bestSource.score) {
          bestSource = { source, score, excerpt: candidate };
        }
      }
    }

    const povScore = jaccardOverlap(sentTokens, povTokens);

    if (bestSource && bestSource.score >= 0.25 && bestSource.score >= povScore) {
      return {
        id: `seg_${idx + 1}`,
        text: sentence,
        citation: {
          type: "source",
          sourceId: bestSource.source.id,
          citationNumber: bestSource.source.citationNumber,
          label: bestSource.source.title,
          excerpt: bestSource.excerpt,
        },
      };
    }

    if (povScore >= 0.18 || sentence.endsWith("?")) {
      return {
        id: `seg_${idx + 1}`,
        text: sentence,
        citation: {
          type: "pov",
          label: "Your topic & POV",
        },
      };
    }

    return {
      id: `seg_${idx + 1}`,
      text: sentence,
      citation: {
        type: "unverified",
        label: "Needs source or POV check",
      },
    };
  });
}

function splitTakeSentences(take: string, topic?: string): string[] {
  const source = take.trim() || (topic ? `Practical breakdown on ${topic.trim()}.` : "");
  const parts = source
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length ? parts : [source];
}

function shortenHeadline(text: string, maxLen = 64): string {
  const clean = text.replace(/^[0-9]+[\).\s-]+/, "").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function extractMetricBadge(text: string, fallbackIndex: number): string {
  const m = text.match(
    /\b(\d+(?:\.\d+)?%|\$\d[\d,.]*[KMB]?|\d+x|\d+\s*(?:of|\/)\s*\d+)\b/i
  );
  if (m) return m[1].toUpperCase();
  return `PILLAR 0${fallbackIndex + 1}`;
}

function deterministicSynthesize(input: GenerateInput): GeneratedPayload {
  const takeParts = splitTakeSentences(input.take, input.topic);
  const topicText = input.topic?.trim();
  const hook =
    input.take.trim().length > 0
      ? takeParts[0] || input.take.trim()
      : topicText
        ? `What actually matters when evaluating ${topicText}:`
        : "What field work actually teaches us:";
  const framing =
    takeParts[1] ||
    (topicText
      ? `Anchor decisions on ${topicText} in verifiable evidence, not noise.`
      : "Real work outperforms polished templates every time.");

  const allFacts: { fact: string; source: SourceMaterial }[] = [];
  for (const src of input.sources) {
    const facts = src.keyFacts.length
      ? src.keyFacts
      : [src.content.slice(0, 220)];
    for (const fact of facts.slice(0, 4)) {
      allFacts.push({ fact, source: src });
    }
  }

  const topFacts = allFacts.slice(0, 3);
  const leadEvidence = topFacts[0]?.fact || "";
  const supportingFacts = topFacts.slice(1, 3);

  // Plain prose: the take, the source facts as their own paragraphs, then the framing line.
  const lines: string[] = [
    topicText && input.take.trim().length > 0 ? `On ${topicText}: ${hook}` : hook,
  ];
  if (leadEvidence) {
    lines.push("", `What I keep coming back to: ${leadEvidence}`);
  }
  supportingFacts.forEach((item) => {
    lines.push("", item.fact);
  });
  lines.push("", framing);

  const postText = applySourcesFooter(
    lines.join("\n"),
    input.sources,
    Boolean(input.includeSourcesFooter)
  );
  const groundedSegments = evaluateGrounding(
    postText,
    input.take,
    input.sources,
    input.topic
  );

  const personaLabel =
    input.persona === "founders"
      ? "FOUNDERS & CONSULTANTS"
      : input.persona === "b2b-teams"
        ? "B2B STRATEGY"
        : input.persona === "agencies"
          ? "AGENCY BRIEF"
          : "PRACTITIONER MEMO";

  const pillarNames = ["01 / DIAGNOSIS", "02 / FRICTION", "03 / LEVERAGE"];
  const pillarHeadings = [
    "What buyers actually notice",
    "Where trust quietly erodes",
    "What moves the needle",
  ];

  const pillarCount = topFacts.length || 1;
  const dimensions = `${pillarCount} ${pillarCount === 1 ? "dimension" : "non-overlapping dimensions"}`;

  const carouselSlides: CarouselSlide[] = [
    {
      index: 0,
      kind: "cover",
      kicker: `${personaLabel} · MECE FIELD BRIEF`,
      headline: shortenHeadline(topicText || hook, 74),
      body: framing,
      metricBadge: input.sources.length
        ? `${input.sources.length} CITED SOURCE${input.sources.length === 1 ? "" : "S"}`
        : "POINT OF VIEW",
      citationTag: "[POV] Governing thesis",
    },
    {
      index: 1,
      kind: "insight",
      kicker: "SITUATION & COMPLICATION",
      headline: "Why surface-level playbooks miss the mark",
      body: `Most teams treat LinkedIn as a volume game. In reality, ${framing.charAt(0).toLowerCase()}${framing.slice(1)}`,
      metricBadge: `${pillarCount} MECE PILLAR${pillarCount === 1 ? "" : "S"}`,
      citationTag: "[POV] Framing",
    },
    ...(topFacts.length
      ? topFacts.map((item, idx) => ({
          index: idx + 2,
          kind: "evidence" as const,
          kicker: pillarNames[idx] || `0${idx + 1} / PILLAR`,
          headline: shortenHeadline(item.fact, 56),
          body: item.fact,
          metricBadge: extractMetricBadge(item.fact, idx),
          proofQuote: `Cited from ${item.source.title}`,
          citationTag: `[${item.source.citationNumber}] ${shortenHeadline(item.source.title, 34)}`,
        }))
      : [
          {
            index: 2,
            kind: "evidence" as const,
            kicker: "01 / CORE OBSERVATION",
            headline: shortenHeadline(framing, 56),
            body: framing,
            metricBadge: "PILLAR 01",
            citationTag: "[POV] Your take",
          },
        ]),
    {
      index: (topFacts.length || 1) + 2,
      kind: "matrix",
      kicker: "MECE DECISION CONTRAST",
      headline: "Generic volume vs. source-grounded specificity",
      body: "Old habit: publish abstract checklists to hit a quota. Grounded approach: pair one real field observation with an honest point of view—and approve every line.",
      metricBadge: "BEFORE → AFTER",
      citationTag: "[POV] Synthesis",
    },
    {
      index: (topFacts.length || 1) + 3,
      kind: "cta",
      kicker: "NEXT STEP",
      headline: "Stand behind every word you ship.",
      body: `${framing} Review each citation, export your visual, and queue with intent.`,
      metricBadge: "HUMAN-APPROVED",
      citationTag: "[POV] Sign-off",
    },
  ];

  const infographicItems = (
    topFacts.length
      ? topFacts
      : [{ fact: framing, source: input.sources[0] }]
  ).map((entry, idx) => ({
    label: pillarNames[idx] || `0${idx + 1} · PILLAR`,
    metric: extractMetricBadge(entry.fact, idx),
    heading: pillarHeadings[idx] || shortenHeadline(entry.fact, 40),
    detail: entry.fact,
    contrastOld:
      idx === 0
        ? "Chasing posting frequency"
        : idx === 1
          ? "Generic AI templates"
          : "Broad motivational advice",
    citationTag: entry.source ? `[${entry.source.citationNumber}] Source` : "[POV]",
  }));

  const sourceTitles = input.sources
    .map((s) => `[${s.citationNumber}] ${s.title}`)
    .join(" · ");

  const infographic: InfographicSpec = {
    kicker: `${personaLabel} · MECE SYNTHESIS`,
    title: shortenHeadline(topicText || hook, 64),
    subtitle: input.sources.length
      ? `${dimensions} grounded across ${input.sources.length} source${input.sources.length === 1 ? "" : "s"}`
      : `${dimensions} from your point of view`,
    layout: "mece-tree",
    items: infographicItems,
    takeaway: framing,
    footerLabel: sourceTitles || "Grounded in your point of view",
  };

  return {
    postText,
    groundedSegments,
    carouselSlides,
    infographic,
    usedSources: input.sources,
    engine: "grounded-synthesizer",
    model: "grounded-synthesizer",
  };
}

interface ParsedLlmPayload {
  postText: string;
  carouselSlides: CarouselSlide[];
  infographic?: InfographicSpec;
}

interface RawGroundingMetadata {
  groundingChunks?: Array<{
    web?: {
      uri?: string;
      title?: string;
    };
  }>;
  groundingSupports?: Array<{
    segment?: { text?: string };
    groundingChunkIndices?: number[];
  }>;
  webSearchQueries?: string[];
}

function extractGeminiSearchSources(
  metadata: RawGroundingMetadata | undefined,
  existingSources: SourceMaterial[]
): SourceMaterial[] {
  if (!metadata?.groundingChunks?.length) return [];

  const existingUrls = new Set(
    existingSources.map((s) => s.url).filter(Boolean) as string[]
  );
  let nextCitation =
    existingSources.reduce((m, s) => Math.max(m, s.citationNumber), 0) + 1;

  const byUrl = new Map<
    string,
    { title: string; uri: string; snippets: string[] }
  >();

  metadata.groundingChunks.forEach((chunk, chunkIdx) => {
    const uri = chunk.web?.uri?.trim();
    if (!uri || existingUrls.has(uri)) return;
    const title = (chunk.web?.title || "").trim() || uri;

    const supportSnippets: string[] = [];
    for (const sup of metadata.groundingSupports || []) {
      const indices = sup.groundingChunkIndices || [];
      const segText = sup.segment?.text?.trim();
      if (segText && indices.includes(chunkIdx)) {
        supportSnippets.push(segText);
      }
    }

    const existing = byUrl.get(uri);
    if (existing) {
      for (const snip of supportSnippets) {
        if (!existing.snippets.includes(snip)) existing.snippets.push(snip);
      }
    } else {
      byUrl.set(uri, { title, uri, snippets: supportSnippets });
    }
  });

  const searchSources: SourceMaterial[] = [];
  for (const entry of byUrl.values()) {
    let domain = "google-search";
    try {
      domain = new URL(entry.uri).hostname.replace(/^www\./, "");
    } catch {
      // keep fallback
    }
    const keyFacts = entry.snippets.slice(0, 6);
    searchSources.push({
      id: makeId("src"),
      citationNumber: nextCitation++,
      kind: "url",
      extractionMethod: "gemini-search",
      title: entry.title,
      url: entry.uri,
      domain,
      content:
        keyFacts.join("\n\n") ||
        `Google Search source referenced during Gemini synthesis (${entry.title}).`,
      keyFacts: keyFacts.length
        ? keyFacts
        : [`Referenced via Google Search: ${entry.title}`],
      createdAt: new Date().toISOString(),
    });
  }

  return searchSources;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseChatJsonResponse(rawBody: string, providerName: string, fallbackModel: string) {
  if (!rawBody.trim()) {
    throw new Error(`${providerName} returned an empty response body.`);
  }
  const data = JSON.parse(rawBody) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  return {
    content: data.choices?.[0]?.message?.content || "",
    model: data.model || fallbackModel,
  };
}

async function callOpenAiCompatibleChat(params: {
  url: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  extraHeaders?: Record<string, string>;
  providerName: string;
}): Promise<{ content: string; model: string }> {
  const cleanKey = sanitizeApiToken(params.apiKey, params.providerName);
  const baseBody: Record<string, unknown> = {
    model: params.model,
    temperature: 0.45,
    messages: [
      { role: "system", content: params.systemPrompt },
      { role: "user", content: params.userPrompt },
    ],
  };

  const send = async (useJsonFormat: boolean) => {
    const res = await fetch(params.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        "Content-Type": "application/json",
        ...(params.extraHeaders || {}),
      },
      body: JSON.stringify(
        useJsonFormat
          ? { ...baseBody, response_format: { type: "json_object" } }
          : baseBody
      ),
    });
    const text = await res.text().catch(() => "");
    return { res, text };
  };

  let attempt = await send(true);

  // Brief retry once on transient upstream 429 / 502 / 503
  if (
    !attempt.res.ok &&
    (attempt.res.status === 429 ||
      attempt.res.status === 502 ||
      attempt.res.status === 503)
  ) {
    const retryAfterSec = Number(attempt.res.headers.get("retry-after") || "0");
    const delayMs =
      retryAfterSec > 0 && retryAfterSec <= 2 ? retryAfterSec * 1000 : 650;
    await sleep(delayMs);
    attempt = await send(true);
  }

  if (
    !attempt.res.ok &&
    (attempt.res.status === 400 || attempt.res.status === 422)
  ) {
    // Reasoning models such as o3 only accept the default temperature.
    if (attempt.text.includes("temperature")) {
      delete baseBody.temperature;
      attempt = await send(true);
    }
    const lower = attempt.res.ok ? "" : attempt.text.toLowerCase();
    if (lower.includes("response_format") || lower.includes("json")) {
      attempt = await send(false);
    }
  }

  if (!attempt.res.ok) {
    throw providerHttpError(
      params.providerName,
      attempt.res.status,
      attempt.text
    );
  }

  return parseChatJsonResponse(attempt.text, params.providerName, params.model);
}

async function callOpenRouterWithFallback(params: {
  apiKey: string;
  preferredModel: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<{ rawJson: string; actualModel: string }> {
  const cleanKey = sanitizeApiToken(params.apiKey, "OpenRouter");
  const extraHeaders = {
    "HTTP-Referer":
      process.env.NEXT_PUBLIC_SITE_URL || "https://draftledger-eight.vercel.app",
    "X-Title": "DraftLedger",
  };

  const candidates = [params.preferredModel];
  const allowFreePool =
    params.preferredModel === "openrouter/free" ||
    params.preferredModel === "openrouter/auto" ||
    params.preferredModel.endsWith(":free");

  if (allowFreePool) {
    const backups = await fetchOpenRouterFreeFallbackModels(
      cleanKey,
      params.preferredModel,
      3
    );
    for (const b of backups) {
      if (!candidates.includes(b)) candidates.push(b);
    }
  }

  const errors: string[] = [];
  for (const model of candidates) {
    try {
      const { content, model: resolvedModel } = await callOpenAiCompatibleChat({
        url: "https://openrouter.ai/api/v1/chat/completions",
        apiKey: cleanKey,
        model,
        systemPrompt: params.systemPrompt,
        userPrompt: params.userPrompt,
        providerName: "OpenRouter",
        extraHeaders,
      });
      const jsonObj = extractFirstJsonObject(content);
      if (!jsonObj) {
        errors.push(`${model}: returned non-JSON output`);
        continue;
      }
      const parsed = JSON.parse(jsonObj) as ParsedLlmPayload;
      if (
        typeof parsed.postText !== "string" ||
        !Array.isArray(parsed.carouselSlides)
      ) {
        errors.push(`${model}: missed postText or carouselSlides fields`);
        continue;
      }
      return { rawJson: jsonObj, actualModel: resolvedModel };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${model}: ${msg}`);
      if (msg.includes("rejected the API key")) {
        throw err;
      }
    }
  }

  const allRateLimited = errors.every((e) => e.includes("429"));
  if (allRateLimited) {
    throw new Error(
      `OpenRouter upstream rate limit (HTTP 429) on ${candidates.join(", ")}. Retry in 30–60s, select another model in Connections, or switch Engine to Built-in Grounded Synthesizer.`
    );
  }
  throw new Error(errors.join(" | "));
}

async function synthesizeWithLlm(
  input: GenerateInput
): Promise<GeneratedPayload | null> {
  const settings = input.settings;
  const geminiKey =
    settings?.geminiApiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || "";
  const openrouterKey =
    settings?.openrouterApiKey?.trim() ||
    process.env.OPENROUTER_API_KEY?.trim() ||
    "";
  const openAiKey =
    settings?.openaiApiKey?.trim() || process.env.OPENAI_API_KEY?.trim() || "";
  const anthropicKey =
    settings?.anthropicApiKey?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    "";

  const preferred = settings?.preferredAiProvider || "auto";
  if (preferred === "grounded-synthesizer") return null;

  type ActiveProvider = "gemini" | "openrouter" | "openai" | "anthropic";
  const PROVIDER_LABELS: Record<ActiveProvider, string> = {
    gemini: "Gemini",
    openrouter: "OpenRouter",
    openai: "OpenAI",
    anthropic: "Anthropic",
  };
  const providerQueue: ActiveProvider[] = [];

  if (preferred === "gemini") {
    if (!geminiKey) throw new Error("Gemini is selected, but no Gemini API key is configured.");
    providerQueue.push("gemini");
  } else if (preferred === "openrouter") {
    if (!openrouterKey) throw new Error("OpenRouter is selected, but no OpenRouter API key is configured.");
    providerQueue.push("openrouter");
  } else if (preferred === "openai") {
    if (!openAiKey) throw new Error("OpenAI is selected, but no OpenAI API key is configured.");
    providerQueue.push("openai");
  } else if (preferred === "anthropic") {
    if (!anthropicKey) throw new Error("Anthropic is selected, but no Anthropic API key is configured.");
    providerQueue.push("anthropic");
  } else {
    if (geminiKey) providerQueue.push("gemini");
    if (openrouterKey) providerQueue.push("openrouter");
    if (openAiKey) providerQueue.push("openai");
    if (anthropicKey) providerQueue.push("anthropic");
  }

  const openrouterModelSetting =
    settings?.openrouterModel?.trim() || process.env.OPENROUTER_MODEL || "openrouter/free";

  if (providerQueue.length === 0) return null;

  const systemPrompt = `You are DraftLedger, an editorial strategy and LinkedIn writing partner built by Ashwit Raj.
Write with genuine human warmth, sharp judgment, and rigorous MECE (Mutually Exclusive, Collectively Exhaustive) structure.

Editorial & Grounding Standards:
1. HUMAN VOICE (postText): Write like the author typing a post themselves, not like a content marketer or an AI assistant.
   - First person. Open with a concrete moment, number, or opinion from the POV or sources, never a generic scene-setter.
   - Plain everyday words. Mix short and long sentences. Normal paragraphs of 1-3 sentences; do not put every sentence on its own line.
   - Make one or two points well. Do NOT announce frameworks or counts ("three factors", "3 pillars", "Here are 5 lessons"), and no bold headers or bullet lists in the post.
   - At most one em dash, at most one exclamation mark, no emojis, at most two hashtags.
   - End on the sharpest specific point. Only ask a question if it is specific to this post, never generic engagement bait.
   - These patterns mark text as AI-written and are checked after generation; avoid all of them:
${aiTellPromptRules()}
2. MECE STRUCTURE (carousel and infographic only): Organize the deck and infographic into 3 distinct, non-overlapping dimensions (e.g., Diagnosis / Friction / Leverage, or People / Process / Proof). The same plain-language and no-cliché rules apply to every slide and infographic line.
3. STRICT GROUNDING: Never invent numbers, percentages, or anecdotes not present in the attached sources, Google Search results, or the user's POV/topic. Reuse key facts accurately so sentence-level citation checks match. Do NOT append a "Sources:" bibliography block inside postText (DraftLedger appends it automatically when requested).
4. DESIGN-INTENSIVE DECK & INFOGRAPHIC:
   - "carouselSlides": 6 to 7 crisp slides following a narrative arc:
     * slide 0 ("cover"): bold thesis headline + subtle subhead + metricBadge (e.g. "3 FIELD SIGNALS")
     * slide 1 ("insight"): Situation & Complication — why the status quo stalls
     * slides 2..4 ("evidence"): 3 MECE pillars, each with a concise metricBadge (like "11 / 14", "4X LIFT", or "PILLAR 01"), crisp headline, humane explanation, proofQuote (direct anchor from source), and citationTag ("[1] Source Name")
     * slide 5 ("matrix"): Before -> After contrast summarizing the strategic shift
     * slide 6 ("cta"): Humane closing takeaway & question
   - "infographic": MECE visual specification with layout "mece-tree" | "matrix" | "scqa", 3 non-overlapping items each containing: label, metric (short 2-8 char badge like "11/14" or "4X"), heading, detail, contrastOld (what weak teams do instead), and citationTag.

Return strictly valid JSON matching:
{
  "postText": string,
  "carouselSlides": Array<{ "index": number, "kind": "cover"|"insight"|"evidence"|"matrix"|"cta", "kicker": string, "headline": string, "body": string, "metricBadge": string, "proofQuote"?: string, "citationTag": string }>,
  "infographic": { "kicker": string, "title": string, "subtitle": string, "layout": "mece-tree"|"matrix"|"scqa", "items": Array<{ "label": string, "metric": string, "heading": string, "detail": string, "contrastOld": string, "citationTag": string }>, "takeaway": string, "footerLabel": string }
}`;

  // Up to about 60,000 characters in total, so a few long files are passed in full.
  const excerptLength = Math.max(
    4500,
    Math.floor(60_000 / Math.max(1, input.sources.length))
  );
  const sourcesText = input.sources
    .map(
      (s) =>
        `[${s.citationNumber}] ${s.title} (${s.kind}${s.fileName ? `, file: ${s.fileName}` : ""}${s.url ? `, url: ${s.url}` : ""}):\nKey facts:\n${s.keyFacts.map((f) => `- ${f}`).join("\n")}\nFull Excerpt:\n${s.content.slice(0, excerptLength)}`
    )
    .join("\n\n");

  const userPrompt = `Persona: ${input.persona}
Author Role & Context: ${input.voiceProfile.roleTitle}
Target Buyers / Audience: ${input.voiceProfile.audience}
Voice & Editorial Rules: ${input.voiceProfile.toneRules.join(" | ")}
Author Writing Samples (mirror this exact cadence, sentence rhythm, and restraint):
${input.voiceProfile.samplePosts}

Post Topic:
${input.topic?.trim() || "(Infer directly from Author POV & Attached Sources)"}

Author's Point of View (POV) on this Topic:
${input.take.trim() || "(Derive a sharp, grounded practitioner perspective directly from the topic and attached sources)"}

Attached Sources:
${sourcesText || "(none)"}

Synthesize:
1. A LinkedIn text post in the author's own voice (under 1,900 chars), following the HUMAN VOICE rules, anchored on the topic, the author's POV, and the sources (or live Google Search research if enabled).
2. A 6-7 slide MECE Carousel deck with metric badges and proof quotes.
3. A 3-pillar MECE Infographic spec with contrastOld comparisons.`;

  let chosen: ActiveProvider = providerQueue[0];
  let rawJson = "";
  let usedModel = "";
  let migratedGeminiModel: string | undefined;
  let allSources: SourceMaterial[] = [...input.sources];
  let parsed: ParsedLlmPayload | null = null;
  const providerErrors: string[] = [];
  let authFailedProvider: ActiveProvider | null = null;

  for (const candidateProvider of providerQueue) {
    // A rejected key will not work on a retry.
    if (candidateProvider === authFailedProvider) continue;
    try {
      chosen = candidateProvider;
      rawJson = "";
      usedModel = "";
      migratedGeminiModel = undefined;
      allSources = [...input.sources];

      if (candidateProvider === "gemini") {
        const requestedModel =
          settings?.geminiModel?.trim() ||
          process.env.GEMINI_MODEL ||
          DEFAULT_GEMINI_MODEL;

        const depth = settings?.geminiResearchDepth || "mece-executive";
        const thinkingBudget =
          depth === "mece-executive" ? 8192 : depth === "deep" ? 2048 : 0;

        const { response, usedModel: actualModel, migratedFrom } =
          await generateGeminiWithFallback({
            apiKey: geminiKey,
            preferredModel: requestedModel,
            runWithModel: async (ai, model) => {
              const baseConfig: Record<string, unknown> = {
                systemInstruction: systemPrompt,
                responseMimeType: "application/json",
                temperature: 0.45,
              };

              if (settings?.geminiUseGoogleSearch) {
                baseConfig.tools = [{ googleSearch: {} }];
              }

              const withThinking =
                thinkingBudget > 0 &&
                (model.includes("2.5") || model.includes("3."))
                  ? { ...baseConfig, thinkingConfig: { thinkingBudget } }
                  : baseConfig;

              try {
                return await ai.models.generateContent({
                  model,
                  contents: userPrompt,
                  config: withThinking as Parameters<
                    typeof ai.models.generateContent
                  >[0]["config"],
                });
              } catch (innerErr) {
                // Only retry without thinking/Search for config errors; auth, model, and capacity errors go straight to the caller.
                if (
                  classifyGeminiError(innerErr).kind === "other" &&
                  (withThinking !== baseConfig || baseConfig.tools)
                ) {
                  if (baseConfig.tools) {
                    try {
                      return await ai.models.generateContent({
                        model,
                        contents: userPrompt,
                        config: {
                          systemInstruction: systemPrompt,
                          tools: [{ googleSearch: {} }],
                          temperature: 0.45,
                        } as Parameters<
                          typeof ai.models.generateContent
                        >[0]["config"],
                      });
                    } catch {
                      // Fall through to plain JSON generation without Search tool
                    }
                  }
                  return await ai.models.generateContent({
                    model,
                    contents: userPrompt,
                    config: {
                      systemInstruction: systemPrompt,
                      responseMimeType: "application/json",
                      temperature: 0.45,
                    },
                  });
                }
                throw innerErr;
              }
            },
          });

        usedModel = actualModel;
        migratedGeminiModel = migratedFrom ? actualModel : undefined;
        rawJson = response.text || "";

        const rawCandidate = response.candidates?.[0] as
          | { groundingMetadata?: RawGroundingMetadata }
          | undefined;
        const searchSources = extractGeminiSearchSources(
          rawCandidate?.groundingMetadata,
          input.sources
        );
        if (searchSources.length > 0) {
          allSources = [...input.sources, ...searchSources];
        }
      } else if (candidateProvider === "openrouter") {
        const result = await callOpenRouterWithFallback({
          apiKey: openrouterKey,
          preferredModel: openrouterModelSetting,
          systemPrompt,
          userPrompt,
        });
        rawJson = result.rawJson;
        usedModel = result.actualModel;
      } else if (candidateProvider === "openai") {
        const requestedOpenAi =
          settings?.openaiModel?.trim() || process.env.OPENAI_MODEL || "gpt-4o";
        const result = await callOpenAiCompatibleChat({
          url: "https://api.openai.com/v1/chat/completions",
          apiKey: openAiKey,
          model: requestedOpenAi,
          systemPrompt,
          userPrompt,
          providerName: "OpenAI",
        });
        rawJson = result.content;
        usedModel = result.model;
      } else if (candidateProvider === "anthropic") {
        usedModel =
          settings?.anthropicModel?.trim() ||
          process.env.ANTHROPIC_MODEL ||
          "claude-opus-5-5";
        const cleanAnthropicKey = sanitizeApiToken(anthropicKey, "Anthropic");
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "x-api-key": cleanAnthropicKey,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: usedModel,
            // Current models always think, and thinking counts toward max_tokens.
            max_tokens: 16000,
            system: systemPrompt,
            messages: [{ role: "user", content: userPrompt }],
          }),
        });
        if (!res.ok) {
          throw providerHttpError(
            "Anthropic",
            res.status,
            await res.text().catch(() => "")
          );
        }
        const data = (await res.json()) as {
          stop_reason?: string;
          content?: Array<{ type: string; text?: string }>;
        };
        // content[0] is a thinking block on current models; take the text blocks.
        rawJson = (data.content || [])
          .filter((b) => b.type === "text")
          .map((b) => b.text || "")
          .join("");
        if (data.stop_reason === "max_tokens" || data.stop_reason === "refusal") {
          throw new Error(
            `Anthropic stopped early (stop_reason: ${data.stop_reason}).`
          );
        }
      }

      if (!rawJson.trim()) {
        throw new Error(`${PROVIDER_LABELS[candidateProvider]} returned an empty response.`);
      }
      const jsonText = extractFirstJsonObject(rawJson);
      if (!jsonText) {
        throw new Error(`${PROVIDER_LABELS[candidateProvider]} returned an unexpected non-JSON response.`);
      }
      try {
        parsed = JSON.parse(jsonText) as ParsedLlmPayload;
      } catch {
        throw new Error(`${PROVIDER_LABELS[candidateProvider]} returned malformed JSON.`);
      }
      if (
        typeof parsed.postText !== "string" ||
        !Array.isArray(parsed.carouselSlides)
      ) {
        throw new Error(
          `${PROVIDER_LABELS[candidateProvider]}${usedModel ? ` (${usedModel})` : ""} response missed required postText or carouselSlides fields. Got keys: ${Object.keys(parsed).join(", ") || "none"}.`
        );
      }
      providerErrors.length = 0;
      break;
    } catch (providerErr) {
      parsed = null;
      const label = PROVIDER_LABELS[candidateProvider];
      const msg =
        providerErr instanceof Error ? providerErr.message : String(providerErr);
      // In auto mode keep every provider's failure, so an earlier bad key is not hidden by a later one.
      if (msg.includes("rejected the API key")) authFailedProvider = candidateProvider;
      providerErrors.push(msg.startsWith(label) ? msg : `${label}: ${msg}`);
    }
  }

  if (!parsed) {
    throw new Error(providerErrors.join(" | "));
  }

  const finalPostText = applySourcesFooter(
    parsed.postText,
    allSources,
    Boolean(input.includeSourcesFooter)
  );

  return {
    postText: finalPostText,
    groundedSegments: evaluateGrounding(
      finalPostText,
      input.take,
      allSources,
      input.topic
    ),
    carouselSlides: cleanSlides(parsed.carouselSlides),
    // The preview reads infographic.title/items; fall back if the model left it out.
    infographic: parsed.infographic?.items?.length
      ? cleanInfographic(parsed.infographic)
      : deterministicSynthesize(input).infographic,
    usedSources: allSources,
    engine: chosen,
    model: usedModel,
    migratedGeminiModel,
  };
}

export async function generateGroundedDraft(
  input: GenerateInput
): Promise<{ draft: ContentDraft; migratedGeminiModel?: string }> {
  const llmResult = await synthesizeWithLlm(input);
  const generated = llmResult ?? deterministicSynthesize(input);

  const now = new Date().toISOString();
  const draft: ContentDraft = {
    id: makeId("draft"),
    persona: input.persona,
    ...(input.topic?.trim() ? { topic: input.topic.trim() } : {}),
    take: input.take.trim(),
    includeSourcesFooter: Boolean(input.includeSourcesFooter),
    voiceNotes: input.voiceProfile.toneRules.join(" · "),
    sources: generated.usedSources,
    postText: generated.postText,
    groundedSegments: generated.groundedSegments,
    carouselSlides: generated.carouselSlides,
    carouselTheme: input.carouselTheme || "paper",
    infographic: generated.infographic,
    status: "draft",
    preferredFormat: "post",
    generationEngine: generated.engine,
    generationModel: generated.model,
    createdAt: now,
    updatedAt: now,
  };

  return {
    draft,
    migratedGeminiModel: generated.migratedGeminiModel,
  };
}
