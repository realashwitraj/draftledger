// Patterns that make LinkedIn posts read as AI-written. One list feeds both the generation
// prompt (what to avoid) and the editor checks (what to fix), so they never drift apart.
// No imports, so `node --test` can load it directly.

export interface AiTell {
  id: string;
  label: string;
  fix: string;
  pattern: RegExp;
  /** Matches needed before it counts (default 1), for habits that are fine once. */
  minCount?: number;
}

const words = (list: string[]) =>
  new RegExp(`\\b(?:${list.join("|")})\\b`, "gi");

export const AI_TELLS: AiTell[] = [
  {
    id: "buzzwords",
    label: "AI buzzwords (delve, unlock, elevate, game-changer, seamless, landscape…)",
    fix: "Use the plain word you would say out loud: dig into, open up, improve, big change, smooth, market.",
    pattern: words([
      "delve[sd]?", "delving", "unlock(?:s|ed|ing)?", "unleash(?:es|ed|ing)?",
      "elevate[sd]?", "elevating", "game[- ]changer", "game[- ]changing",
      "seamless(?:ly)?", "robust", "landscape", "tapestry", "testament",
      "realm", "paradigm", "synerg(?:y|ies)", "cutting[- ]edge",
      "ever[- ]evolving", "pivotal", "transformative", "empower(?:s|ed|ing)?",
      "harness(?:es|ed|ing)?", "supercharge[sd]?", "revolutioni[sz]e[sd]?",
      "embark(?:s|ed|ing)?", "meticulous(?:ly)?", "holistic",
    ]),
  },
  {
    id: "stock-openers",
    label: "Stock AI openers (In today's fast-paced world, Imagine a world, Let's dive in…)",
    fix: "Open with the specific thing that happened, the number, or your actual opinion.",
    pattern:
      /\b(?:in today'?s (?:fast[- ]paced|digital|ever[- ]changing|competitive)[^.\n]*|imagine a world|let'?s dive in|let'?s break it down|buckle up|i'?m (?:thrilled|excited|humbled) to (?:announce|share))/gi,
  },
  {
    id: "reveal-phrases",
    label: "Fake-reveal phrases (Here's the thing, Here's the kicker, Plot twist, Spoiler)",
    fix: "Delete the set-up phrase and just state the point.",
    pattern:
      /\b(?:here'?s the (?:thing|kicker|truth|catch|secret|deal)|plot twist|spoiler(?: alert)?:|the secret sauce|let that sink in|read that again)\b/gi,
  },
  {
    id: "not-x-but-y",
    label: "\"It's not X, it's Y\" contrast formula",
    fix: "Say what it is directly. Keep at most one contrast per post, and only if it is your real argument.",
    pattern: /\b(?:it'?s|this is|that'?s) not (?:just |only |about )?[^.?!\n]{1,60}[,;—–-]+\s*(?:it'?s|but)\b/gi,
  },
  {
    id: "filler-transitions",
    label: "Essay transitions (Moreover, Furthermore, Additionally, In conclusion, It's important to note)",
    fix: "Drop the transition. Posts read like talk, not essays.",
    pattern:
      /\b(?:moreover|furthermore|additionally|in conclusion|in summary|ultimately|it'?s (?:important|worth) (?:to note|noting)|at the end of the day)\b/gi,
  },
  {
    id: "engagement-bait",
    label: "Engagement-bait ending (Thoughts? Agree? What do you think?)",
    fix: "End on your sharpest specific point, or ask a question only you would ask.",
    pattern:
      /(?:^|\n)\s*(?:thoughts\?|agree\?|what do you think\??|what are your thoughts\??|let me know in the comments[^\n]*|drop a comment[^\n]*|share your thoughts[^\n]*|curious how this[^\n]*\?)\s*$/gim,
  },
  {
    id: "em-dashes",
    label: "Too many em dashes (—)",
    fix: "Use a full stop or a comma instead. More than two dashes in a post is a strong AI tell.",
    pattern: /—/g,
    minCount: 3,
  },
  {
    id: "broetry",
    label: "One-line broetry (many lines of four words or fewer)",
    fix: "Join the short lines into normal sentences and paragraphs.",
    pattern: /^[^\S\n]*(?:\S+[^\S\n]+){0,3}\S+[^\S\n]*$/gm,
    minCount: 5,
  },
  {
    id: "emojis",
    label: "Emoji bullets or decoration (🚀 🔥 💡 ✅ 👉)",
    fix: "Remove them. Use plain sentences or a simple numbered list.",
    pattern: /[🚀🔥💡✅👉✨🎯📈💪🙌⚡️👇]/gu,
  },
  {
    id: "hashtags",
    label: "Hashtag pile",
    fix: "Use two hashtags at most, or none.",
    pattern: /(?:^|\s)#[A-Za-z]\w+/g,
    minCount: 3,
  },
  {
    id: "exclamations",
    label: "Too many exclamation marks",
    fix: "Keep at most one. Let the content carry the energy.",
    pattern: /!/g,
    minCount: 2,
  },
];

export interface AiTellHit {
  id: string;
  label: string;
  fix: string;
  examples: string[];
}

/** Returns the patterns found in the text, with a few example matches each. */
export function findAiTells(postText: string): AiTellHit[] {
  // Skip the auto-added "Sources:" footer: its "[1] Title — url" lines are not the author's prose.
  const text = postText.split(/\n{1,2}Sources:\n/)[0];
  const hits: AiTellHit[] = [];
  for (const tell of AI_TELLS) {
    const matches = (text.match(tell.pattern) || [])
      .map((m) => m.trim())
      .filter(Boolean);
    if (matches.length >= (tell.minCount ?? 1)) {
      hits.push({
        id: tell.id,
        label: tell.label,
        fix: tell.fix,
        examples: Array.from(new Set(matches)).slice(0, 3),
      });
    }
  }
  return hits;
}

/** The writing rules sent to every model, built from the same list the editor checks. */
export function aiTellPromptRules(): string {
  return AI_TELLS.map((t) => `- ${t.label}. ${t.fix}`).join("\n");
}
