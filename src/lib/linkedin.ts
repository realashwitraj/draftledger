import crypto from "node:crypto";
import type { AppSettings, LinkedInConnection } from "./types";

const LINKEDIN_AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
const LINKEDIN_TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const LINKEDIN_USERINFO_URL = "https://api.linkedin.com/v2/userinfo";
const LINKEDIN_ME_URL = "https://api.linkedin.com/v2/me";
const LINKEDIN_REST_ME_URL = "https://api.linkedin.com/rest/me";
const LINKEDIN_POSTS_URL = "https://api.linkedin.com/rest/posts";
const LINKEDIN_UGC_POSTS_URL = "https://api.linkedin.com/v2/ugcPosts";
const LINKEDIN_ASSETS_REGISTER_URL =
  "https://api.linkedin.com/v2/assets?action=registerUpload";
const LINKEDIN_IMAGES_INIT_URL =
  "https://api.linkedin.com/rest/images?action=initializeUpload";
const LINKEDIN_DOCUMENTS_INIT_URL =
  "https://api.linkedin.com/rest/documents?action=initializeUpload";

interface PendingOAuthEntry {
  origin: string;
  redirectUri: string;
  createdAt: number;
}

const g = globalThis as typeof globalThis & {
  __draftledgerPendingOAuth?: Map<string, PendingOAuthEntry>;
  __draftledgerWorkingLiVersion?: string;
};

function getPendingOAuthMap(): Map<string, PendingOAuthEntry> {
  if (!g.__draftledgerPendingOAuth) {
    g.__draftledgerPendingOAuth = new Map();
  }
  const now = Date.now();
  for (const [k, v] of g.__draftledgerPendingOAuth.entries()) {
    if (now - v.createdAt > 10 * 60 * 1000) {
      g.__draftledgerPendingOAuth.delete(k);
    }
  }
  return g.__draftledgerPendingOAuth;
}

export function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    url.protocol.replace(":", "") ||
    "http";

  if (host && !host.startsWith("0.0.0.0")) {
    return `${proto}://${host}`;
  }
  return url.origin.replace("0.0.0.0", "localhost");
}

export function createPendingOAuthState(
  origin: string,
  settings?: AppSettings
): string {
  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = getLinkedInRedirectUri(origin, settings);
  getPendingOAuthMap().set(state, {
    origin,
    redirectUri,
    createdAt: Date.now(),
  });
  return state;
}

export function consumePendingOAuthState(
  state: string
): PendingOAuthEntry | null {
  const map = getPendingOAuthMap();
  const entry = map.get(state) || null;
  if (entry) map.delete(state);
  return entry;
}

function getCandidateApiVersions(): string[] {
  const candidates: string[] = [];
  if (process.env.LINKEDIN_API_VERSION?.trim()) {
    candidates.push(process.env.LINKEDIN_API_VERSION.trim());
  }
  if (g.__draftledgerWorkingLiVersion) {
    candidates.push(g.__draftledgerWorkingLiVersion);
  }

  // Recent monthly YYYYMM versions covering real-world and container clocks
  const now = new Date();
  for (let offset = 0; offset <= 3; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
    candidates.push(ym);
  }

  for (const fallback of [
    "202611",
    "202610",
    "202606",
    "202604",
    "202602",
    "202601",
    "202511",
    "202509",
    "202506",
    "202504",
  ]) {
    candidates.push(fallback);
  }

  return Array.from(new Set(candidates));
}

function isVersionError(status: number, bodyText: string): boolean {
  if (status === 426) return true;
  const lower = bodyText.toLowerCase();
  return (
    lower.includes("nonexistent_version") ||
    lower.includes("version_missing") ||
    lower.includes("invalid version") ||
    lower.includes("sunset") ||
    lower.includes("linkedin-version")
  );
}

function formatLinkedInApiError(status: number, rawBody: string): string {
  try {
    const parsed = JSON.parse(rawBody) as {
      message?: string;
      code?: string;
      serviceErrorCode?: number;
      error_description?: string;
    };
    const msg =
      parsed.message || parsed.error_description || rawBody.slice(0, 300);
    if (status === 401) {
      return `LinkedIn rejected the token (401 Unauthorized): ${msg}. Reconnect your LinkedIn token.`;
    }
    if (status === 403) {
      return `LinkedIn denied permission (403 Forbidden): ${msg}. Verify your LinkedIn app has "Share on LinkedIn" (w_member_social) enabled.`;
    }
    if (status === 422 && msg.toLowerCase().includes("duplicate")) {
      return `LinkedIn rejected duplicate post content (422): edit the post text slightly before publishing again.`;
    }
    return `LinkedIn API error (${status}): ${msg}`;
  } catch {
    return `LinkedIn API error (${status}): ${rawBody.slice(0, 300) || "Unknown error"}`;
  }
}

export function resolveLinkedInCredentials(settings?: AppSettings) {
  const clientId =
    settings?.linkedinClientId?.trim() ||
    process.env.LINKEDIN_CLIENT_ID?.trim() ||
    "";
  const clientSecret =
    settings?.linkedinClientSecret?.trim() ||
    process.env.LINKEDIN_CLIENT_SECRET?.trim() ||
    "";
  const redirectUri =
    settings?.linkedinRedirectUri?.trim() ||
    process.env.LINKEDIN_REDIRECT_URI?.trim() ||
    "";
  return { clientId, clientSecret, redirectUri };
}

export function isLiveLinkedInConfigured(settings?: AppSettings): boolean {
  const { clientId, clientSecret } = resolveLinkedInCredentials(settings);
  return Boolean(clientId && clientSecret);
}

export function getLinkedInRedirectUri(
  origin: string,
  settings?: AppSettings
): string {
  const { redirectUri } = resolveLinkedInCredentials(settings);
  return redirectUri || `${origin}/api/linkedin/callback`;
}

export function buildLinkedInAuthUrl(
  state: string,
  origin: string,
  settings?: AppSettings
): string {
  const { clientId } = resolveLinkedInCredentials(settings);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: getLinkedInRedirectUri(origin, settings),
    state,
    scope: "openid profile email w_member_social",
  });
  return `${LINKEDIN_AUTH_URL}?${params.toString()}`;
}

export async function fetchLinkedInMemberFromToken(
  accessToken: string,
  expiresInSeconds?: number,
  scopes?: string[]
): Promise<LinkedInConnection> {
  // Primary: OpenID Connect userinfo endpoint
  const userRes = await fetch(LINKEDIN_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (userRes.ok) {
    const user = (await userRes.json()) as {
      sub: string;
      name?: string;
      email?: string;
    };
    const name = user.name || "LinkedIn Member";
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");

    return {
      connected: true,
      mode: "linkedin-api",
      memberUrn: `urn:li:person:${user.sub}`,
      name,
      email: user.email,
      headline: "Connected via LinkedIn Official OAuth 2.0",
      avatarInitials: initials || "LI",
      scopes: scopes || ["openid", "profile", "email", "w_member_social"],
      accessToken,
      expiresAt: expiresInSeconds
        ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
        : undefined,
      connectedAt: new Date().toISOString(),
    };
  }

  // Fallback 1: /v2/me for legacy tokens
  const meRes = await fetch(LINKEDIN_ME_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (meRes.ok) {
    const me = (await meRes.json()) as {
      id: string;
      localizedFirstName?: string;
      localizedLastName?: string;
    };
    const name =
      [me.localizedFirstName, me.localizedLastName].filter(Boolean).join(" ") ||
      "LinkedIn Member";
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");

    return {
      connected: true,
      mode: "linkedin-api",
      memberUrn: `urn:li:person:${me.id}`,
      name,
      headline: "Connected via LinkedIn Official API Token",
      avatarInitials: initials || "LI",
      scopes: scopes || ["w_member_social"],
      accessToken,
      expiresAt: expiresInSeconds
        ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
        : undefined,
      connectedAt: new Date().toISOString(),
    };
  }

  // Fallback 2: /rest/me
  for (const version of getCandidateApiVersions().slice(0, 3)) {
    const restMeRes = await fetch(LINKEDIN_REST_ME_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "LinkedIn-Version": version,
        "X-Restli-Protocol-Version": "2.0.0",
      },
    });
    if (restMeRes.ok) {
      const me = (await restMeRes.json()) as {
        id?: string;
        localizedFirstName?: string;
        localizedLastName?: string;
      };
      if (me.id) {
        g.__draftledgerWorkingLiVersion = version;
        const name =
          [me.localizedFirstName, me.localizedLastName].filter(Boolean).join(" ") ||
          "LinkedIn Member";
        const initials = name
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() || "")
          .join("");
        return {
          connected: true,
          mode: "linkedin-api",
          memberUrn: `urn:li:person:${me.id}`,
          name,
          headline: "Connected via LinkedIn Official REST API",
          avatarInitials: initials || "LI",
          scopes: scopes || ["w_member_social"],
          accessToken,
          expiresAt: expiresInSeconds
            ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
            : undefined,
          connectedAt: new Date().toISOString(),
        };
      }
    }
  }

  const errText = await userRes.text().catch(() => "");
  throw new Error(
    `LinkedIn rejected the access token (${userRes.status}): ${errText || "Ensure scopes include openid, profile, and w_member_social."}`
  );
}

export async function exchangeLinkedInCode(
  code: string,
  redirectUri: string,
  settings?: AppSettings
): Promise<LinkedInConnection> {
  const { clientId, clientSecret } = resolveLinkedInCredentials(settings);
  if (!clientId || !clientSecret) {
    throw new Error("LinkedIn OAuth credentials are not configured.");
  }

  const tokenRes = await fetch(LINKEDIN_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`LinkedIn token exchange failed: ${errText}`);
  }

  const tokenJson = (await tokenRes.json()) as {
    access_token: string;
    expires_in: number;
    scope?: string;
  };

  return fetchLinkedInMemberFromToken(
    tokenJson.access_token,
    tokenJson.expires_in,
    (tokenJson.scope || "openid profile email w_member_social").split(/[\s,]+/)
  );
}

export interface PublishMediaAttachment {
  kind: "image" | "document";
  bytes: Uint8Array;
  mimeType: string;
  title: string;
}

async function putBinaryToSignedUrl(
  uploadUrl: string,
  media: PublishMediaAttachment,
  accessToken: string
): Promise<void> {
  // LinkedIn DMS pre-signed URLs authenticate via URL/token query params;
  // omit Authorization first so storage proxies do not reject conflicting auth headers.
  let putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": media.mimeType,
    },
    body: Buffer.from(media.bytes),
  });

  if (putRes.status === 401 || putRes.status === 403) {
    putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": media.mimeType,
      },
      body: Buffer.from(media.bytes),
    });
  }

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => "");
    throw new Error(
      `LinkedIn ${media.kind} binary upload failed (${putRes.status}): ${errText}`
    );
  }
}

async function waitForRestMediaReady(
  assetUrn: string,
  kind: "image" | "document",
  accessToken: string,
  apiVersion: string
): Promise<void> {
  const endpointBase =
    kind === "document"
      ? "https://api.linkedin.com/rest/documents"
      : "https://api.linkedin.com/rest/images";
  const url = `${endpointBase}/${encodeURIComponent(assetUrn)}`;

  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const checkRes = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "LinkedIn-Version": apiVersion,
          "X-Restli-Protocol-Version": "2.0.0",
        },
      });
      if (!checkRes.ok) {
        // Proceed optimistically if status polling isn't permitted by token scopes
        return;
      }
      const data = (await checkRes.json()) as { status?: string };
      if (!data.status || data.status === "AVAILABLE") {
        return;
      }
      if (data.status === "PROCESSING_FAILED") {
        throw new Error(`LinkedIn rejected ${kind} processing.`);
      }
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes("rejected")
      ) {
        throw err;
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 800));
  }
}

async function uploadMediaViaRest(
  connection: LinkedInConnection,
  media: PublishMediaAttachment
): Promise<{ assetUrn: string; apiVersion: string }> {
  const initUrl =
    media.kind === "document"
      ? LINKEDIN_DOCUMENTS_INIT_URL
      : LINKEDIN_IMAGES_INIT_URL;

  const versions = getCandidateApiVersions();
  let lastError = "";

  for (const version of versions) {
    const initRes = await fetch(initUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${connection.accessToken}`,
        "Content-Type": "application/json",
        "LinkedIn-Version": version,
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify({
        initializeUploadRequest: {
          owner: connection.memberUrn,
        },
      }),
    });

    if (!initRes.ok) {
      const errText = await initRes.text().catch(() => "");
      lastError = formatLinkedInApiError(initRes.status, errText);
      if (isVersionError(initRes.status, errText)) {
        continue;
      }
      throw new Error(lastError);
    }

    g.__draftledgerWorkingLiVersion = version;

    const initJson = (await initRes.json()) as {
      value: {
        uploadUrl: string;
        image?: string;
        document?: string;
      };
    };

    const assetUrn =
      media.kind === "document" ? initJson.value.document : initJson.value.image;
    if (!initJson.value?.uploadUrl || !assetUrn) {
      throw new Error(
        `LinkedIn did not return a valid ${media.kind} upload URL.`
      );
    }

    await putBinaryToSignedUrl(
      initJson.value.uploadUrl,
      media,
      connection.accessToken!
    );
    await waitForRestMediaReady(
      assetUrn,
      media.kind,
      connection.accessToken!,
      version
    );

    return { assetUrn, apiVersion: version };
  }

  throw new Error(
    lastError || `LinkedIn ${media.kind} upload failed across active API versions.`
  );
}

async function uploadImageViaLegacyUgc(
  connection: LinkedInConnection,
  media: PublishMediaAttachment
): Promise<string> {
  const registerRes = await fetch(LINKEDIN_ASSETS_REGISTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${connection.accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ["urn:li:digitalmediaRecipe:feedshare-image"],
        owner: connection.memberUrn,
        serviceRelationships: [
          {
            relationshipType: "OWNER",
            identifier: "urn:li:userGeneratedContent",
          },
        ],
      },
    }),
  });

  if (!registerRes.ok) {
    const errText = await registerRes.text().catch(() => "");
    throw new Error(formatLinkedInApiError(registerRes.status, errText));
  }

  const regJson = (await registerRes.json()) as {
    value?: {
      asset?: string;
      uploadMechanism?: {
        "com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"?: {
          uploadUrl?: string;
        };
      };
    };
  };

  const uploadUrl =
    regJson.value?.uploadMechanism?.[
      "com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"
    ]?.uploadUrl;
  const asset = regJson.value?.asset;
  if (!uploadUrl || !asset) {
    throw new Error("LinkedIn legacy image upload did not return an upload URL.");
  }

  await putBinaryToSignedUrl(uploadUrl, media, connection.accessToken!);
  return asset;
}

async function publishViaLegacyUgc(
  connection: LinkedInConnection,
  commentary: string,
  media?: PublishMediaAttachment
): Promise<{
  postUrn: string;
  mode: "linkedin-api";
  attachment: "none" | "image" | "document";
}> {
  let shareMediaCategory: "NONE" | "IMAGE" = "NONE";
  let ugcMedia: Array<Record<string, unknown>> | undefined;
  let attachment: "none" | "image" | "document" = "none";

  if (media?.kind === "image") {
    const assetUrn = await uploadImageViaLegacyUgc(connection, media);
    shareMediaCategory = "IMAGE";
    attachment = "image";
    ugcMedia = [
      {
        status: "READY",
        media: assetUrn,
        title: { text: media.title.slice(0, 200) },
      },
    ];
  }

  const res = await fetch(LINKEDIN_UGC_POSTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${connection.accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      author: connection.memberUrn,
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: { text: commentary },
          shareMediaCategory,
          ...(ugcMedia ? { media: ugcMedia } : {}),
        },
      },
      visibility: {
        "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(formatLinkedInApiError(res.status, errText));
  }

  const json = (await res.json().catch(() => ({}))) as { id?: string };
  const postUrn =
    res.headers.get("x-restli-id") || json.id || `urn:li:share:${Date.now()}`;
  return { postUrn, mode: "linkedin-api", attachment };
}

export const MAX_POST_LENGTH = 3000;

export function assertPostLength(postText: string): void {
  const length = postText.trim().length;
  if (length > MAX_POST_LENGTH) {
    throw new Error(
      `This post is ${length.toLocaleString("en-US")} characters. LinkedIn allows ${MAX_POST_LENGTH.toLocaleString("en-US")}, so shorten it first.`
    );
  }
}

/**
 * /rest/posts reads commentary as LinkedIn's "little" text format, which reserves these
 * characters. A plain #hashtag stays unescaped so it still links.
 */
export function escapeCommentary(postText: string): string {
  return postText
    .replace(/[\\|{}@[\]()<>*_~]/g, "\\$&")
    .replace(/#(?![\p{L}\p{N}])/gu, "\\#");
}

export async function publishToLinkedIn(
  connection: LinkedInConnection,
  rawCommentary: string,
  media?: PublishMediaAttachment
): Promise<{
  postUrn: string;
  mode: "linkedin-api" | "sandbox";
  attachment: "none" | "image" | "document";
}> {
  if (!connection.connected || !connection.memberUrn) {
    throw new Error("Connect LinkedIn first before publishing.");
  }

  const commentary = (rawCommentary || "").trim();
  if (!commentary) {
    throw new Error("Post text cannot be empty.");
  }
  assertPostLength(commentary);

  if (connection.mode === "sandbox") {
    const suffix = Math.random().toString(16).slice(2, 10);
    return {
      postUrn: `urn:li:share:sandbox_${suffix}`,
      mode: "sandbox",
      attachment: media ? media.kind : "none",
    };
  }

  if (!connection.accessToken) {
    throw new Error("LinkedIn access token is missing. Please reconnect.");
  }

  if (
    connection.expiresAt &&
    new Date(connection.expiresAt).getTime() <= Date.now()
  ) {
    throw new Error(
      "Your LinkedIn OAuth access token has expired. Please reconnect LinkedIn."
    );
  }

  let contentPayload: Record<string, unknown> | undefined;
  let attachment: "none" | "image" | "document" = "none";
  let preferredVersion: string | undefined;

  if (media) {
    try {
      const uploaded = await uploadMediaViaRest(connection, media);
      contentPayload = {
        media: {
          title: media.title.slice(0, 200),
          id: uploaded.assetUrn,
        },
      };
      attachment = media.kind;
      preferredVersion = uploaded.apiVersion;
    } catch (uploadErr) {
      if (media.kind === "image") {
        // Fallback completely to legacy UGC image publishing if REST media init is blocked
        return publishViaLegacyUgc(connection, commentary, media);
      }
      throw uploadErr;
    }
  }

  const postBody: Record<string, unknown> = {
    author: connection.memberUrn,
    commentary: escapeCommentary(commentary),
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };
  if (contentPayload) {
    postBody.content = contentPayload;
  }

  const candidateVersions = preferredVersion
    ? [
        preferredVersion,
        ...getCandidateApiVersions().filter((v) => v !== preferredVersion),
      ]
    : getCandidateApiVersions();

  let lastStatus = 0;
  let lastRawError = "";

  for (const version of candidateVersions) {
    const res = await fetch(LINKEDIN_POSTS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${connection.accessToken}`,
        "Content-Type": "application/json",
        "LinkedIn-Version": version,
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify(postBody),
    });

    if (res.ok) {
      g.__draftledgerWorkingLiVersion = version;
      const postUrn =
        res.headers.get("x-restli-id") || `urn:li:share:${Date.now()}`;
      return { postUrn, mode: "linkedin-api", attachment };
    }

    lastStatus = res.status;
    lastRawError = await res.text().catch(() => "");
    if (isVersionError(res.status, lastRawError)) {
      continue;
    }
    break;
  }

  // If /rest/posts failed with version, access, or endpoint deprecation errors on non-document posts,
  // try LinkedIn's versionless /v2/ugcPosts API automatically.
  if (
    media?.kind !== "document" &&
    (isVersionError(lastStatus, lastRawError) ||
      lastStatus === 404 ||
      lastStatus === 403)
  ) {
    try {
      return await publishViaLegacyUgc(connection, commentary, media);
    } catch {
      // Surface the clearer primary error if fallback also fails
    }
  }

  throw new Error(formatLinkedInApiError(lastStatus, lastRawError));
}
