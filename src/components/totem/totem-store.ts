"use client";

import { useSyncExternalStore } from "react";

// One state for every totem on the page: the docked corner one and the one placed in a scene.
type TotemState = {
  open: boolean;
  tip: number;
  dnd: boolean;
  homes: number; // in-scene totems currently on screen; the corner one hides while any are
  intro: boolean; // the open bubble is Tally's hello rather than a tip
  aboard: boolean; // Tally is on the plane in the homepage flight
};

const DND_KEY = "draftledger-totem-dnd";
export const CHEER = "tally-cheer";
const initial: TotemState = { open: false, tip: -1, dnd: false, homes: 0, intro: false, aboard: false };
let state = initial;
const listeners = new Set<() => void>();

function set(next: Partial<TotemState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export const totem = {
  get: () => state,
  set,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  loadDnd() {
    try {
      set({ dnd: localStorage.getItem(DND_KEY) === "1" });
    } catch {}
  },
  setDnd(dnd: boolean) {
    try {
      localStorage.setItem(DND_KEY, dnd ? "1" : "0");
    } catch {}
    set({ dnd });
  },
  /** Something good just happened in a scene: whichever Tally is on screen jumps for joy. */
  cheer: () => window.dispatchEvent(new Event(CHEER)),
  nextTip(count: number) {
    set({ tip: (state.tip + 1) % Math.max(1, count), open: true, intro: false });
  },
};

export function useTotem() {
  return useSyncExternalStore(totem.subscribe, totem.get, () => initial);
}

const GENERAL = [
  "Write, review and publish all happen in the Studio, so you never have to switch tools.",
  "Every sentence in a draft shows where it came from, or is marked as your opinion.",
  "No API key yet? The built-in writer still drafts from your sources, offline.",
  "DraftLedger is MIT licensed, so you can run your own copy from the GitHub repository.",
  "The sun and moon button at the top right switches between light and dark.",
];

const STUDIO = [
  "Paste a link under Sources and I'll pull its text in as something to cite.",
  "Click any sentence in the grounding panel to see the passage it came from.",
  "A sentence marked 'Unverified claim' has no file behind it. Add a source or rewrite it as your view.",
  "Tick the end-of-post box to add a short list of your sources under the post.",
  "Nothing goes to LinkedIn until you approve it. Approve first, then pick a time.",
  "Connect Gemini, OpenAI, Claude or OpenRouter under Connect an AI. Keys stay on this server.",
];

const LEGAL = [
  "When you run your own copy, your files and LinkedIn tokens stay on your machine.",
  "DraftLedger only posts through LinkedIn's official API, and only after you approve.",
];

export function tipsFor(path: string): string[] {
  if (path.startsWith("/app")) return STUDIO;
  if (path.startsWith("/privacy") || path.startsWith("/terms")) return [...LEGAL, ...GENERAL.slice(3)];
  if (path.startsWith("/for/")) {
    return [
      "Open the Studio from this guide and it starts with a sample take for this kind of writer.",
      ...GENERAL,
    ];
  }
  return GENERAL;
}

// The totem's shape never changes; its colour follows the page (and the active file in the hero).
export const TOTEM_TINTS = ["#f59e0b", "#fb7185", "#38bdf8", "#a3e635", "#2dd4bf", "#4ade80"];

export function tintFor(path: string): string {
  if (path.startsWith("/for/founders")) return TOTEM_TINTS[4];
  if (path.startsWith("/for/b2b-teams")) return TOTEM_TINTS[5];
  if (path.startsWith("/for/agencies")) return TOTEM_TINTS[3];
  if (path.startsWith("/for/professionals")) return TOTEM_TINTS[1];
  if (path.startsWith("/privacy") || path.startsWith("/terms")) return TOTEM_TINTS[2];
  return TOTEM_TINTS[0];
}
