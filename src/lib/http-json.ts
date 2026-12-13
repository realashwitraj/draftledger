/**
 * Parses a fetch Response as JSON without letting WebKit/Safari throw cryptic
 * pattern-mismatch SyntaxErrors on non-JSON or empty error pages.
 */
export async function readApiJson<T>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const raw = await res.text();
  if (!raw.trim()) {
    if (!res.ok) {
      throw new Error(`${fallbackError} (HTTP ${res.status}).`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    const plain = raw
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);
    if (!res.ok) {
      throw new Error(
        plain
          ? `${fallbackError} (HTTP ${res.status}): ${plain}`
          : `${fallbackError} (HTTP ${res.status}).`
      );
    }
    throw new Error(`${fallbackError}: Unexpected response format from server.`);
  }
}

/**
 * Strips whitespace/line breaks from pasted keys/tokens and ensures the value
 * only contains printable ASCII bytes safe for HTTP Authorization headers.
 */
export function sanitizeApiToken(raw: string, providerLabel: string): string {
  const cleaned = raw.replace(/[\r\n\t]+/g, "").trim();
  if (!cleaned) return "";
  if (cleaned.includes("\u2022") || cleaned.includes("•")) {
    throw new Error(
      `The pasted ${providerLabel} key contains masked bullet characters (••••). Paste your actual raw API key or leave the field blank to keep the saved key.`
    );
  }
  for (let i = 0; i < cleaned.length; i++) {
    const code = cleaned.charCodeAt(i);
    if (code < 0x21 || code > 0x7e) {
      throw new Error(
        `The ${providerLabel} API key contains an invalid character. Re-copy the plain key with no quotes or spaces.`
      );
    }
  }
  return cleaned;
}

/**
 * Normalizes user-entered URLs so bare domains like "example.com/post"
 * parse cleanly without browser URL pattern validation errors.
 */
export function normalizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(?:[/:?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

/**
 * Formats HTTP errors from LLM providers, including nested OpenRouter upstream
 * provider metadata (metadata.provider_name / metadata.raw) instead of generic messages.
 */
export function providerHttpError(
  providerName: string,
  status: number,
  body: string
): Error {
  let detail = body.trim() || "no details";
  try {
    const parsed = JSON.parse(body) as {
      error?:
        | string
        | {
            message?: string;
            metadata?: {
              provider_name?: string;
              raw?: string;
            };
          };
    };
    const errObj =
      parsed.error && typeof parsed.error === "object" ? parsed.error : null;
    const baseMsg =
      typeof parsed.error === "string" ? parsed.error : errObj?.message;
    const upstreamProvider = errObj?.metadata?.provider_name?.trim();
    const rawDetail = errObj?.metadata?.raw?.trim();
    if (rawDetail && rawDetail !== baseMsg) {
      detail = upstreamProvider
        ? `${upstreamProvider}: ${rawDetail}`
        : rawDetail;
    } else if (baseMsg) {
      detail = upstreamProvider ? `${baseMsg} (${upstreamProvider})` : baseMsg;
    }
  } catch {
    // keep trimmed body text
  }
  detail = detail.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  detail = detail.slice(0, 260).replace(/[.\s]*$/, ".");
  if (status === 401 || status === 403) {
    return new Error(
      `${providerName} rejected the API key (HTTP ${status}): ${detail} Check or replace the ${providerName} key in Connections.`
    );
  }
  if (status === 429) {
    return new Error(
      `${providerName} rate limit (HTTP 429): ${detail}`
    );
  }
  return new Error(`${providerName} returned HTTP ${status}: ${detail}`);
}

/**
 * Extracts the first complete balanced JSON object from raw model output,
 * ignoring leading/trailing commentary or markdown code fences.
 */
export function extractFirstJsonObject(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return cleaned.slice(start, i + 1);
      }
    }
  }
  return null;
}
