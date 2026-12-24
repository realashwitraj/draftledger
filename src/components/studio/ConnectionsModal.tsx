"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { LinkedInConnection, ResearchDepth } from "@/lib/types";
import { readApiJson } from "@/lib/http-json";

export interface SanitizedSettings {
  preferredAiProvider:
    | "auto"
    | "openrouter"
    | "gemini"
    | "openai"
    | "anthropic"
    | "grounded-synthesizer";
  geminiModel: string;
  geminiResearchDepth: ResearchDepth;
  geminiUseGoogleSearch: boolean;
  openrouterModel: string;
  openaiModel: string;
  anthropicModel: string;
  hasGeminiKey: boolean;
  geminiKeyPreview: string | null;
  geminiFromEnv: boolean;
  hasOpenrouterKey: boolean;
  openrouterKeyPreview: string | null;
  openrouterFromEnv?: boolean;
  hasOpenaiKey: boolean;
  openaiKeyPreview: string | null;
  openaiFromEnv?: boolean;
  hasAnthropicKey: boolean;
  anthropicKeyPreview: string | null;
  anthropicFromEnv?: boolean;
  linkedinClientId: string;
  hasLinkedinClientSecret: boolean;
  linkedinClientSecretPreview: string | null;
  linkedinRedirectUri: string;
  liveLinkedInConfigured: boolean;
}

interface ProviderModelOption {
  id: string;
  displayName: string;
}

type GeminiModelOption = ProviderModelOption;

interface OpenRouterModelOption extends ProviderModelOption {
  isFree?: boolean;
}

const DEFAULT_OPENAI_OPTIONS: ProviderModelOption[] = [
  { id: "gpt-4o", displayName: "GPT-4o (Flagship Omni)" },
  { id: "gpt-4.1", displayName: "GPT-4.1 (Coding & Writing)" },
  { id: "gpt-4.1-mini", displayName: "GPT-4.1 Mini (Fast & Low Cost)" },
  { id: "gpt-4o-mini", displayName: "GPT-4o Mini (Lightweight)" },
  { id: "o3", displayName: "o3 (Deep Reasoning)" },
  { id: "o4-mini", displayName: "o4-mini (Fast Reasoning)" },
];

const DEFAULT_ANTHROPIC_OPTIONS: ProviderModelOption[] = [
  { id: "claude-opus-5-5", displayName: "Claude Opus 5.5 (Default Flagship)" },
  { id: "claude-sonnet-4-5", displayName: "Claude Sonnet 4.5 (Fast & Sharp)" },
  { id: "claude-opus-4-1", displayName: "Claude Opus 4.1 (Deep Synthesis)" },
  { id: "claude-3-7-sonnet-latest", displayName: "Claude 3.7 Sonnet (Latest)" },
  { id: "claude-3-5-haiku-latest", displayName: "Claude 3.5 Haiku (Fast)" },
];

function DirectProviderCard(props: {
  title: string;
  description: string;
  keyLabel: string;
  keyPlaceholder: string;
  modelLabel: string;
  modelPlaceholder: string;
  hasKey: boolean;
  keyPreview: string | null;
  fromEnv?: boolean;
  apiKey: string;
  onApiKeyChange: (val: string) => void;
  model: string;
  onModelChange: (val: string) => void;
  models: ProviderModelOption[];
  customMode: boolean;
  onToggleCustomMode: () => void;
  loadingModels: boolean;
  onRefreshModels: () => void;
  testing: boolean;
  onTest: () => void;
  testResult: { ok: boolean; message: string } | null;
  saving: boolean;
  onSaveAndUse: () => void;
  onSaveOnly: () => void;
  onRemoveKey: () => void;
  saveAndUseLabel: string;
  testButtonLabel: string;
}) {
  const isModelInList = props.models.some((m) => m.id === props.model);
  return (
    <div className="rounded-xl border border-line bg-background p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-accent" />
          <span className="text-sm font-semibold">{props.title}</span>
        </div>
        {props.hasKey ? (
          <span className="rounded-full bg-ok/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ok">
            ✓ Connected ({props.keyPreview})
          </span>
        ) : (
          <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[10px] text-muted">
            Not configured
          </span>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted">{props.description}</p>

      <div>
        <label className="field-label mb-1">{props.keyLabel}</label>
        <input
          type="password"
          value={props.apiKey}
          onChange={(e) => props.onApiKeyChange(e.target.value)}
          placeholder={
            props.hasKey
              ? `Saved (${props.keyPreview}) — paste to replace`
              : props.keyPlaceholder
          }
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="field-label">{props.modelLabel}</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={props.onToggleCustomMode}
              className="cursor-pointer text-[11px] font-medium text-accent hover:underline"
            >
              {props.customMode ? "Use model list" : "Enter custom model ID"}
            </button>
            <button
              type="button"
              disabled={props.loadingModels}
              onClick={props.onRefreshModels}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted hover:text-foreground"
            >
              <RefreshCw
                className={`h-3 w-3 ${props.loadingModels ? "animate-spin" : ""}`}
              />
              Refresh live models
            </button>
          </div>
        </div>

        {props.customMode || !isModelInList ? (
          <input
            type="text"
            value={props.model}
            onChange={(e) => props.onModelChange(e.target.value)}
            placeholder={props.modelPlaceholder}
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs outline-none focus:border-accent"
          />
        ) : (
          <select
            value={props.model}
            onChange={(e) => props.onModelChange(e.target.value)}
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
          >
            {props.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} ({m.id})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={props.testing}
          onClick={props.onTest}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-accent bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent"
        >
          {props.testing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
          {props.testButtonLabel}
        </button>
        <button
          type="button"
          disabled={props.saving}
          onClick={props.onSaveAndUse}
          className="cursor-pointer rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background"
        >
          {props.saving ? "Saving…" : props.saveAndUseLabel}
        </button>
        <button
          type="button"
          disabled={props.saving}
          onClick={props.onSaveOnly}
          className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-foreground/30"
        >
          Save Key Only
        </button>
        {props.hasKey && !props.fromEnv && (
          <button
            type="button"
            onClick={props.onRemoveKey}
            className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs text-danger hover:border-danger"
          >
            Remove Key
          </button>
        )}
      </div>

      {props.testResult && (
        <p
          className={`text-xs font-medium ${
            props.testResult.ok ? "text-ok" : "text-danger"
          }`}
        >
          {props.testResult.message}
        </p>
      )}
    </div>
  );
}

export function ConnectionsModal({
  open,
  initialTab = "ai",
  settings,
  linkedin,
  onClose,
  onSettingsUpdated,
  onLinkedInUpdated,
}: {
  open: boolean;
  initialTab?: "ai" | "linkedin";
  settings: SanitizedSettings;
  linkedin: LinkedInConnection;
  onClose: () => void;
  onSettingsUpdated: (next: SanitizedSettings) => void;
  onLinkedInUpdated: (next: LinkedInConnection) => void;
}) {
  const [tab, setTab] = useState<"ai" | "linkedin">(initialTab);

  // AI settings state
  const [provider, setProvider] = useState(settings.preferredAiProvider);
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState(
    settings.geminiModel || "gemini-3.8-flash"
  );
  const [customModelMode, setCustomModelMode] = useState(false);
  const [researchDepth, setResearchDepth] = useState<ResearchDepth>(
    settings.geminiResearchDepth || "mece-executive"
  );
  const [useGoogleSearch, setUseGoogleSearch] = useState(
    Boolean(settings.geminiUseGoogleSearch)
  );
  const [availableModels, setAvailableModels] = useState<GeminiModelOption[]>([
    {
      id: "gemini-3.8-flash",
      displayName: "Gemini 3.8 Flash (Latest recommended — fast & deep reasoning)",
    },
    {
      id: "gemini-2.5-flash",
      displayName: "Gemini 2.5 Flash (Balanced reasoning)",
    },
    {
      id: "gemini-2.5-flash-lite",
      displayName: "Gemini 2.5 Flash-Lite",
    },
  ]);
  const [loadingModels, setLoadingModels] = useState(false);

  // OpenRouter state
  const [openrouterApiKey, setOpenrouterApiKey] = useState("");
  const [openrouterModel, setOpenrouterModel] = useState(
    settings.openrouterModel || "openrouter/free"
  );
  const [customOpenrouterMode, setCustomOpenrouterMode] = useState(false);
  const [openrouterSearch, setOpenrouterSearch] = useState("");
  const [openrouterModels, setOpenrouterModels] = useState<
    OpenRouterModelOption[]
  >([
    {
      id: "openrouter/free",
      displayName: "OpenRouter Free Models Router [Free]",
      isFree: true,
    },
    {
      id: "openrouter/auto",
      displayName: "OpenRouter Auto Router",
    },
    {
      id: "deepseek/deepseek-v3.2",
      displayName: "DeepSeek V3.2",
    },
    {
      id: "openai/gpt-4o",
      displayName: "OpenAI GPT-4o",
    },
  ]);
  const [loadingOpenrouterModels, setLoadingOpenrouterModels] = useState(false);
  const [testingOpenrouter, setTestingOpenrouter] = useState(false);
  const [openrouterTestResult, setOpenrouterTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [openaiModel, setOpenaiModel] = useState(
    settings.openaiModel || "gpt-4o"
  );
  const [customOpenaiMode, setCustomOpenaiMode] = useState(false);
  const [openaiModels, setOpenaiModels] = useState<ProviderModelOption[]>(
    DEFAULT_OPENAI_OPTIONS
  );
  const [loadingOpenaiModels, setLoadingOpenaiModels] = useState(false);
  const [testingOpenai, setTestingOpenai] = useState(false);
  const [openaiTestResult, setOpenaiTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [anthropicApiKey, setAnthropicApiKey] = useState("");
  const [anthropicModel, setAnthropicModel] = useState(
    settings.anthropicModel || "claude-opus-5-5"
  );
  const [customAnthropicMode, setCustomAnthropicMode] = useState(false);
  const [anthropicModels, setAnthropicModels] = useState<ProviderModelOption[]>(
    DEFAULT_ANTHROPIC_OPTIONS
  );
  const [loadingAnthropicModels, setLoadingAnthropicModels] = useState(false);
  const [testingAnthropic, setTestingAnthropic] = useState(false);
  const [anthropicTestResult, setAnthropicTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // LinkedIn OAuth & Token state
  const [liClientId, setLiClientId] = useState(settings.linkedinClientId);
  const [liClientSecret, setLiClientSecret] = useState("");
  const [liRedirectUri, setLiRedirectUri] = useState(
    settings.linkedinRedirectUri ||
      (typeof window !== "undefined"
        ? `${window.location.origin}/api/linkedin/callback`
        : "http://localhost:3000/api/linkedin/callback")
  );
  const [liAccessToken, setLiAccessToken] = useState("");
  const [sandboxName, setSandboxName] = useState("Ashwit Raj");
  const [sandboxHeadline, setSandboxHeadline] = useState(
    "Builder & Founder · DraftLedger Open Source"
  );
  const [copiedCallback, setCopiedCallback] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function refreshGeminiModels(overrideKey?: string) {
    setLoadingModels(true);
    try {
      const res = await fetch("/api/settings/gemini-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: overrideKey?.trim() || geminiApiKey.trim() || undefined,
        }),
      });
      if (res.ok) {
        const json = await readApiJson<{
          models?: GeminiModelOption[];
          liveFetched?: boolean;
        }>(res, "Failed to load Gemini models");
        if (json.models?.length) {
          setAvailableModels(json.models);
          if (
            json.liveFetched &&
            !customModelMode &&
            !json.models.some((m) => m.id === geminiModel)
          ) {
            setGeminiModel(json.models[0].id);
          }
        }
      }
    } catch {
      // Keep the list already shown; Test connection reports the real problem.
    } finally {
      setLoadingModels(false);
    }
  }

  async function refreshOpenRouterModels(overrideKey?: string) {
    setLoadingOpenrouterModels(true);
    try {
      const res = await fetch("/api/settings/openrouter-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: overrideKey?.trim() || openrouterApiKey.trim() || undefined,
        }),
      });
      if (res.ok) {
        const json = await readApiJson<{
          models?: OpenRouterModelOption[];
        }>(res, "Failed to load OpenRouter models");
        if (json.models?.length) {
          setOpenrouterModels(json.models);
        }
      }
    } catch {
      // Keep the list already shown.
    } finally {
      setLoadingOpenrouterModels(false);
    }
  }

  async function refreshDirectProviderModels(
    target: "openai" | "anthropic",
    overrideKey?: string
  ) {
    const isOpenAi = target === "openai";
    const setLoading = isOpenAi ? setLoadingOpenaiModels : setLoadingAnthropicModels;
    const setModels = isOpenAi ? setOpenaiModels : setAnthropicModels;
    const key = overrideKey?.trim() || (isOpenAi ? openaiApiKey : anthropicApiKey).trim();
    const endpoint = isOpenAi
      ? "/api/settings/openai-models"
      : "/api/settings/anthropic-models";

    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: key || undefined }),
      });
      if (res.ok) {
        const json = await readApiJson<{
          models?: ProviderModelOption[];
        }>(res, "Failed to load provider models");
        if (json.models?.length) {
          setModels(json.models);
        }
      }
    } catch {
      // Keep the list already shown.
    } finally {
      setLoading(false);
    }
  }

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setTab(initialTab);
      setProvider(settings.preferredAiProvider);
      setGeminiModel(settings.geminiModel || "gemini-3.8-flash");
      setResearchDepth(settings.geminiResearchDepth || "mece-executive");
      setUseGoogleSearch(Boolean(settings.geminiUseGoogleSearch));
      setOpenrouterModel(settings.openrouterModel || "openrouter/free");
      setOpenaiModel(settings.openaiModel || "gpt-4o");
      setAnthropicModel(settings.anthropicModel || "claude-opus-5-5");
      setLiClientId(settings.linkedinClientId || "");
      setLiRedirectUri(
        settings.linkedinRedirectUri ||
          (typeof window !== "undefined"
            ? `${window.location.origin}/api/linkedin/callback`
            : "http://localhost:3000/api/linkedin/callback")
      );
      if (settings.hasGeminiKey) {
        void refreshGeminiModels();
      }
      if (settings.hasOpenaiKey) {
        void refreshDirectProviderModels("openai");
      }
      if (settings.hasAnthropicKey) {
        void refreshDirectProviderModels("anthropic");
      }
      void refreshOpenRouterModels();
    }
    wasOpenRef.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const callbackDisplay =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/linkedin/callback`
      : "http://localhost:3000/api/linkedin/callback";

  async function saveAiSettings(
    clearKey?: "gemini" | "openrouter" | "openai" | "anthropic",
    overrideModel?: string,
    overrideProvider?: SanitizedSettings["preferredAiProvider"]
  ) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const modelToSave = (overrideModel ?? geminiModel).trim() || "gemini-3.8-flash";
      const providerToSave = overrideProvider ?? provider;
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredAiProvider: providerToSave,
          geminiModel: modelToSave,
          geminiResearchDepth: researchDepth,
          geminiUseGoogleSearch: useGoogleSearch,
          openrouterModel: openrouterModel.trim() || "openrouter/free",
          openaiModel: openaiModel.trim() || "gpt-4o",
          anthropicModel: anthropicModel.trim() || "claude-opus-5-5",
          ...(geminiApiKey.trim() ? { geminiApiKey: geminiApiKey.trim() } : {}),
          ...(openrouterApiKey.trim()
            ? { openrouterApiKey: openrouterApiKey.trim() }
            : {}),
          ...(openaiApiKey.trim() ? { openaiApiKey: openaiApiKey.trim() } : {}),
          ...(anthropicApiKey.trim()
            ? { anthropicApiKey: anthropicApiKey.trim() }
            : {}),
          ...(clearKey === "gemini" ? { clearGeminiKey: true } : {}),
          ...(clearKey === "openrouter" ? { clearOpenrouterKey: true } : {}),
          ...(clearKey === "openai" ? { clearOpenaiKey: true } : {}),
          ...(clearKey === "anthropic" ? { clearAnthropicKey: true } : {}),
        }),
      });
      const json = await readApiJson<{
        settings?: SanitizedSettings;
        error?: string;
      }>(res, "Could not save AI settings");
      if (!res.ok || !json.settings) {
        throw new Error(json.error || "Could not save AI settings.");
      }
      onSettingsUpdated(json.settings);
      setProvider(json.settings.preferredAiProvider);
      if (geminiApiKey.trim()) {
        void refreshGeminiModels(geminiApiKey.trim());
      }
      if (openrouterApiKey.trim()) {
        void refreshOpenRouterModels(openrouterApiKey.trim());
      }
      if (openaiApiKey.trim()) {
        void refreshDirectProviderModels("openai", openaiApiKey.trim());
      }
      if (anthropicApiKey.trim()) {
        void refreshDirectProviderModels("anthropic", anthropicApiKey.trim());
      }
      setGeminiApiKey("");
      setOpenrouterApiKey("");
      setOpenaiApiKey("");
      setAnthropicApiKey("");
      setNotice("AI connection & model settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function testDirectProviderConnection(target: "openai" | "anthropic") {
    const isOpenAi = target === "openai";
    const setTesting = isOpenAi ? setTestingOpenai : setTestingAnthropic;
    const setResult = isOpenAi ? setOpenaiTestResult : setAnthropicTestResult;
    const key = (isOpenAi ? openaiApiKey : anthropicApiKey).trim();
    const model =
      (isOpenAi ? openaiModel : anthropicModel).trim() ||
      (isOpenAi ? "gpt-4o" : "claude-opus-5-5");
    const endpoint = isOpenAi
      ? "/api/settings/test-openai"
      : "/api/settings/test-anthropic";
    const label = isOpenAi ? "OpenAI" : "Anthropic Claude";

    setTesting(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: key || undefined,
          model,
        }),
      });
      const json = await readApiJson<{
        ok?: boolean;
        model?: string;
        latencyMs?: number;
        error?: string;
      }>(res, `${label} check failed`);
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `${label} check failed.`);
      }
      setResult({
        ok: true,
        message: `Connected to ${json.model} (${json.latencyMs}ms).`,
      });
      if (key) {
        await saveAiSettings(undefined, undefined, provider);
      }
      await refreshDirectProviderModels(target, key || undefined);
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : `${label} check failed.`,
      });
    } finally {
      setTesting(false);
    }
  }

  async function testOpenRouterConnection() {
    setTestingOpenrouter(true);
    setOpenrouterTestResult(null);
    setError(null);
    try {
      const targetModel = openrouterModel.trim() || "openrouter/free";
      const res = await fetch("/api/settings/test-openrouter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: openrouterApiKey.trim() || undefined,
          model: targetModel,
        }),
      });
      const json = await readApiJson<{
        ok?: boolean;
        model?: string;
        latencyMs?: number;
        warning?: string;
        error?: string;
      }>(res, "OpenRouter check failed");
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "OpenRouter check failed.");
      }
      setOpenrouterTestResult({
        ok: true,
        message: json.warning
          ? json.warning
          : `Connected to ${json.model} (${json.latencyMs}ms).`,
      });
      if (openrouterApiKey.trim()) {
        await saveAiSettings(undefined, undefined, provider);
      }
    } catch (err) {
      setOpenrouterTestResult({
        ok: false,
        message:
          err instanceof Error ? err.message : "OpenRouter check failed.",
      });
    } finally {
      setTestingOpenrouter(false);
    }
  }

  async function testGeminiConnection() {
    setTestingGemini(true);
    setGeminiTestResult(null);
    setError(null);
    try {
      const res = await fetch("/api/settings/test-gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: geminiApiKey.trim() || undefined,
          model: geminiModel.trim() || "gemini-3.8-flash",
        }),
      });
      const json = await readApiJson<{
        ok?: boolean;
        model?: string;
        migratedFrom?: string;
        latencyMs?: number;
        error?: string;
      }>(res, "Gemini check failed");
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gemini check failed.");
      }
      if (json.model) {
        setGeminiModel(json.model);
      }
      setGeminiTestResult({
        ok: true,
        message: json.migratedFrom
          ? `Connected to ${json.model} (auto-switched from retired ${json.migratedFrom} · ${json.latencyMs}ms).`
          : `Connected to ${json.model} (${json.latencyMs}ms).`,
      });
      await refreshGeminiModels(geminiApiKey.trim() || undefined);
      if (geminiApiKey.trim()) {
        await saveAiSettings(undefined, json.model);
      } else if (json.migratedFrom && json.model) {
        onSettingsUpdated({ ...settings, geminiModel: json.model });
      }
    } catch (err) {
      setGeminiTestResult({
        ok: false,
        message: err instanceof Error ? err.message : "Gemini check failed.",
      });
    } finally {
      setTestingGemini(false);
    }
  }

  async function saveLinkedInAppCreds() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linkedinClientId: liClientId.trim(),
          ...(liClientSecret.trim()
            ? { linkedinClientSecret: liClientSecret.trim() }
            : {}),
          linkedinRedirectUri: liRedirectUri.trim(),
        }),
      });
      const json = await readApiJson<{
        settings?: SanitizedSettings;
        error?: string;
      }>(res, "Failed to save LinkedIn app settings");
      if (!res.ok || !json.settings) {
        throw new Error(json.error || "Failed to save LinkedIn app settings.");
      }
      onSettingsUpdated(json.settings);
      setLiClientSecret("");
      setNotice("LinkedIn Developer App credentials saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function connectWithAccessToken() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/linkedin/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: liAccessToken.trim() }),
      });
      const json = await readApiJson<{
        linkedin?: LinkedInConnection;
        error?: string;
      }>(res, "Token verification failed");
      if (!res.ok || !json.linkedin) {
        throw new Error(json.error || "Token verification failed.");
      }
      onLinkedInUpdated(json.linkedin);
      setLiAccessToken("");
      setNotice(`Connected LinkedIn profile: ${json.linkedin.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Token connection failed.");
    } finally {
      setSaving(false);
    }
  }

  async function connectSandbox() {
    setSaving(true);
    setError(null);
    setNotice(null);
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
      onLinkedInUpdated(json.linkedin);
      setNotice("Connected LinkedIn Official API Sandbox.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sandbox connection failed.");
    } finally {
      setSaving(false);
    }
  }

  async function disconnectLinkedIn() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/linkedin/status", { method: "DELETE" });
      if (!res.ok) throw new Error();
      onLinkedInUpdated({ connected: false, mode: null });
      setNotice("Disconnected LinkedIn.");
    } catch {
      setError("Could not disconnect LinkedIn. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const isSelectedInList = availableModels.some((m) => m.id === geminiModel);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="AI and LinkedIn Connections"
    >
      <div className="card-elevated modal-enter max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="font-serif text-2xl text-foreground">
              Connect Generative AI &amp; LinkedIn
            </h2>
            <p className="mt-1 text-xs text-muted">
              Connect Gemini, OpenAI, Anthropic Claude, or OpenRouter alongside
              LinkedIn. Credentials are stored on your server and never exposed
              back to the browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg border border-line p-1.5 text-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex gap-2 rounded-lg border border-line bg-background p-1">
          <button
            type="button"
            onClick={() => {
              setTab("ai");
              setError(null);
              setNotice(null);
            }}
            className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              tab === "ai"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            Generative AI &amp; Models
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("linkedin");
              setError(null);
              setNotice(null);
            }}
            className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              tab === "linkedin"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            LinkedIn Official Connections
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="sticky top-0 z-10 mt-4 rounded-lg border border-danger/60 bg-surface px-3.5 py-2.5 text-xs text-danger shadow-lg"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="sticky top-0 z-10 mt-4 rounded-lg border border-ok/50 bg-surface px-3.5 py-2.5 text-xs text-ok shadow-lg"
          >
            {notice}
          </div>
        )}

        {tab === "ai" ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-xl border border-line bg-background p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent" />
                  <span className="text-sm font-semibold">
                    Google Gemini API (Flagship Reasoning + Multimodal)
                  </span>
                </div>
                {settings.hasGeminiKey ? (
                  <span className="rounded-full bg-ok/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ok">
                    ✓ Connected ({settings.geminiKeyPreview})
                  </span>
                ) : (
                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[11px] text-muted">
                    Not configured
                  </span>
                )}
              </div>

              <div>
                <label className="field-label mb-1">Gemini API Key</label>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder={
                    settings.hasGeminiKey
                      ? `Saved (${settings.geminiKeyPreview}) — paste to replace`
                      : "AIzaSy..."
                  }
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="field-label">Gemini Model</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomModelMode(!customModelMode)}
                      className="cursor-pointer text-[11px] font-medium text-accent hover:underline"
                    >
                      {customModelMode ? "Use model list" : "Enter custom model ID"}
                    </button>
                    <button
                      type="button"
                      disabled={loadingModels}
                      onClick={() => refreshGeminiModels()}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted hover:text-foreground"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${loadingModels ? "animate-spin" : ""}`}
                      />
                      Refresh live models
                    </button>
                  </div>
                </div>

                {customModelMode || !isSelectedInList ? (
                  <input
                    type="text"
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    placeholder="e.g. gemini-3.8-flash or gemini-2.5-flash"
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs outline-none focus:border-accent"
                  />
                ) : (
                  <select
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                  >
                    {availableModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName} ({m.id})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Research & Thinking Depth + Google Search Grounding */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="field-label mb-1">
                    Research &amp; MECE Thinking Depth
                  </label>
                  <select
                    value={researchDepth}
                    onChange={(e) =>
                      setResearchDepth(e.target.value as ResearchDepth)
                    }
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                  >
                    <option value="mece-executive">
                      Executive MECE Depth (Max Thinking + Deep Synthesis)
                    </option>
                    <option value="deep">
                      Deep Analysis (Medium Thinking Budget)
                    </option>
                    <option value="standard">Standard Speed</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs">
                    <input
                      type="checkbox"
                      checked={useGoogleSearch}
                      onChange={(e) => setUseGoogleSearch(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                    <span>
                      Enable <strong>Google Search</strong> grounding
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={testingGemini}
                  onClick={testGeminiConnection}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-accent bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent"
                >
                  {testingGemini ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Test Gemini Key
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveAiSettings()}
                  className="cursor-pointer rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background"
                >
                  {saving ? "Saving…" : "Save Gemini Settings"}
                </button>
                {settings.hasGeminiKey && !settings.geminiFromEnv && (
                  <button
                    type="button"
                    onClick={() => saveAiSettings("gemini")}
                    className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs text-danger hover:border-danger"
                  >
                    Remove Key
                  </button>
                )}
              </div>

              {geminiTestResult && (
                <p
                  className={`text-xs font-medium ${
                    geminiTestResult.ok ? "text-ok" : "text-danger"
                  }`}
                >
                  {geminiTestResult.message}
                </p>
              )}
            </div>

            {/* OpenRouter Any-Model Card */}
            <div className="rounded-xl border border-line bg-background p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-accent" />
                  <span className="text-sm font-semibold">
                    OpenRouter (300+ Models &amp; Custom Model IDs)
                  </span>
                </div>
                {settings.hasOpenrouterKey ? (
                  <span className="rounded-full bg-ok/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ok">
                    ✓ Key Saved ({settings.openrouterKeyPreview})
                  </span>
                ) : (
                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[10px] text-muted">
                    Not configured
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-muted">
                Route around single-provider rate limits using any OpenRouter
                key (<code>openrouter.ai/keys</code>) — pick any{" "}
                <code>:free</code> or frontier model or enter a custom model ID.
              </p>

              <div>
                <label className="field-label mb-1">OpenRouter API Key</label>
                <input
                  type="password"
                  value={openrouterApiKey}
                  onChange={(e) => setOpenrouterApiKey(e.target.value)}
                  placeholder={
                    settings.hasOpenrouterKey
                      ? `Saved (${settings.openrouterKeyPreview}) — paste to replace`
                      : "sk-or-v1-..."
                  }
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="field-label">OpenRouter Model</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCustomOpenrouterMode(!customOpenrouterMode)
                      }
                      className="cursor-pointer text-[11px] font-medium text-accent hover:underline"
                    >
                      {customOpenrouterMode
                        ? "Browse model list"
                        : "Enter custom model ID"}
                    </button>
                    <button
                      type="button"
                      disabled={loadingOpenrouterModels}
                      onClick={() => refreshOpenRouterModels()}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted hover:text-foreground"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${loadingOpenrouterModels ? "animate-spin" : ""}`}
                      />
                      Refresh catalog
                    </button>
                  </div>
                </div>

                {!customOpenrouterMode && (
                  <input
                    type="text"
                    value={openrouterSearch}
                    onChange={(e) => setOpenrouterSearch(e.target.value)}
                    placeholder="Filter models (e.g. free, deepseek, claude, llama, qwen, gemini)..."
                    className="w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
                  />
                )}

                {customOpenrouterMode ? (
                  <input
                    type="text"
                    value={openrouterModel}
                    onChange={(e) => setOpenrouterModel(e.target.value)}
                    placeholder="e.g. openrouter/free, openai/gpt-4o, deepseek/deepseek-v3.2"
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs outline-none focus:border-accent"
                  />
                ) : (
                  <select
                    value={openrouterModel}
                    onChange={(e) => setOpenrouterModel(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                  >
                    {(() => {
                      const q = openrouterSearch.trim().toLowerCase();
                      const filtered = q
                        ? openrouterModels.filter(
                            (m) =>
                              m.id.toLowerCase().includes(q) ||
                              m.displayName.toLowerCase().includes(q)
                          )
                        : openrouterModels;
                      const currentInCatalog = openrouterModels.find(
                        (m) => m.id === openrouterModel
                      );
                      const list = filtered.some(
                        (m) => m.id === openrouterModel
                      )
                        ? filtered
                        : [
                            currentInCatalog || {
                              id: openrouterModel,
                              displayName: `Custom: ${openrouterModel}`,
                            },
                            ...filtered,
                          ];
                      return list.slice(0, 120).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.displayName} ({m.id})
                        </option>
                      ));
                    })()}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={testingOpenrouter}
                  onClick={testOpenRouterConnection}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-accent bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent"
                >
                  {testingOpenrouter ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Test OpenRouter Key
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveAiSettings(undefined, undefined, "openrouter")}
                  className="cursor-pointer rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background"
                >
                  {saving ? "Saving…" : "Save & Use OpenRouter"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveAiSettings()}
                  className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-foreground/30"
                >
                  Save Key Only
                </button>
                {settings.hasOpenrouterKey && !settings.openrouterFromEnv && (
                  <button
                    type="button"
                    onClick={() => saveAiSettings("openrouter")}
                    className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs text-danger hover:border-danger"
                  >
                    Remove Key
                  </button>
                )}
              </div>

              {openrouterTestResult && (
                <p
                  className={`text-xs font-medium ${
                    openrouterTestResult.ok ? "text-ok" : "text-danger"
                  }`}
                >
                  {openrouterTestResult.message}
                </p>
              )}
            </div>

            <DirectProviderCard
              title="OpenAI API (GPT-4o, GPT-4.1 & Reasoning)"
              description="Connect your direct OpenAI key (platform.openai.com/api-keys) for structured post, carousel, and infographic generation."
              keyLabel="OpenAI API Key"
              keyPlaceholder="sk-proj-..."
              modelLabel="OpenAI Model"
              modelPlaceholder="e.g. gpt-4o, gpt-4.1, o3"
              hasKey={settings.hasOpenaiKey}
              keyPreview={settings.openaiKeyPreview}
              fromEnv={settings.openaiFromEnv}
              apiKey={openaiApiKey}
              onApiKeyChange={setOpenaiApiKey}
              model={openaiModel}
              onModelChange={setOpenaiModel}
              models={openaiModels}
              customMode={customOpenaiMode}
              onToggleCustomMode={() => setCustomOpenaiMode(!customOpenaiMode)}
              loadingModels={loadingOpenaiModels}
              onRefreshModels={() => refreshDirectProviderModels("openai")}
              testing={testingOpenai}
              onTest={() => testDirectProviderConnection("openai")}
              testResult={openaiTestResult}
              saving={saving}
              onSaveAndUse={() => saveAiSettings(undefined, undefined, "openai")}
              onSaveOnly={() => saveAiSettings()}
              onRemoveKey={() => saveAiSettings("openai")}
              saveAndUseLabel="Save & Use OpenAI"
              testButtonLabel="Test OpenAI Key"
            />

            <DirectProviderCard
              title="Anthropic Claude API (Opus & Sonnet)"
              description="Connect your direct Anthropic key (console.anthropic.com) for high-nuance founder writing and structured decks."
              keyLabel="Anthropic API Key"
              keyPlaceholder="sk-ant-..."
              modelLabel="Claude Model"
              modelPlaceholder="e.g. claude-opus-5-5 or claude-sonnet-4-5"
              hasKey={settings.hasAnthropicKey}
              keyPreview={settings.anthropicKeyPreview}
              fromEnv={settings.anthropicFromEnv}
              apiKey={anthropicApiKey}
              onApiKeyChange={setAnthropicApiKey}
              model={anthropicModel}
              onModelChange={setAnthropicModel}
              models={anthropicModels}
              customMode={customAnthropicMode}
              onToggleCustomMode={() =>
                setCustomAnthropicMode(!customAnthropicMode)
              }
              loadingModels={loadingAnthropicModels}
              onRefreshModels={() => refreshDirectProviderModels("anthropic")}
              testing={testingAnthropic}
              onTest={() => testDirectProviderConnection("anthropic")}
              testResult={anthropicTestResult}
              saving={saving}
              onSaveAndUse={() =>
                saveAiSettings(undefined, undefined, "anthropic")
              }
              onSaveOnly={() => saveAiSettings()}
              onRemoveKey={() => saveAiSettings("anthropic")}
              saveAndUseLabel="Save & Use Claude"
              testButtonLabel="Test Claude Key"
            />

            <div className="rounded-xl border border-line bg-background p-4 space-y-3">
              <div>
                <label className="field-label mb-1">
                  Generation Engine Priority
                </label>
                <select
                  value={provider}
                  onChange={(e) =>
                    setProvider(
                      e.target.value as SanitizedSettings["preferredAiProvider"]
                    )
                  }
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                >
                  <option value="auto">
                    Auto (Gemini → OpenRouter → OpenAI → Anthropic → Grounded Synthesizer)
                  </option>
                  <option value="openrouter">
                    OpenRouter ({openrouterModel || "custom model"})
                  </option>
                  <option value="gemini">
                    Google Gemini ({geminiModel || "gemini-3.8-flash"})
                  </option>
                  <option value="openai">
                    OpenAI ({openaiModel || "gpt-4o"})
                  </option>
                  <option value="anthropic">
                    Anthropic Claude ({anthropicModel || "claude-opus-5-5"})
                  </option>
                  <option value="grounded-synthesizer">
                    Built-in Grounded Synthesizer (Offline / Zero-key)
                  </option>
                </select>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => saveAiSettings()}
                className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold hover:border-foreground/30"
              >
                {saving ? "Saving…" : "Save Engine Priority"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {linkedin.connected && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ok/30 bg-ok/10 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Connected: {linkedin.name}
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    {linkedin.memberUrn} · Mode: {linkedin.mode}
                    {linkedin.expiresAt
                      ? ` · Expires ${new Date(linkedin.expiresAt).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {linkedin.mode === "linkedin-api" && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        setError(null);
                        setNotice(null);
                        try {
                          const res = await fetch(
                            "/api/linkedin/status?verify=1"
                          );
                          const json = await readApiJson<{
                            linkedin?: LinkedInConnection;
                            error?: string;
                          }>(res, "LinkedIn token check failed");
                          if (!res.ok || !json.linkedin) {
                            throw new Error(
                              json.error || "LinkedIn token check failed."
                            );
                          }
                          onLinkedInUpdated(json.linkedin);
                          setNotice(
                            `Verified live LinkedIn connection for ${json.linkedin.name}.`
                          );
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : "LinkedIn verification failed."
                          );
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-accent"
                    >
                      Verify Live Token
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={disconnectLinkedIn}
                    className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-danger hover:border-danger"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-line bg-background p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-link" />
                  <span className="text-sm font-semibold">
                    1. Official LinkedIn OAuth 2.0 App
                  </span>
                </div>
                {settings.liveLinkedInConfigured && (
                  <span className="rounded-full bg-ok/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ok">
                    ✓ OAuth App Ready
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted">
                Create an app in the LinkedIn Developer Portal with{" "}
                <strong>Sign In with LinkedIn using OpenID Connect</strong> and{" "}
                <strong>Share on LinkedIn</strong>, then add this Redirect URL:
              </p>
              <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5">
                <code className="flex-1 truncate font-mono text-[11px]">
                  {callbackDisplay}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(callbackDisplay);
                    setCopiedCallback(true);
                    setTimeout(() => setCopiedCallback(false), 1500);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-accent"
                >
                  <Copy className="h-3 w-3" />
                  {copiedCallback ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="field-label mb-1">Client ID</label>
                  <input
                    type="text"
                    value={liClientId}
                    onChange={(e) => setLiClientId(e.target.value)}
                    placeholder="77xxxxxxxxxxxx"
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="field-label mb-1">
                    Client Secret{" "}
                    {settings.hasLinkedinClientSecret
                      ? `(${settings.linkedinClientSecretPreview})`
                      : ""}
                  </label>
                  <input
                    type="password"
                    value={liClientSecret}
                    onChange={(e) => setLiClientSecret(e.target.value)}
                    placeholder={
                      settings.hasLinkedinClientSecret
                        ? "Saved — paste to replace"
                        : "WPL_AP1...."
                    }
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="field-label mb-1">Redirect URI</label>
                <input
                  type="text"
                  inputMode="url"
                  value={liRedirectUri}
                  onChange={(e) => setLiRedirectUri(e.target.value)}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveLinkedInAppCreds}
                  className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold hover:border-foreground/30"
                >
                  Save OAuth Credentials
                </button>
                {settings.liveLinkedInConfigured && (
                  <a
                    href="/api/linkedin/auth"
                    className="inline-flex items-center rounded-lg bg-link px-4 py-2 text-xs font-semibold text-background"
                  >
                    Authorize with LinkedIn →
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-background p-4 space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-accent" />
                <span className="text-sm font-semibold">
                  2. Direct LinkedIn OAuth Access Token
                </span>
              </div>
              <p className="text-xs text-muted">
                Already generated an OAuth token from LinkedIn&apos;s Token
                Generator? Paste it below to verify your live profile via{" "}
                <code>/v2/userinfo</code> and publish directly to LinkedIn.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="password"
                  value={liAccessToken}
                  onChange={(e) => setLiAccessToken(e.target.value)}
                  placeholder="AQX..."
                  className="flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
                <button
                  type="button"
                  disabled={saving || liAccessToken.trim().length < 12}
                  onClick={connectWithAccessToken}
                  className="cursor-pointer rounded-lg bg-link px-4 py-2 text-xs font-semibold text-background disabled:opacity-50"
                >
                  Verify &amp; Connect Token
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-background p-4 space-y-3">
              <span className="text-sm font-semibold">
                3. Local Official API Sandbox (Testing)
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={sandboxName}
                  onChange={(e) => setSandboxName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
                />
                <input
                  type="text"
                  value={sandboxHeadline}
                  onChange={(e) => setSandboxHeadline(e.target.value)}
                  placeholder="Headline"
                  className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
                />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={connectSandbox}
                className="cursor-pointer rounded-lg bg-foreground px-4 py-2 text-xs font-semibold text-background"
              >
                Connect Local Sandbox
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
