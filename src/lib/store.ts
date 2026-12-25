import { cleanInfographic, cleanSlides } from "./ai-output";
import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { cookies } from "next/headers";
import type {
  AppSettings,
  ContentDraft,
  DatabaseState,
  LinkedInConnection,
  SourceMaterial,
  VoiceProfile,
  WaitlistEntry,
} from "./types";
import { getRedis, hasUpstashRedis } from "./redis";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "draftledger.json");

// Hosted / Redis mode: each workspace is stored in Upstash Redis via @upstash/redis.
// Locally without Redis env vars configured, there is one workspace in .data/draftledger.json.
const WORKSPACE_COOKIE = "dl_ws";
export const usesHostedStore = hasUpstashRedis();
const SCHEDULED_SET = "dl:scheduled";
const WAITLIST = "dl:waitlist";
const workspaceScope = new AsyncLocalStorage<string>();

/** Runs fn against one workspace; used by the cron sweep, which has no visitor cookie. */
export function runInWorkspace<T>(id: string, fn: () => Promise<T>): Promise<T> {
  return workspaceScope.run(id, fn);
}

export async function currentWorkspaceId(): Promise<string> {
  if (!usesHostedStore) return "local";
  const scoped = workspaceScope.getStore();
  if (scoped) return scoped;
  const id = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new Error("Missing workspace cookie. Reload the page.");
  }
  return id;
}

/** Workspaces that have scheduled drafts, for the cron sweep. */
export async function listScheduledWorkspaces(): Promise<string[]> {
  if (!usesHostedStore) return ["local"];
  return (await getRedis().smembers<string[]>(SCHEDULED_SET)) || [];
}

export function defaultSettings(): AppSettings {
  return {
    geminiModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    geminiResearchDepth: "mece-executive",
    geminiUseGoogleSearch: false,
    openrouterModel:
      process.env.OPENROUTER_MODEL || "openrouter/free",
    openaiModel: process.env.OPENAI_MODEL || "gpt-4o",
    anthropicModel: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    preferredAiProvider: "auto",
  };
}

function createSeedState(): DatabaseState {
  const now = new Date();
  const isoNow = now.toISOString();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  tomorrow.setHours(9, 30, 0, 0);

  const seedSourceId = "src_seed_delivery_calls";
  const seedSource: SourceMaterial = {
    id: seedSourceId,
    citationNumber: 1,
    kind: "note",
    extractionMethod: "note",
    title: "Q4 Discovery Call Notes — 14 B2B Buyer Interviews",
    content:
      "Across 14 founder-led consulting discovery calls this quarter, 11 buyers mentioned a specific post or teardown that described their exact operational bottleneck. None of the buyers could recall how frequently the consultant posted. Three buyers explicitly paused outreach to vendors whose feeds sounded like generic AI checklists. Practical carousels walking through a real migration mistake drove 4x more profile replies than broad motivational takes.",
    keyFacts: [
      "Across 14 founder-led consulting discovery calls this quarter, 11 buyers mentioned a specific post or teardown that described their exact operational bottleneck.",
      "None of the buyers could recall how frequently the consultant posted.",
      "Three buyers explicitly paused outreach to vendors whose feeds sounded like generic AI checklists.",
      "Practical carousels walking through a real migration mistake drove 4x more profile replies than broad motivational takes.",
    ],
    createdAt: isoNow,
  };

  const seedDraft: ContentDraft = {
    id: "draft_seed_founders_1",
    persona: "founders",
    take: "Buyers don't book a call because you posted five times this week—they book because one post named the exact mess they're dealing with. Specificity from real delivery work beats volume every single time.",
    voiceNotes: "Direct, calm, practitioner-first. Zero hype emojis or broetry.",
    sources: [seedSource],
    postText: `Posting five times a week didn't bring us a single inbound lead.

Across 14 founder-led consulting discovery calls this quarter, 11 buyers pointed to one specific teardown that named the exact operational bottleneck they were stuck in. None of them remembered how often anyone posted.

Here's what actually moved buyers from silent readers to booked calls:

1. Naming the messy reality — Buyers engage when a post reflects real delivery friction, not surface advice.
2. Cutting generic AI templates — Three buyers explicitly paused outreach to vendors whose feeds sounded like generic AI checklists.
3. Showing the mechanics — Practical carousels walking through a real migration mistake drove 4x more profile replies than broad motivational takes.

If you're short on time between client delivery weeks, publish less—just anchor every piece to a real call note and your honest take.

What's one client pattern this week that deserves a proper breakdown?`,
    groundedSegments: [
      {
        id: "seg_1",
        text: "Posting five times a week didn't bring us a single inbound lead.",
        citation: { type: "pov", label: "Your point of view" },
      },
      {
        id: "seg_2",
        text: "Across 14 founder-led consulting discovery calls this quarter, 11 buyers pointed to one specific teardown that named the exact operational bottleneck they were stuck in.",
        citation: {
          type: "source",
          sourceId: seedSourceId,
          citationNumber: 1,
          label: "Q4 Discovery Call Notes",
          excerpt:
            "Across 14 founder-led consulting discovery calls this quarter, 11 buyers mentioned a specific post or teardown that described their exact operational bottleneck.",
        },
      },
      {
        id: "seg_3",
        text: "None of them remembered how often anyone posted.",
        citation: {
          type: "source",
          sourceId: seedSourceId,
          citationNumber: 1,
          label: "Q4 Discovery Call Notes",
          excerpt: "None of the buyers could recall how frequently the consultant posted.",
        },
      },
      {
        id: "seg_4",
        text: "Three buyers explicitly paused outreach to vendors whose feeds sounded like generic AI checklists.",
        citation: {
          type: "source",
          sourceId: seedSourceId,
          citationNumber: 1,
          label: "Q4 Discovery Call Notes",
          excerpt:
            "Three buyers explicitly paused outreach to vendors whose feeds sounded like generic AI checklists.",
        },
      },
      {
        id: "seg_5",
        text: "Practical carousels walking through a real migration mistake drove 4x more profile replies than broad motivational takes.",
        citation: {
          type: "source",
          sourceId: seedSourceId,
          citationNumber: 1,
          label: "Q4 Discovery Call Notes",
          excerpt:
            "Practical carousels walking through a real migration mistake drove 4x more profile replies than broad motivational takes.",
        },
      },
      {
        id: "seg_6",
        text: "If you're short on time between client delivery weeks, publish less—just anchor every piece to a real call note and your honest take.",
        citation: { type: "pov", label: "Your point of view" },
      },
    ],
    carouselSlides: [
      {
        index: 0,
        kind: "cover",
        kicker: "FOUNDER NOTES · LINKEDIN STRATEGY",
        headline: "Posting five times a week didn't bring us a single inbound lead.",
        body: "What 14 buyer discovery calls actually revealed about LinkedIn trust.",
        citationTag: "[2] Your point of view",
      },
      {
        index: 1,
        kind: "insight",
        kicker: "01 / THE REAL TRIGGER",
        headline: "11 of 14 buyers cited one specific post",
        body: "Buyers didn't remember posting frequency—they booked because a teardown named their exact operational bottleneck.",
        citationTag: "[1] Q4 Discovery Call Notes",
      },
      {
        index: 2,
        kind: "evidence",
        kicker: "02 / THE TRUST KILLER",
        headline: "Generic AI checklists cost you deals",
        body: "Three buyers explicitly paused outreach to vendors whose feeds sounded like recycled AI prompts.",
        citationTag: "[1] Q4 Discovery Call Notes",
      },
      {
        index: 3,
        kind: "evidence",
        kicker: "03 / WHAT FORMAT CONVERTS",
        headline: "4x more profile replies from real teardowns",
        body: "Carousels walking through an actual migration mistake outperformed broad motivational takes by 4x.",
        citationTag: "[1] Q4 Discovery Call Notes",
      },
      {
        index: 4,
        kind: "cta",
        kicker: "TAKEAWAY",
        headline: "Anchor every post in real delivery work.",
        body: "Pair one real source note with your honest two-sentence take—then review and approve before scheduling.",
        citationTag: "[2] Your point of view",
      },
    ],
    carouselTheme: "paper",
    infographic: {
      kicker: "SOURCE-GROUNDED BREAKDOWN",
      title: "Why Specificity Beats Posting Volume on LinkedIn",
      subtitle: "Findings from 14 founder & consultant buyer discovery calls",
      layout: "comparison",
      items: [
        {
          label: "01 · BUYER RECALL",
          heading: "11 / 14 cited one teardown",
          detail: "Buyers remembered the post naming their bottleneck—none recalled weekly frequency.",
          citationTag: "[1] Source",
        },
        {
          label: "02 · CREDIBILITY RISK",
          heading: "3 paused on AI checklists",
          detail: "Generic AI phrasing caused buyers to pause outreach before a first call.",
          citationTag: "[1] Source",
        },
        {
          label: "03 · FORMAT LEVERAGE",
          heading: "4x reply lift on teardowns",
          detail: "Step-by-step migration mistake carousels drove 4x more profile replies.",
          citationTag: "[1] Source",
        },
      ],
      takeaway:
        "One honest take grounded in real client work compounds inbound trust faster than five generic posts.",
      footerLabel: "Grounded in [1] Q4 Discovery Call Notes & [2] Founder POV",
    },
    status: "draft",
    preferredFormat: "post",
    scheduledFor: tomorrow.toISOString(),
    generationEngine: "grounded-synthesizer",
    createdAt: isoNow,
    updatedAt: isoNow,
  };

  return {
    waitlist: [],
    sources: [seedSource],
    drafts: [seedDraft],
    linkedin: {
      connected: false,
      mode: null,
    },
    voiceProfile: {
      persona: "founders",
      roleTitle: "Founder & B2B Consultant",
      audience: "B2B buyers, founders, and heads of product",
      toneRules: [
        "Lead with a concrete observation, not a generic hook question.",
        "Keep every statistic or claim tied strictly to an attached source.",
        "Write short, readable paragraphs with zero hype emojis.",
      ],
      samplePosts:
        "Most delivery delays happen in week one, not week eight. When scope lives in three Slack threads instead of one written decision log, everyone optimizes for speed instead of clarity.",
    },
    settings: defaultSettings(),
  };
}

let writeLock: Promise<void> = Promise.resolve();

async function ensureDbFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    const seed = createSeedState();
    await fs.writeFile(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
  }
}

async function readParsedState(): Promise<Partial<DatabaseState>> {
  if (usesHostedStore) {
    const raw = await getRedis().get<string | Partial<DatabaseState>>(
      `dl:ws:${await currentWorkspaceId()}`
    );
    if (!raw) return createSeedState();
    return typeof raw === "string"
      ? (JSON.parse(raw) as Partial<DatabaseState>)
      : raw;
  }
  if (process.env.VERCEL) {
    throw new Error(
      "No storage configured: add Upstash Redis to this Vercel project (Storage tab), then redeploy."
    );
  }
  await ensureDbFile();
  return JSON.parse(await fs.readFile(DB_PATH, "utf8")) as Partial<DatabaseState>;
}

export async function readDb(): Promise<DatabaseState> {
  const parsed = await readParsedState();
  // The old default was retired by Anthropic (404s); there is no UI field to change it, so migrate it.
  if (parsed.settings?.anthropicModel === "claude-3-5-sonnet-latest") {
    parsed.settings.anthropicModel = defaultSettings().anthropicModel;
  }
  return {
    waitlist: parsed.waitlist ?? [],
    sources: parsed.sources ?? [],
    drafts: (parsed.drafts ?? []).map((d) => ({
      ...d,
      carouselSlides: cleanSlides(d.carouselSlides),
      infographic: cleanInfographic(d.infographic),
    })),
    linkedin: parsed.linkedin ?? { connected: false, mode: null },
    voiceProfile: parsed.voiceProfile ?? createSeedState().voiceProfile,
    settings: { ...defaultSettings(), ...(parsed.settings ?? {}) },
  };
}

export async function mutateDb<T>(
  mutator: (state: DatabaseState) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const next = writeLock.then(async () => {
    const state = await readDb();
    result = await mutator(state);
    if (usesHostedStore) {
      // shortcut: last write wins across serverless instances; fine for one person per workspace.
      const r = getRedis();
      const ws = await currentWorkspaceId();
      await r.set(`dl:ws:${ws}`, state);
      const hasScheduled = state.drafts.some((d) => d.status === "scheduled");
      if (hasScheduled) {
        await r.sadd(SCHEDULED_SET, ws);
      } else {
        await r.srem(SCHEDULED_SET, ws);
      }
      return;
    }
    const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), "utf8");
    await fs.rename(tmpPath, DB_PATH);
  });
  writeLock = next.catch(() => undefined);
  await next;
  return result;
}

/** Keeps one part of a large upload for 10 minutes. The last part returns the whole file. */
export async function joinUpload(
  uploadId: string,
  part: number,
  parts: number,
  bytes: Uint8Array
): Promise<Uint8Array<ArrayBuffer> | null> {
  const g = globalThis as typeof globalThis & {
    __draftledgerUploads?: Map<string, string>;
  };
  const localParts = (g.__draftledgerUploads ??= new Map());
  const prefix = `dl:upload:${await currentWorkspaceId()}:${uploadId}`;
  // The leading "." keeps the Redis client from reading an all-digit part as a number.
  const base64 = `.${Buffer.from(bytes).toString("base64")}`;
  if (usesHostedStore) {
    await getRedis().set(`${prefix}:${part}`, base64, { ex: 600 });
  } else {
    localParts.set(`${prefix}:${part}`, base64);
  }
  if (part < parts - 1) return null;

  const saved: Buffer[] = [];
  for (let i = 0; i < parts; i++) {
    const key = `${prefix}:${i}`;
    // One at a time: all parts in one reply could pass Redis's size limit.
    const value = usesHostedStore
      ? await getRedis().getdel<string>(key)
      : localParts.get(key);
    localParts.delete(key);
    if (!value) throw new Error("The upload was interrupted. Please try again.");
    saved.push(Buffer.from(value.slice(1), "base64"));
  }
  return new Uint8Array(Buffer.concat(saved));
}

/**
 * Reserves a draft for one publisher at a time; null means it is being posted, or already was.
 * The claim is kept once the post is sent, because "published" can fail to save, or be undone by
 * an edit saved at the same moment (last write wins, above), and it would then go out twice.
 */
export async function claimPublish(
  draftId: string
): Promise<((sent: boolean) => Promise<void>) | null> {
  const key = `dl:publishing:${await currentWorkspaceId()}:${draftId}`;
  if (usesHostedStore) {
    const claimed = await getRedis().set(key, 1, { nx: true, ex: 120 });
    if (!claimed) return null;
    return async (sent) =>
      void (await (sent ? getRedis().persist(key) : getRedis().del(key)));
  }
  const g = globalThis as typeof globalThis & {
    __draftledgerPublishing?: Set<string>;
  };
  const active = (g.__draftledgerPublishing ??= new Set());
  if (active.has(key)) return null;
  active.add(key);
  return async (sent) => void (sent || active.delete(key));
}

/** Saves a release-notes sign-up. Hosted, all of them go to one list the site's owner can open, not to the visitor's own workspace. */
export async function addToWaitlist(email: string, source: string): Promise<void> {
  const entry = { id: makeId("wl"), email, source, createdAt: new Date().toISOString() };
  if (usesHostedStore) {
    // shortcut: full at 10,000 addresses, so a script cannot fill the store; raise it when the list gets close
    if ((await getRedis().hlen(WAITLIST)) < 10_000) await getRedis().hsetnx(WAITLIST, email, entry);
    return;
  }
  await mutateDb((state) => {
    if (!state.waitlist.some((e) => e.email === email)) state.waitlist.push(entry);
  });
}

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export function maskSecret(value?: string): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function sanitizeSettings(settings: AppSettings) {
  const effectiveGeminiKey =
    settings.geminiApiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || "";
  const effectiveOpenrouterKey =
    settings.openrouterApiKey?.trim() ||
    process.env.OPENROUTER_API_KEY?.trim() ||
    "";
  const effectiveOpenaiKey =
    settings.openaiApiKey?.trim() || process.env.OPENAI_API_KEY?.trim() || "";
  const effectiveAnthropicKey =
    settings.anthropicApiKey?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    "";
  const effectiveLiClientId =
    settings.linkedinClientId?.trim() ||
    process.env.LINKEDIN_CLIENT_ID?.trim() ||
    "";
  const effectiveLiClientSecret =
    settings.linkedinClientSecret?.trim() ||
    process.env.LINKEDIN_CLIENT_SECRET?.trim() ||
    "";

  return {
    preferredAiProvider: settings.preferredAiProvider,
    geminiModel: settings.geminiModel,
    geminiResearchDepth: settings.geminiResearchDepth || "mece-executive",
    geminiUseGoogleSearch: Boolean(settings.geminiUseGoogleSearch),
    openrouterModel:
      settings.openrouterModel || "openrouter/free",
    openaiModel: settings.openaiModel,
    anthropicModel: settings.anthropicModel,
    hasGeminiKey: Boolean(effectiveGeminiKey),
    geminiKeyPreview: maskSecret(effectiveGeminiKey),
    geminiFromEnv:
      !settings.geminiApiKey?.trim() && Boolean(process.env.GEMINI_API_KEY?.trim()),
    hasOpenrouterKey: Boolean(effectiveOpenrouterKey),
    openrouterKeyPreview: maskSecret(effectiveOpenrouterKey),
    openrouterFromEnv:
      !settings.openrouterApiKey?.trim() &&
      Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    hasOpenaiKey: Boolean(effectiveOpenaiKey),
    openaiKeyPreview: maskSecret(effectiveOpenaiKey),
    openaiFromEnv:
      !settings.openaiApiKey?.trim() && Boolean(process.env.OPENAI_API_KEY?.trim()),
    hasAnthropicKey: Boolean(effectiveAnthropicKey),
    anthropicKeyPreview: maskSecret(effectiveAnthropicKey),
    anthropicFromEnv:
      !settings.anthropicApiKey?.trim() &&
      Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    linkedinClientId: effectiveLiClientId,
    hasLinkedinClientSecret: Boolean(effectiveLiClientSecret),
    linkedinClientSecretPreview: maskSecret(effectiveLiClientSecret),
    linkedinRedirectUri:
      settings.linkedinRedirectUri?.trim() ||
      process.env.LINKEDIN_REDIRECT_URI?.trim() ||
      "",
    liveLinkedInConfigured: Boolean(
      effectiveLiClientId && effectiveLiClientSecret
    ),
  };
}

export type {
  AppSettings,
  WaitlistEntry,
  SourceMaterial,
  ContentDraft,
  LinkedInConnection,
  VoiceProfile,
};
