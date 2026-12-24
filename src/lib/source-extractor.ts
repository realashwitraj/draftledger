import * as cheerio from "cheerio";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import {
  DEFAULT_GEMINI_MODEL,
  generateGeminiWithFallback,
} from "./gemini-models";
import type { SourceKind, SourceMaterial } from "./types";
import { makeId } from "./store";
import { normalizeHttpUrl } from "./http-json";
import { readPage } from "./page-text";

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^\[?fe80:/i,
  /^\[?fc00:/i,
  /^\[?fd00:/i,
  /\.local$/i,
  /\.internal$/i,
];

function assertSafePublicUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(normalizeHttpUrl(rawUrl));
  } catch {
    throw new Error("Please enter a valid http:// or https:// URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const host = parsed.hostname;
  if (!host || PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error("Private or loopback network URLs cannot be fetched.");
  }

  return parsed;
}

export function extractKeyFacts(text: string, maxFacts = 6): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];

  const rawSentences = normalized
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && s.length <= 300);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const s of rawSentences) {
    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(s);
    }
  }

  const scored = unique.map((sentence, index) => {
    let score = 0;
    if (/\d+%|\$\d+|\b\d+x\b|\b\d{2,}\b/i.test(sentence)) score += 4;
    if (
      /\b(because|instead|however|revealed|found|showed|customers|buyers|teams|avoid|stopped|drove|cut|reduced|increased)\b/i.test(
        sentence
      )
    ) {
      score += 2;
    }
    if (sentence.length >= 40 && sentence.length <= 200) score += 2;
    if (index < 4) score += 1;
    return { sentence, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, maxFacts).map((item) => item.sentence);
}

export async function ingestUrlSource(
  rawUrl: string,
  citationNumber: number
): Promise<SourceMaterial> {
  const parsed = assertSafePublicUrl(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(parsed.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "DraftLedgerBot/1.0 (+https://github.com/realashwitraj/draftledger; source-grounding-fetcher)",
        Accept:
          "text/html,text/plain,text/markdown,application/xhtml+xml,application/pdf",
      },
    });

    if ([401, 403, 429, 451, 999].includes(response.status)) {
      throw new Error(
        `${parsed.hostname} does not let apps read its pages (HTTP ${response.status}). Open the page, copy the text, and add it under Note.`
      );
    }
    if (!response.ok) {
      throw new Error(
        `Could not fetch that page (HTTP ${response.status}). Check the link.`
      );
    }

    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("application/pdf")) {
      const name = (parsed.pathname.split("/").pop() || parsed.hostname)
        .replace(/\.pdf$/i, "")
        .replace(/%20/g, " ");
      const pdf = await ingestUploadedFile({
        fileName: `${name}.pdf`,
        mimeType: "application/pdf",
        bytes: new Uint8Array(await response.arrayBuffer()),
        citationNumber,
      });
      return {
        ...pdf,
        kind: "url",
        url: parsed.toString(),
        domain: parsed.hostname.replace(/^www\./, ""),
      };
    }
    if (
      contentType &&
      !contentType.includes("text/") &&
      !contentType.includes("application/xhtml") &&
      !contentType.includes("application/json")
    ) {
      throw new Error(`Unsupported content type: ${contentType}`);
    }

    const rawBody = (await response.text()).slice(0, 3_000_000);
    let title = parsed.hostname;
    let bodyText = rawBody;

    if (contentType.includes("html") || rawBody.trim().startsWith("<")) {
      const page = readPage(rawBody);
      if (page.title) title = page.title.slice(0, 140);
      bodyText = page.text.slice(0, 16_000);
    } else {
      bodyText = rawBody.replace(/\s+/g, " ").trim().slice(0, 16_000);
    }

    if (bodyText.length < 40) {
      throw new Error(
        "That page shows no readable text without a browser. Copy the text and add it under Note."
      );
    }

    const keyFacts = extractKeyFacts(bodyText);
    return {
      id: makeId("src"),
      citationNumber,
      kind: "url",
      extractionMethod: "url",
      title,
      url: parsed.toString(),
      domain: parsed.hostname.replace(/^www\./, ""),
      content: bodyText,
      keyFacts: keyFacts.length ? keyFacts : [bodyText.slice(0, 220)],
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Fetching that URL timed out after 10 seconds.");
    }
    if (err instanceof TypeError && err.message === "fetch failed") {
      throw new Error(`Could not reach ${parsed.hostname}. Check the link.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function createTextSource(params: {
  kind: Exclude<SourceKind, "url" | "file">;
  title: string;
  content: string;
  citationNumber: number;
}): SourceMaterial {
  const cleanContent = params.content.trim().slice(0, 16_000);
  if (cleanContent.length < 20) {
    throw new Error("Please include at least 20 characters of source material.");
  }

  const cleanTitle =
    params.title.trim().slice(0, 140) ||
    (params.kind === "transcript" ? "Conversation / Call Transcript" : "Founder Note");

  const keyFacts = extractKeyFacts(cleanContent);
  return {
    id: makeId("src"),
    citationNumber: params.citationNumber,
    kind: params.kind,
    extractionMethod: "note",
    title: cleanTitle,
    content: cleanContent,
    keyFacts: keyFacts.length ? keyFacts : [cleanContent.slice(0, 220)],
    createdAt: new Date().toISOString(),
  };
}

async function extractWithGeminiMultimodal(params: {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  apiKey: string;
  model: string;
}): Promise<string> {
  const base64 = Buffer.from(params.bytes).toString("base64");

  const prompt = `Extract all factual content, key observations, quotes, metrics, and structure from this uploaded file (${params.fileName}) so it can serve as a verifiable citation source for a LinkedIn post.
- If it is an image/screenshot/slide, transcribe all visible text and describe key data points accurately.
- If it is an audio recording, provide a faithful transcript and bulleted key takeaways.
- If it is a PDF, extract the complete readable text cleanly.
Do NOT invent facts not present in the file.`;

  const { response } = await generateGeminiWithFallback({
    apiKey: params.apiKey,
    preferredModel: params.model || DEFAULT_GEMINI_MODEL,
    runWithModel: (ai, model) =>
      ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inlineData: { mimeType: params.mimeType, data: base64 } },
            ],
          },
        ],
      }),
  });

  return (response.text || "").trim();
}

export async function ingestUploadedFile(params: {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  citationNumber: number;
  customTitle?: string;
  geminiApiKey?: string;
  geminiModel?: string;
}): Promise<SourceMaterial> {
  const { fileName, bytes, citationNumber } = params;
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  const mime = (params.mimeType || "").toLowerCase();

  if (bytes.byteLength === 0) {
    throw new Error(`Uploaded file "${fileName}" is empty.`);
  }
  if (bytes.byteLength > 15 * 1024 * 1024) {
    throw new Error(`File "${fileName}" exceeds the 15 MB limit.`);
  }

  let extractedText = "";
  let extractionMethod: SourceMaterial["extractionMethod"] = "text";

  if (ext === "pdf" || mime === "application/pdf") {
    extractionMethod = "pdf";
    try {
      const parsed = await extractText(new Uint8Array(bytes), {
        mergePages: true,
      });
      extractedText = (Array.isArray(parsed.text) ? parsed.text.join("\n\n") : parsed.text || "").trim();
    } catch {
      extractedText = "";
    }

    // Scanned PDF fallback to Gemini Multimodal when configured
    if (extractedText.length < 60 && params.geminiApiKey) {
      extractionMethod = "gemini-multimodal";
      extractedText = await extractWithGeminiMultimodal({
        bytes,
        mimeType: "application/pdf",
        fileName,
        apiKey: params.geminiApiKey,
        model: params.geminiModel || DEFAULT_GEMINI_MODEL,
      });
    }
  } else if (
    ext === "docx" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    extractionMethod = "docx";
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    extractedText = (result.value || "").trim();
  } else if (ext === "csv" || ext === "tsv" || mime === "text/csv") {
    extractionMethod = "csv";
    const raw = Buffer.from(bytes).toString("utf8").trim();
    const lines = raw.split(/\r?\n/).slice(0, 120);
    extractedText = lines.join("\n");
  } else if (ext === "json" || mime === "application/json") {
    extractionMethod = "text";
    const raw = Buffer.from(bytes).toString("utf8");
    try {
      extractedText = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      extractedText = raw;
    }
  } else if (ext === "html" || ext === "htm" || mime === "text/html") {
    extractionMethod = "text";
    const $ = cheerio.load(Buffer.from(bytes).toString("utf8"));
    $("script, style, svg").remove();
    extractedText = $("body").text().replace(/\s+/g, " ").trim();
  } else if (
    ["png", "jpg", "jpeg", "webp", "gif", "mp3", "wav", "m4a", "ogg", "webm"].includes(ext) ||
    mime.startsWith("image/") ||
    mime.startsWith("audio/")
  ) {
    if (!params.geminiApiKey) {
      throw new Error(
        `To extract text/insights from "${fileName}" (${mime || ext}), connect your Gemini API key in AI & LinkedIn Connections.`
      );
    }
    const inferredMime =
      mime ||
      (ext === "png"
        ? "image/png"
        : ext === "jpg" || ext === "jpeg"
          ? "image/jpeg"
          : ext === "webp"
            ? "image/webp"
            : ext === "mp3"
              ? "audio/mp3"
              : ext === "wav"
                ? "audio/wav"
                : ext === "m4a"
                  ? "audio/mp4"
                  : "application/octet-stream");
    extractionMethod = "gemini-multimodal";
    extractedText = await extractWithGeminiMultimodal({
      bytes,
      mimeType: inferredMime,
      fileName,
      apiKey: params.geminiApiKey,
      model: params.geminiModel || "gemini-2.5-flash",
    });
  } else if (
    ["txt", "md", "markdown", "log", "yaml", "yml"].includes(ext) ||
    mime.startsWith("text/")
  ) {
    extractionMethod = "text";
    extractedText = Buffer.from(bytes).toString("utf8").trim();
  } else {
    throw new Error(
      `Unsupported file format "${fileName}". Supported: PDF, DOCX, TXT, MD, CSV, JSON, HTML, PNG/JPG/WEBP, MP3/WAV/M4A.`
    );
  }

  const cleanContent = extractedText.slice(0, 20_000).trim();
  if (cleanContent.length < 15) {
    throw new Error(
      `Could not extract readable text from "${fileName}". If it is a scanned document, connect a Gemini API key in Connections.`
    );
  }

  const keyFacts = extractKeyFacts(cleanContent);
  const title =
    params.customTitle?.trim().slice(0, 140) ||
    fileName.replace(/\.[^.]+$/, "").slice(0, 140) ||
    fileName;

  return {
    id: makeId("src"),
    citationNumber,
    kind: "file",
    fileName,
    mimeType: mime || `application/${ext || "octet-stream"}`,
    fileSizeBytes: bytes.byteLength,
    extractionMethod,
    title,
    content: cleanContent,
    keyFacts: keyFacts.length ? keyFacts : [cleanContent.slice(0, 220)],
    createdAt: new Date().toISOString(),
  };
}
