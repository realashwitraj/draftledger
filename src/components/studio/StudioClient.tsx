"use client";

import { SkyBand } from "@/components/flight/SkyBand";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { PERSONAS, PERSONA_LIST } from "@/lib/personas";
import { normalizeHttpUrl, readApiJson } from "@/lib/http-json";
import type {
  AutoSend,
  ContentDraft,
  FormatTab,
  LinkedInConnection,
  PersonaSlug,
  SourceMaterial,
  VoiceProfile,
} from "@/lib/types";
import { totem } from "@/components/totem/totem-store";
import { GroundingPanel } from "./GroundingPanel";
import { WritingChecks } from "./WritingChecks";
import { CarouselStudio } from "./CarouselStudio";
import { InfographicStudio } from "./InfographicStudio";
import { LinkedInFeedPreview } from "./LinkedInFeedPreview";
import { WeeklyScheduleQueue } from "./WeeklyScheduleQueue";
import {
  ConnectionsModal,
  type SanitizedSettings,
} from "./ConnectionsModal";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
// Vercel refuses requests over 4.5 MB, so larger files are sent in parts.
const UPLOAD_PART_BYTES = 3 * 1024 * 1024;

async function uploadFile(file: File): Promise<SourceMaterial> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`File "${file.name}" exceeds the 15 MB limit.`);
  }
  const parts = Math.max(1, Math.ceil(file.size / UPLOAD_PART_BYTES));
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  for (let part = 0; part < parts; part++) {
    const start = part * UPLOAD_PART_BYTES;
    const formData = new FormData();
    formData.append(
      "file",
      file.slice(start, start + UPLOAD_PART_BYTES, file.type),
      file.name
    );
    if (parts > 1) {
      formData.append("uploadId", uploadId);
      formData.append("part", String(part));
      formData.append("parts", String(parts));
    }
    const res = await fetch("/api/sources/upload", {
      method: "POST",
      body: formData,
    });
    const json = await readApiJson<{
      sources?: SourceMaterial[];
      error?: string;
    }>(res, `Could not upload "${file.name}"`);
    if (!res.ok) {
      throw new Error(json.error || `Could not upload "${file.name}".`);
    }
    if (json.sources?.[0]) return json.sources[0];
  }
  throw new Error(`Could not upload "${file.name}".`);
}

interface BootstrapResponse {
  drafts: ContentDraft[];
  sources: SourceMaterial[];
  linkedin: LinkedInConnection;
  voiceProfile: VoiceProfile;
  settings: SanitizedSettings;
  capabilities: {
    liveLinkedInConfigured: boolean;
    llmProvider: string;
    autoSend: AutoSend;
  };
}

export function StudioClient({
  initialPersona,
}: {
  initialPersona?: PersonaSlug;
}) {
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<ContentDraft[]>([]);
  const [sources, setSources] = useState<SourceMaterial[]>([]);
  const [linkedin, setLinkedin] = useState<LinkedInConnection>({
    connected: false,
    mode: null,
  });
  const [settings, setSettings] = useState<SanitizedSettings>({
    preferredAiProvider: "auto",
    geminiModel: "gemini-3.8-flash",
    geminiResearchDepth: "mece-executive",
    geminiUseGoogleSearch: false,
    openrouterModel: "openrouter/free",
    openaiModel: "gpt-4o",
    anthropicModel: "claude-opus-5-5",
    hasGeminiKey: false,
    geminiKeyPreview: null,
    geminiFromEnv: false,
    hasOpenrouterKey: false,
    openrouterKeyPreview: null,
    hasOpenaiKey: false,
    openaiKeyPreview: null,
    openaiFromEnv: false,
    hasAnthropicKey: false,
    anthropicKeyPreview: null,
    anthropicFromEnv: false,
    linkedinClientId: "",
    hasLinkedinClientSecret: false,
    linkedinClientSecretPreview: null,
    linkedinRedirectUri: "",
    liveLinkedInConfigured: false,
  });
  const [llmProvider, setLlmProvider] = useState("grounded-synthesizer");
  const [autoSend, setAutoSend] = useState<AutoSend>("queue");
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>({
    persona: initialPersona || "founders",
    roleTitle: "Founder & B2B Consultant",
    audience: "B2B buyers and founders",
    toneRules: [],
    samplePosts: "",
  });

  // Compose & Source Ingestion
  const [persona, setPersona] = useState<PersonaSlug>(
    initialPersona || "founders"
  );
  const [topic, setTopic] = useState("");
  const [take, setTake] = useState(
    PERSONAS[initialPersona || "founders"].defaultTake
  );
  const [includeSourcesFooter, setIncludeSourcesFooter] = useState(false);
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [sourceTab, setSourceTab] = useState<"file" | "url" | "note">("file");
  const [urlInput, setUrlInput] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteKind, setNoteKind] = useState<"note" | "transcript">("note");
  const [isDragging, setIsDragging] = useState(false);
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);
  const [addingSource, setAddingSource] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Modals & drawers
  const [showVoiceDrawer, setShowVoiceDrawer] = useState(false);
  const [savingVoice, setSavingVoice] = useState(false);
  const [connectionsOpen, setConnectionsOpen] = useState(false);
  const [connectionsTab, setConnectionsTab] = useState<"ai" | "linkedin">("ai");

  // Active draft & editor state
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<FormatTab | "preview">("post");
  const [savingDraft, setSavingDraft] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [sandboxName, setSandboxName] = useState("Ashwit Raj");
  const [sandboxHeadline, setSandboxHeadline] = useState(
    "Builder & Founder · DraftLedger Open Source"
  );
  const [connectingLinkedIn, setConnectingLinkedIn] = useState(false);

  const dirtyDraftEditsRef = useRef<
    Map<
      string,
      {
        rev: number;
        timer?: ReturnType<typeof setTimeout>;
        fields: Record<string, unknown>;
      }
    >
  >(new Map());
  const draftRevRef = useRef(0);
  // Bumped after every local change, so a poll that started earlier is ignored.
  const workspaceRevRef = useRef(0);
  const hydratedRef = useRef(false);
  const editorRef = useRef<HTMLElement | null>(null);
  const voiceHydratedRef = useRef(false);
  const voiceDirtyRef = useRef(false);
  const voiceRevRef = useRef(0);
  const voiceAutoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [voiceSyncState, setVoiceSyncState] = useState<
    "idle" | "saving" | "saved"
  >("idle");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const computeEffectiveProvider = (s: SanitizedSettings) =>
    s.preferredAiProvider !== "auto"
      ? s.preferredAiProvider
      : s.hasGeminiKey
        ? "gemini"
        : s.hasOpenrouterKey
          ? "openrouter"
          : s.hasOpenaiKey
            ? "openai"
            : s.hasAnthropicKey
              ? "anthropic"
              : "grounded-synthesizer";

  const loadWorkspace = useCallback(async () => {
    const startedAtRev = workspaceRevRef.current;
    try {
      const res = await fetch("/api/drafts", { cache: "no-store" });
      if (!res.ok) {
        const errJson = await readApiJson<{ error?: string }>(
          res,
          "Failed to load workspace"
        ).catch((e) => ({ error: e instanceof Error ? e.message : undefined }));
        throw new Error(errJson.error || "Failed to load workspace.");
      }
      const data = await readApiJson<BootstrapResponse>(
        res,
        "Failed to load workspace"
      );
      if (workspaceRevRef.current !== startedAtRev) return;
      const mergedDrafts = data.drafts.map((d) => {
        const dirty = dirtyDraftEditsRef.current.get(d.id);
        if (!dirty) return d;
        const hasContentFields =
          "postText" in dirty.fields ||
          "carouselSlides" in dirty.fields ||
          "infographic" in dirty.fields;
        return {
          ...d,
          ...dirty.fields,
          status:
            d.status !== "published" && hasContentFields ? "draft" : d.status,
        } as ContentDraft;
      });
      setDrafts(mergedDrafts);
      setSources(data.sources);
      setLinkedin(data.linkedin);
      if (!voiceHydratedRef.current && !voiceDirtyRef.current) {
        setVoiceProfile(data.voiceProfile);
        voiceHydratedRef.current = true;
      }
      if (data.settings) setSettings(data.settings);
      setLlmProvider(data.capabilities.llmProvider);
      setAutoSend(data.capabilities.autoSend);

      if (!hydratedRef.current) {
        hydratedRef.current = true;
        setSelectedSourceIds(data.sources.slice(0, 2).map((s) => s.id));
        setEditorTab(data.drafts[0]?.preferredFormat || "post");
      }
      setActiveDraftId((prev) =>
        prev && data.drafts.some((d) => d.id === prev)
          ? prev
          : data.drafts[0]?.id || null
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load workspace."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const hasScheduledDrafts = drafts.some((d) => d.status === "scheduled");

  useEffect(() => {
    void loadWorkspace();
    const params = new URLSearchParams(window.location.search);
    if (params.get("linkedin") === "connected") {
      setNoticeMsg("Connected via LinkedIn Official OAuth 2.0.");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (params.get("linkedin_error")) {
      setErrorMsg(`LinkedIn OAuth error: ${params.get("linkedin_error")}`);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [loadWorkspace]);

  useEffect(() => {
    const intervalMs = hasScheduledDrafts ? 8_000 : 30_000;
    const timer = setInterval(() => {
      void loadWorkspace();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [loadWorkspace, hasScheduledDrafts]);

  // Errors stay until dismissed; confirmations clear themselves.
  useEffect(() => {
    if (!noticeMsg) return;
    const timer = setTimeout(() => setNoticeMsg(null), 8_000);
    return () => clearTimeout(timer);
  }, [noticeMsg]);

  const activeDraft = drafts.find((d) => d.id === activeDraftId) || null;

  function openDraft(draft?: ContentDraft) {
    setActiveDraftId(draft?.id || null);
    setEditorTab(draft?.preferredFormat || "post");
  }

  async function handleAddUrlOrNote() {
    setErrorMsg(null);
    setAddingSource(true);
    try {
      const payload =
        sourceTab === "url"
          ? { kind: "url", url: normalizeHttpUrl(urlInput) }
          : { kind: noteKind, title: noteTitle, content: noteContent };

      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await readApiJson<{
        source?: SourceMaterial;
        error?: string;
      }>(res, "Could not add source");
      if (!res.ok || !json.source) {
        throw new Error(json.error || "Could not add source.");
      }

      const added = json.source;
      workspaceRevRef.current++;
      setSources((prev) => [added, ...prev]);
      setSelectedSourceIds((prev) => [added.id, ...prev]);
      setUrlInput("");
      setNoteTitle("");
      setNoteContent("");
      setNoticeMsg(`Attached source [${added.citationNumber}] ${added.title}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add source.");
    } finally {
      setAddingSource(false);
    }
  }

  async function handleUploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setErrorMsg(null);
    setAddingSource(true);
    const added: string[] = [];
    const failures: string[] = [];
    // One request per file, so a file that cannot be read does not stop the others.
    for (const file of files) {
      try {
        const source = await uploadFile(file);
        workspaceRevRef.current++;
        setSources((prev) => [source, ...prev.filter((s) => s.id !== source.id)]);
        setSelectedSourceIds((prev) => [source.id, ...prev]);
        added.push(source.title);
      } catch (err) {
        failures.push(
          err instanceof Error ? err.message : `Could not upload ${file.name}.`
        );
      }
    }
    if (added.length > 0) {
      setNoticeMsg(
        `Extracted & attached ${added.length} file${added.length === 1 ? "" : "s"} (${added.join(", ")}).`
      );
    }
    if (failures.length > 0) setErrorMsg(failures.join(" "));
    setAddingSource(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleRemoveSource(id: string) {
    const res = await fetch(`/api/sources?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => null);
    if (!res?.ok) {
      setErrorMsg("Could not remove that source. Please try again.");
      return;
    }
    workspaceRevRef.current++;
    setSources((prev) => prev.filter((s) => s.id !== id));
    setSelectedSourceIds((prev) => prev.filter((sid) => sid !== id));
  }

  async function handleGenerate() {
    setErrorMsg(null);
    setNoticeMsg(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona,
          topic: topic.trim() || undefined,
          take,
          sourceIds: selectedSourceIds,
          includeSourcesFooter,
          voiceProfile: { ...voiceProfile, persona },
        }),
      });
      const json = await readApiJson<{
        draft?: ContentDraft;
        migratedGeminiModel?: string;
        error?: string;
      }>(res, "Generation failed");
      if (!res.ok || !json.draft) {
        throw new Error(json.error || "Generation failed.");
      }

      if (json.migratedGeminiModel) {
        setSettings((prev) => ({
          ...prev,
          geminiModel: json.migratedGeminiModel!,
        }));
      }

      workspaceRevRef.current++;
      setDrafts((prev) => [json.draft!, ...prev]);
      openDraft(json.draft);
      const usedModelLabel =
        json.draft.generationModel || settings.geminiModel;
      const sourceCountUsed = json.draft.sources.length;
      const engineLabel =
        json.draft.generationEngine === "gemini"
          ? `Google Gemini (${usedModelLabel})`
          : json.draft.generationEngine === "openrouter"
            ? `OpenRouter (${usedModelLabel})`
            : json.draft.generationEngine === "openai"
              ? `OpenAI (${usedModelLabel})`
              : json.draft.generationEngine === "anthropic"
                ? `Anthropic Claude (${usedModelLabel})`
                : json.draft.generationEngine === "grounded-synthesizer"
                  ? "the built-in writer"
                  : json.draft.generationEngine;
      setNoticeMsg(
        `Your post, carousel and infographic are ready, written with ${engineLabel} from ${sourceCountUsed} source${sourceCountUsed === 1 ? "" : "s"}. Review them before approving.`
      );
      totem.cheer();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  }

  async function patchDraft(
    id: string,
    payload: Record<string, unknown>,
    expectedRev?: number
  ) {
    let requestBody = { ...payload };
    const isAutoSave = expectedRev !== undefined;
    const pending = dirtyDraftEditsRef.current.get(id);
    if (!isAutoSave) {
      // Carry unsaved typing along, or this response would overwrite it.
      if (pending) {
        if (pending.timer) clearTimeout(pending.timer);
        requestBody = { ...pending.fields, ...payload };
      }
      setErrorMsg(null);
    }
    const sentRev = expectedRev ?? pending?.rev;
    setSavingDraft(true);
    try {
      const res = await fetch(`/api/drafts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const json = await readApiJson<{
        draft?: ContentDraft;
        error?: string;
      }>(res, "Update failed");
      if (!res.ok || !json.draft) {
        throw new Error(json.error || "Update failed.");
      }

      const currentPending = dirtyDraftEditsRef.current.get(id);
      const hasNewerLocalTyping =
        currentPending !== undefined && currentPending.rev !== sentRev;
      workspaceRevRef.current++;

      if (hasNewerLocalTyping && currentPending) {
        setDrafts((prev) =>
          prev.map((d) =>
            d.id === id
              ? ({ ...json.draft!, ...currentPending.fields } as ContentDraft)
              : d
          )
        );
      } else {
        dirtyDraftEditsRef.current.delete(id);
        setDrafts((prev) => prev.map((d) => (d.id === id ? json.draft! : d)));
      }
      if (payload.action === "approve") {
        setNoticeMsg("Draft approved and ready to schedule.");
        totem.cheer();
      } else if (payload.action === "unschedule") {
        setNoticeMsg("Draft moved back to approved queue.");
      } else if (payload.action === "schedule") {
        if (json.draft.scheduleError) {
          setErrorMsg(`Scheduled publish failed: ${json.draft.scheduleError}`);
        } else {
          const whenLabel = json.draft.scheduledFor
            ? new Date(json.draft.scheduledFor).toLocaleString()
            : "your selected slot";
          setNoticeMsg(
            `Draft approved and scheduled for ${whenLabel}. Held safely in DraftLedger's queue until that time.`
          );
          totem.cheer();
        }
      } else if (payload.action === "publish_now") {
        setNoticeMsg(
          `Published to LinkedIn (${json.draft.publishedPostUrn}${json.draft.publishedAttachment && json.draft.publishedAttachment !== "none" ? ` · ${json.draft.publishedAttachment} attached` : ""}).`
        );
        totem.cheer();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed.");
      if (!isAutoSave && pending && dirtyDraftEditsRef.current.get(id) === pending) {
        // The action failed, but the typing it carried still has to be saved.
        pending.timer = setTimeout(() => {
          void patchDraft(id, pending.fields, pending.rev);
        }, 450);
      }
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleRunQueueNow() {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/cron/publish", { method: "POST" });
      const json = await readApiJson<{
        publishedCount?: number;
        failedCount?: number;
        errors?: Array<{ draftId: string; error: string }>;
        linkedinConnected?: boolean;
        error?: string;
      }>(res, "Queue sweep failed");
      if (!res.ok) {
        throw new Error(json.error || "Queue sweep failed.");
      }
      await loadWorkspace();
      if (json.failedCount && json.errors?.length) {
        setErrorMsg(json.errors.map((e) => e.error).join(" | "));
      } else if (json.publishedCount) {
        setNoticeMsg(
          `Published ${json.publishedCount} due scheduled post${json.publishedCount === 1 ? "" : "s"} to LinkedIn.`
        );
      } else if (json.linkedinConnected === false) {
        setErrorMsg("Connect LinkedIn first before running scheduled posts.");
      } else {
        setNoticeMsg("Queue checked — no scheduled posts are due yet.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Queue sweep failed.");
    }
  }

  function queueDebouncedPatch(id: string, payload: Record<string, unknown>) {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        return {
          ...d,
          ...payload,
          status:
            d.status !== "published" &&
            ("postText" in payload ||
              "carouselSlides" in payload ||
              "infographic" in payload)
              ? "draft"
              : d.status,
        } as ContentDraft;
      })
    );

    const prevEntry = dirtyDraftEditsRef.current.get(id);
    if (prevEntry?.timer) clearTimeout(prevEntry.timer);
    // Never reused, so a late response cannot be mistaken for the newest save.
    const nextRev = ++draftRevRef.current;
    const nextFields = { ...(prevEntry?.fields || {}), ...payload };
    const timer = setTimeout(() => {
      void patchDraft(id, nextFields, nextRev);
    }, 450);
    dirtyDraftEditsRef.current.set(id, {
      rev: nextRev,
      timer,
      fields: nextFields,
    });
  }

  async function persistVoiceProfile(
    profileToSave: VoiceProfile,
    expectedRev: number,
    options?: { closeDrawer?: boolean; showToast?: boolean }
  ) {
    setSavingVoice(true);
    setVoiceSyncState("saving");
    try {
      const res = await fetch("/api/voice-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profileToSave, persona }),
      });
      if (!res.ok) throw new Error();
      if (voiceRevRef.current === expectedRev) {
        voiceDirtyRef.current = false;
        setVoiceSyncState("saved");
      }
      if (options?.showToast) {
        setNoticeMsg("Voice profile saved.");
      }
      if (options?.closeDrawer) {
        setShowVoiceDrawer(false);
      }
    } catch {
      setVoiceSyncState("idle");
      setErrorMsg("Could not save your voice profile. Please try again.");
    } finally {
      setSavingVoice(false);
    }
  }

  function updateVoiceProfileField(updater: (prev: VoiceProfile) => VoiceProfile) {
    voiceDirtyRef.current = true;
    const nextRev = voiceRevRef.current + 1;
    voiceRevRef.current = nextRev;
    setVoiceSyncState("saving");
    setVoiceProfile((prev) => {
      const next = updater(prev);
      if (voiceAutoSaveTimerRef.current) {
        clearTimeout(voiceAutoSaveTimerRef.current);
      }
      voiceAutoSaveTimerRef.current = setTimeout(() => {
        void persistVoiceProfile(next, nextRev);
      }, 750);
      return next;
    });
  }

  async function handleDeleteDraft(id: string) {
    const res = await fetch(`/api/drafts/${id}`, { method: "DELETE" }).catch(
      () => null
    );
    if (!res?.ok) {
      setErrorMsg("Could not delete that draft. Please try again.");
      return;
    }
    const pending = dirtyDraftEditsRef.current.get(id);
    if (pending?.timer) clearTimeout(pending.timer);
    dirtyDraftEditsRef.current.delete(id);
    workspaceRevRef.current++;
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    if (activeDraftId === id) openDraft(drafts.find((d) => d.id !== id));
  }

  async function handleSaveVoiceProfile() {
    if (voiceAutoSaveTimerRef.current) {
      clearTimeout(voiceAutoSaveTimerRef.current);
      voiceAutoSaveTimerRef.current = null;
    }
    const currentRev = voiceRevRef.current;
    await persistVoiceProfile(voiceProfile, currentRev, {
      closeDrawer: true,
      showToast: true,
    });
  }

  async function handleConnectSandbox() {
    setConnectingLinkedIn(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/linkedin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: sandboxName,
          headline: sandboxHeadline,
        }),
      });
      const json = await readApiJson<{
        linkedin?: LinkedInConnection;
        error?: string;
      }>(res, "Sandbox connection failed");
      if (!res.ok || !json.linkedin) {
        throw new Error(json.error || "Sandbox connection failed.");
      }
      workspaceRevRef.current++;
      setLinkedin(json.linkedin);
      setNoticeMsg("Connected LinkedIn Official API (Sandbox Session).");
      void loadWorkspace();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Sandbox connection failed."
      );
    } finally {
      setConnectingLinkedIn(false);
    }
  }

  async function handleDisconnectLinkedIn() {
    const res = await fetch("/api/linkedin/status", {
      method: "DELETE",
    }).catch(() => null);
    if (!res?.ok) {
      setErrorMsg("Could not disconnect LinkedIn. Please try again.");
      return;
    }
    workspaceRevRef.current++;
    setLinkedin({ connected: false, mode: null });
    setNoticeMsg("Disconnected LinkedIn account.");
  }

  if (loading) {
  return (
      <div className="mx-auto min-h-svh w-full max-w-6xl xl:max-w-[88rem] xl:px-16 px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 pb-12 pt-28">
        <div className="space-y-4">
          <div className="shimmer h-8 w-64 rounded-lg" />
          <div className="shimmer h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const connectedAiProviders = [
    settings.hasGeminiKey && "Gemini",
    settings.hasOpenaiKey && "OpenAI",
    settings.hasAnthropicKey && "Claude",
    settings.hasOpenrouterKey && "OpenRouter",
  ].filter(Boolean) as string[];

  return (
    <>
      <ConnectionsModal
        open={connectionsOpen}
        initialTab={connectionsTab}
        settings={settings}
        linkedin={linkedin}
        onClose={() => setConnectionsOpen(false)}
        onSettingsUpdated={(next) => {
          workspaceRevRef.current++;
          setSettings(next);
          setLlmProvider(computeEffectiveProvider(next));
        }}
        onLinkedInUpdated={(next) => {
          workspaceRevRef.current++;
          setLinkedin(next);
          void loadWorkspace();
        }}
      />

      {/* Studio Top Bar + Official LinkedIn Connection */}
      <SkyBand>
      <section className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                Writing with{" "}
                {llmProvider === "gemini"
                  ? `Google Gemini (${settings.geminiModel})`
                  : llmProvider === "openrouter"
                    ? `OpenRouter (${settings.openrouterModel})`
                    : llmProvider === "openai"
                      ? `OpenAI (${settings.openaiModel})`
                      : llmProvider === "anthropic"
                        ? `Anthropic Claude (${settings.anthropicModel})`
                        : llmProvider === "grounded-synthesizer"
                          ? "the built-in writer"
                          : llmProvider}
              </span>
              <button
                type="button"
                onClick={() => {
                  setConnectionsTab("ai");
                  setConnectionsOpen(true);
                }}
                className="btn-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-foreground hover:border-accent"
              >
                <KeyRound className="h-3 w-3 text-accent" />
                {connectedAiProviders.length > 0
                  ? `${connectedAiProviders.join(" + ")} connected`
                  : "Connect an AI"}
              </button>
            </div>
            <h1 className="mt-4 font-serif text-[clamp(40px,5.2vw,76px)] leading-[0.95]">
              Write, review and publish <em>in one place.</em>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed">
              Start with a topic and your take, and add files, links or notes if
              you have them. Draft with your own AI key or the built-in writer,
              check every line, then post now or schedule it.
            </p>
          </div>

          {/* LinkedIn Official Sign-in Card */}
          <div className="card-elevated p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 shrink-0"
                  fill="currentColor"
                  role="img"
                  aria-label="LinkedIn"
                  style={{ color: "#0A66C2" }}
                >
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
                <span className="text-sm font-semibold">LinkedIn Publishing</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    linkedin.connected
                      ? "bg-ok/10 text-ok"
                      : "border border-line bg-background text-muted"
                  }`}
                >
                  {linkedin.connected
                    ? linkedin.mode === "linkedin-api"
                      ? "✓ Connected"
                      : "✓ Sandbox"
                    : "Not connected"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConnectionsTab("linkedin");
                    setConnectionsOpen(true);
                  }}
                  className="cursor-pointer rounded-lg border border-line bg-background px-2.5 py-1 text-[12px] font-medium hover:border-foreground/30"
                >
                  Configure
                </button>
              </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-muted">
              Posts go out through LinkedIn&apos;s official API, and only after
              you approve them. The sandbox lets you try it without posting.
            </p>

            {linkedin.connected ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div>
                  <p className="text-xs font-semibold">{linkedin.name}</p>
                  <p className="text-[12px] text-muted">{linkedin.headline}</p>
                </div>
                <button
                  type="button"
                  onClick={handleDisconnectLinkedIn}
                  className="cursor-pointer rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-medium hover:border-danger hover:text-danger"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5 border-t border-line pt-3">
                {settings.liveLinkedInConfigured ? (
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="/api/linkedin/auth"
                      className="inline-flex flex-1 items-center justify-center rounded-lg bg-link px-3 py-2 text-xs font-semibold text-background"
                    >
                      Connect with LinkedIn Official Sign-in
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setConnectionsTab("linkedin");
                        setConnectionsOpen(true);
                      }}
                      className="cursor-pointer rounded-lg border border-line bg-background px-3 py-2 text-xs font-medium"
                    >
                      Token / Sandbox
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={sandboxName}
                        onChange={(e) => setSandboxName(e.target.value)}
                        placeholder="Your name"
                        aria-label="Your name"
                        className="rounded-lg border border-line bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={sandboxHeadline}
                        onChange={(e) => setSandboxHeadline(e.target.value)}
                        placeholder="Headline"
                        aria-label="Your headline"
                        className="rounded-lg border border-line bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={connectingLinkedIn}
                        onClick={handleConnectSandbox}
                        className="flex-1 cursor-pointer rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-60"
                      >
                        {connectingLinkedIn
                          ? "Connecting…"
                          : "Try the sandbox"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConnectionsTab("linkedin");
                          setConnectionsOpen(true);
                        }}
                        className="cursor-pointer rounded-lg border border-link/40 bg-accent-soft px-3 py-2 text-xs font-semibold text-link"
                      >
                        Connect my LinkedIn
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      </SkyBand>

      <div className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 py-8 space-y-8">

      {/* Fixed, because most actions happen far below the top of this long page */}
      <div className="pointer-events-none fixed inset-x-0 top-[72px] z-40 mx-auto flex max-w-xl flex-col gap-2 px-4">
        {[
          { text: errorMsg, clear: () => setErrorMsg(null), isError: true },
          { text: noticeMsg, clear: () => setNoticeMsg(null), isError: false },
        ].map(
          ({ text, clear, isError }) =>
            text && (
              <div
                key={String(isError)}
                role={isError ? "alert" : "status"}
                className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border bg-surface px-4 py-3 text-sm shadow-lg ${
                  isError
                    ? "border-danger/60 text-danger"
                    : "border-ok/50 text-foreground"
                }`}
              >
                <span className="min-w-0 break-words">{text}</span>
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Dismiss message"
                  className="shrink-0 cursor-pointer text-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )
        )}
      </div>

      {/* Step 1: Take + Real Files & Sources + Voice */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="card-elevated min-w-0 space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div>
              <h2 className="font-serif text-xl text-foreground">
                Topic, POV &amp; Voice Profile
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowVoiceDrawer(!showVoiceDrawer)}
              className="btn-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-medium hover:border-rule"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Voice Profile
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PERSONA_LIST.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => {
                  setPersona(p.slug);
                  if (
                    Object.values(PERSONAS).some(
                      (item) => item.defaultTake === take
                    )
                  ) {
                    setTake(p.defaultTake);
                  }
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  persona === p.slug
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-line bg-background text-muted hover:text-foreground"
                }`}
              >
                {p.navLabel}
              </button>
            ))}
          </div>

          {showVoiceDrawer && (
            <div className="modal-enter space-y-3 rounded-xl border border-line bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="field-label">Voice, context &amp; writing identity</p>
                {voiceSyncState !== "idle" && (
                  <span className="font-mono text-[12px] text-muted">
                    {voiceSyncState === "saving" ? "Auto-saving…" : "✓ Saved"}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-muted">
                    Role, Experience &amp; Context
                  </label>
                  <textarea
                    rows={3}
                    value={voiceProfile.roleTitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateVoiceProfileField((prev) => ({
                        ...prev,
                        roleTitle: val,
                      }));
                    }}
                    placeholder="Describe your background, domain expertise, and perspective in full..."
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-muted">
                    Target Buyers &amp; Audience Context
                  </label>
                  <textarea
                    rows={3}
                    value={voiceProfile.audience}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateVoiceProfileField((prev) => ({
                        ...prev,
                        audience: val,
                      }));
                    }}
                    placeholder="Who reads your posts, what problems they deal with, and what builds trust..."
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed outline-none focus:border-accent"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-muted">
                  Editorial &amp; Tone Rules (one rule per line)
                </label>
                <textarea
                  rows={4}
                  value={voiceProfile.toneRules.join("\n")}
                  onChange={(e) => {
                    const rules = e.target.value.split("\n");
                    updateVoiceProfileField((prev) => ({
                      ...prev,
                      toneRules: rules,
                    }));
                  }}
                  placeholder="Write one rule per line (e.g. Use MECE 3-pillar structure, zero AI buzzwords, humane tone)..."
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-muted">
                  Past Posts &amp; Writing Samples
                </label>
                <textarea
                  rows={6}
                  value={voiceProfile.samplePosts}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateVoiceProfileField((prev) => ({
                      ...prev,
                      samplePosts: val,
                    }));
                  }}
                  placeholder="Paste 2-5 of your real past posts or essays so drafts match your rhythm, tone, and phrasing..."
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed outline-none focus:border-accent"
                />
              </div>
              <button
                type="button"
                disabled={savingVoice}
                onClick={handleSaveVoiceProfile}
                className="cursor-pointer rounded-lg bg-foreground px-4 py-2 text-xs font-semibold text-background"
              >
                {savingVoice ? "Saving…" : "Save Voice Profile"}
              </button>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label
                htmlFor="post-topic"
                className="mb-1.5 block text-xs font-semibold"
              >
                1. Do you have a topic in mind for this post?{" "}
                <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="post-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Gold price volatility & real rates, Why B2B migrations stall, or leave blank..."
                className="w-full rounded-xl border border-line bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="founder-take"
                className="mb-1.5 block text-xs font-semibold"
              >
                {topic.trim()
                  ? `2. What's your point of view (POV) on “${topic.trim()}”?`
                  : "2. What's your point of view (POV) on it?"}
              </label>
              <textarea
                id="founder-take"
                rows={4}
                value={take}
                onChange={(e) => setTake(e.target.value)}
                placeholder="Share 1–3 honest sentences on what you think, notice, or disagree with..."
                className="w-full rounded-xl border border-line bg-background p-3.5 text-sm leading-relaxed outline-none transition-colors focus:border-accent"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-background px-3 py-2 text-xs text-foreground">
            <input
              type="checkbox"
              checked={includeSourcesFooter}
              onChange={(e) => setIncludeSourcesFooter(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            <span>
              Add cited sources list at the end of the generated LinkedIn post
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-muted">
              {selectedSourceIds.length} source
              {selectedSourceIds.length === 1 ? "" : "s"} attached ·{" "}
              <button
                type="button"
                onClick={() => {
                  setConnectionsTab("ai");
                  setConnectionsOpen(true);
                }}
                className="cursor-pointer font-semibold text-accent hover:underline"
              >
                {llmProvider === "gemini"
                  ? `Using Gemini (${settings.geminiModel})`
                  : llmProvider === "openrouter"
                    ? `Using OpenRouter (${settings.openrouterModel})`
                    : llmProvider === "openai"
                      ? `Using OpenAI (${settings.openaiModel})`
                      : llmProvider === "anthropic"
                        ? `Using Claude (${settings.anthropicModel})`
                        : llmProvider === "grounded-synthesizer"
                          ? "Connect an AI →"
                          : `Using ${llmProvider}`}
              </button>
            </span>
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {generating
                ? "Writing your drafts…"
                : "Generate Post, Carousel & Infographic"}
            </button>
          </div>
        </div>

        {/* Right: Real File Dropzone, URL Ingestion & Source Library */}
        <div className="card-elevated min-w-0 space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div>
              <h2 className="font-serif text-xl text-foreground">
                Upload files, fetch URLs, or paste notes
              </h2>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-line bg-background p-1">
              <button
                type="button"
                onClick={() => setSourceTab("file")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  sourceTab === "file"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <FileUp className="h-3 w-3" /> Files
              </button>
              <button
                type="button"
                onClick={() => setSourceTab("url")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  sourceTab === "url"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <Link2 className="h-3 w-3" /> URL
              </button>
              <button
                type="button"
                onClick={() => setSourceTab("note")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  sourceTab === "note"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <FileText className="h-3 w-3" /> Note
              </button>
            </div>
          </div>

          {sourceTab === "file" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) {
                  void handleUploadFiles(e.dataTransfer.files);
                }
              }}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                isDragging
                  ? "border-accent bg-accent-soft"
                  : "border-line bg-background hover:border-foreground/30"
              }`}
            >
              <Upload className="h-6 w-6 text-accent" />
              <p className="mt-2 text-xs font-semibold text-foreground">
                Drop PDF, DOCX, TXT, MD, CSV, JSON, Image, or Audio files here
              </p>
              <p className="mt-1 text-[12px] text-muted">
                PDF/DOCX/CSV parsed locally; screenshots, scanned PDFs, and
                audio transcribed via Gemini Multimodal.
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background">
                {addingSource ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Extracting source…
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Choose files (max 15 MB)
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.md,.markdown,.csv,.tsv,.json,.html,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleUploadFiles(e.target.files);
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {sourceTab === "url" && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                inputMode="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/article-or-changelog"
                className="flex-1 rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <button
                type="button"
                disabled={addingSource || !urlInput.trim()}
                onClick={handleAddUrlOrNote}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-semibold text-background disabled:opacity-50"
              >
                {addingSource ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Fetch &amp; Attach
              </button>
            </div>
          )}

          {sourceTab === "note" && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Source title (e.g. Client call memo)"
                  className="flex-1 rounded-lg border border-line bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                />
                <select
                  value={noteKind}
                  onChange={(e) =>
                    setNoteKind(e.target.value as "note" | "transcript")
                  }
                  className="rounded-lg border border-line bg-background px-2 py-1.5 text-xs"
                >
                  <option value="note">Note</option>
                  <option value="transcript">Call transcript</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Paste customer call notes, bullet points, or an article excerpt..."
                className="w-full rounded-lg border border-line bg-background p-2.5 text-xs leading-relaxed outline-none focus:border-accent"
              />
              <button
                type="button"
                disabled={addingSource || noteContent.trim().length < 20}
                onClick={handleAddUrlOrNote}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Source Note
              </button>
              {noteContent.trim().length > 0 && noteContent.trim().length < 20 && (
                <p className="text-[12px] text-muted">
                  Add at least 20 characters ({noteContent.trim().length} so far).
                </p>
              )}
            </div>
          )}

          {/* Saved Sources Checklist with Expandable Extracted Details */}
          <div className="space-y-2 border-t border-line pt-3">
            <p className="field-label">Source library ({sources.length})</p>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {sources.map((src) => {
                const checked = selectedSourceIds.includes(src.id);
                const expanded = expandedSourceId === src.id;

                return (
                  <div
                    key={src.id}
                    className={`rounded-lg border p-2.5 transition-colors ${
                      checked
                        ? "border-ok/40 bg-background"
                        : "border-line bg-background/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSourceIds((prev) => [...prev, src.id]);
                            } else {
                              setSelectedSourceIds((prev) =>
                                prev.filter((id) => id !== src.id)
                              );
                            }
                          }}
                          className="mt-0.5 accent-[var(--accent)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-xs font-semibold">
                              <span className="font-mono text-muted">
                                [{src.citationNumber}]
                              </span>{" "}
                              {src.title}
                            </p>
                            <span className="rounded-full bg-surface px-1.5 py-0.5 font-mono text-[12px] uppercase text-muted border border-line">
                              {src.extractionMethod || src.kind}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[12px] text-muted">
                            {src.keyFacts[0] || src.content}
                          </p>
                        </div>
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSourceId(expanded ? null : src.id)
                          }
                          aria-label="Inspect extracted source text"
                          className="cursor-pointer p-1 text-muted hover:text-foreground"
                        >
                          {expanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSource(src.id)}
                          aria-label="Remove source"
                          className="cursor-pointer p-1 text-muted hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-2 border-t border-line pt-2 text-[12px] text-muted space-y-1.5">
                        {src.fileName && (
                          <p className="font-mono text-[12px]">
                            File: {src.fileName} (
                            {Math.max(
                              1,
                              Math.round((src.fileSizeBytes || 0) / 1024)
                            )}{" "}
                            KB)
                          </p>
                        )}
                        <p className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-md bg-surface p-2 text-[12px] leading-relaxed text-foreground">
                          {src.content}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Step 2: Multi-format Editor & Grounding Inspector */}
      {activeDraft && (
        <section ref={editorRef} className="card-elevated scroll-mt-20 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-lg text-foreground">
                Review &amp; Grounding
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  activeDraft.status === "approved" ||
                  activeDraft.status === "scheduled" ||
                  activeDraft.status === "published"
                    ? "bg-ok/10 text-ok"
                    : "bg-accent-soft text-accent"
                }`}
              >
                {activeDraft.status === "published"
                  ? "✓ Published"
                  : activeDraft.status === "scheduled"
                    ? "✓ Approved & Scheduled"
                    : activeDraft.status === "approved"
                      ? "✓ Approved"
                      : "Waiting for your approval"}
              </span>
              <span className="rounded-full border border-line bg-background px-2 py-0.5 font-mono text-[12px] text-muted">
                {activeDraft.generationEngine === "grounded-synthesizer" ? "built-in writer" : activeDraft.generationEngine}
              </span>
              {savingDraft && (
                <span className="text-[12px] text-muted">Saving…</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-background p-1">
              {(
                [
                  { id: "post", label: "Post Copy" },
                  { id: "carousel", label: "Carousel (PDF)" },
                  { id: "infographic", label: "Infographic (PNG/SVG)" },
                  { id: "preview", label: "LinkedIn Preview" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setEditorTab(tab.id);
                    // Looking at another tab must not change what a queued post attaches.
                    if (
                      tab.id !== "preview" &&
                      activeDraft.status !== "scheduled" &&
                      activeDraft.status !== "published"
                    ) {
                      void patchDraft(activeDraft.id, {
                        preferredFormat: tab.id,
                      });
                    }
                  }}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    editorTab === tab.id
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* The visual editors need the room, so the inspector goes below them. */}
          <div
            className={`mt-5 grid grid-cols-1 gap-6 ${
              editorTab === "post" || editorTab === "preview"
                ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
                : ""
            }`}
          >
            <div>
              {editorTab === "post" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>
                      Editing copy automatically re-checks source grounding and
                      resets approval until you review.
                    </span>
                    <div className="flex items-center gap-3">
                      {activeDraft.sources.length > 0 && (
                        <label className="min-h-8 flex cursor-pointer items-center gap-1.5 font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={Boolean(activeDraft.includeSourcesFooter)}
                            onChange={(e) =>
                              void patchDraft(activeDraft.id, {
                                includeSourcesFooter: e.target.checked,
                              })
                            }
                            className="accent-[var(--accent)]"
                          />
                          <span>Add sources at end</span>
                        </label>
                      )}
                      <span
                        className={`font-mono ${activeDraft.postText.trim().length > 3000 ? "font-semibold text-danger" : ""}`}
                      >
                        {activeDraft.postText.trim().length.toLocaleString("en-US")} / 3,000
                      </span>
                    </div>
                  </div>
                  <textarea
                    rows={15}
                    aria-label="LinkedIn post text"
                    value={activeDraft.postText}
                    onChange={(e) =>
                      queueDebouncedPatch(activeDraft.id, {
                        postText: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-line bg-background p-4 text-sm leading-relaxed outline-none focus:border-accent"
                  />
                  <WritingChecks text={activeDraft.postText} />
                  {activeDraft.status === "draft" && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          patchDraft(activeDraft.id, { action: "approve" })
                        }
                        className="btn-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />✓ Approve this
                        draft
                      </button>
                    </div>
                  )}
                </div>
              )}

              {editorTab === "carousel" && (
                <CarouselStudio
                  slides={activeDraft.carouselSlides}
                  theme={activeDraft.carouselTheme}
                  onChangeSlides={(carouselSlides) =>
                    queueDebouncedPatch(activeDraft.id, { carouselSlides })
                  }
                  onChangeTheme={(carouselTheme) =>
                    patchDraft(activeDraft.id, { carouselTheme })
                  }
                />
              )}

              {editorTab === "infographic" && (
                <InfographicStudio
                  spec={activeDraft.infographic}
                  onChange={(infographic) =>
                    queueDebouncedPatch(activeDraft.id, { infographic })
                  }
                />
              )}

              {editorTab === "preview" && (
                <LinkedInFeedPreview draft={activeDraft} linkedin={linkedin} />
              )}
            </div>

            <GroundingPanel
              segments={activeDraft.groundedSegments}
              sources={activeDraft.sources}
            />
          </div>
        </section>
      )}

      {/* Step 3: Weekly Schedule Queue */}
      <WeeklyScheduleQueue
        drafts={drafts}
        activeDraftId={activeDraftId}
        linkedin={linkedin}
        autoSend={autoSend}
        onSelectDraft={(id) => {
          openDraft(drafts.find((d) => d.id === id));
          editorRef.current?.scrollIntoView({ block: "start" });
        }}
        onDraftAction={patchDraft}
        onDeleteDraft={handleDeleteDraft}
        onRunQueueNow={handleRunQueueNow}
        onOpenLinkedInConnect={() => {
          setConnectionsTab("linkedin");
          setConnectionsOpen(true);
        }}
      />
    </div>
    </>
  );
}
