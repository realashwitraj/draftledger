export const SITE_CONFIG = {
  name: "DraftLedger",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  githubUrl:
    process.env.NEXT_PUBLIC_GITHUB_URL ||
    "https://github.com/realashwitraj/draftledger",
  owner: "Ashwit Raj",
  license: "MIT",
  shareImage: { url: "/share.jpg", width: 1200, height: 630, alt: "DraftLedger: from idea to LinkedIn, in one place" },
  updated: "12 December 2026",
} as const;
