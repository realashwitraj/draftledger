export type PersonaSlug =
  | "founders"
  | "b2b-teams"
  | "agencies"
  | "professionals";

export type SourceKind = "url" | "note" | "transcript" | "file";

export interface SourceMaterial {
  id: string;
  citationNumber: number;
  kind: SourceKind;
  title: string;
  url?: string;
  domain?: string;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  extractionMethod?:
    | "pdf"
    | "docx"
    | "text"
    | "csv"
    | "gemini-multimodal"
    | "gemini-search"
    | "url"
    | "note";
  content: string;
  keyFacts: string[];
  createdAt: string;
}

export interface GroundedSegment {
  id: string;
  text: string;
  citation:
    | {
        type: "source";
        sourceId: string;
        citationNumber: number;
        label: string;
        excerpt: string;
      }
    | { type: "pov"; label: string }
    | { type: "unverified"; label: string };
}

export interface CarouselSlide {
  index: number;
  kind: "cover" | "insight" | "evidence" | "matrix" | "cta";
  kicker: string;
  headline: string;
  body: string;
  metricBadge?: string;
  proofQuote?: string;
  citationTag?: string;
}

export type InfographicLayout = "mece-tree" | "matrix" | "scqa" | "comparison" | "steps" | "pillars";

export interface InfographicSpec {
  kicker: string;
  title: string;
  subtitle: string;
  layout: InfographicLayout;
  items: {
    label: string;
    metric?: string;
    heading: string;
    detail: string;
    contrastOld?: string;
    citationTag: string;
  }[];
  takeaway: string;
  footerLabel: string;
}

export type DraftStatus = "draft" | "approved" | "scheduled" | "published";

/** What sends a due post while the Studio is closed: Vercel's queue, our own timer, or nothing. */
export type AutoSend = "queue" | "timer" | "off";

export type FormatTab = "post" | "carousel" | "infographic";

export type CarouselTheme = "paper" | "ink" | "accent" | "editorial";

export interface ContentDraft {
  id: string;
  persona: PersonaSlug;
  topic?: string;
  take: string;
  includeSourcesFooter?: boolean;
  voiceNotes?: string;
  sources: SourceMaterial[];
  postText: string;
  groundedSegments: GroundedSegment[];
  carouselSlides: CarouselSlide[];
  carouselTheme: CarouselTheme;
  infographic: InfographicSpec;
  status: DraftStatus;
  preferredFormat: FormatTab;
  scheduledFor?: string;
  approvedAt?: string;
  publishedAt?: string;
  publishedPostUrn?: string;
  publishedMode?: "linkedin-api" | "sandbox";
  publishedAttachment?: "none" | "image" | "document";
  scheduleError?: string;
  scheduleAttemptAt?: string;
  /** The infographic as the author saw it when queuing; never sent back to the browser. */
  scheduledInfographicPng?: string;
  generationEngine:
    | "openai"
    | "anthropic"
    | "gemini"
    | "openrouter"
    | "grounded-synthesizer";
  generationModel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LinkedInConnection {
  connected: boolean;
  mode: "linkedin-api" | "sandbox" | null;
  memberUrn?: string;
  name?: string;
  headline?: string;
  email?: string;
  avatarInitials?: string;
  scopes?: string[];
  accessToken?: string;
  expiresAt?: string;
  connectedAt?: string;
}

export interface VoiceProfile {
  persona: PersonaSlug;
  roleTitle: string;
  audience: string;
  toneRules: string[];
  samplePosts: string;
}

export interface WaitlistEntry {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

export type ResearchDepth = "standard" | "deep" | "mece-executive";

export interface AppSettings {
  geminiApiKey?: string;
  geminiModel: string;
  geminiResearchDepth: ResearchDepth;
  geminiUseGoogleSearch: boolean;
  openrouterApiKey?: string;
  openrouterModel: string;
  openaiApiKey?: string;
  openaiModel: string;
  anthropicApiKey?: string;
  anthropicModel: string;
  preferredAiProvider:
    | "auto"
    | "openrouter"
    | "gemini"
    | "openai"
    | "anthropic"
    | "grounded-synthesizer";
  linkedinClientId?: string;
  linkedinClientSecret?: string;
  linkedinRedirectUri?: string;
}

export interface DatabaseState {
  waitlist: WaitlistEntry[];
  sources: SourceMaterial[];
  drafts: ContentDraft[];
  linkedin: LinkedInConnection;
  voiceProfile: VoiceProfile;
  settings: AppSettings;
}
