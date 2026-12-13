---
name: DraftLedger
description: Obsidian Sequence design system for DraftLedger across marketing and studio surfaces.
colors:
  obsidian-ground: "#0a0b0e"
  obsidian-surface: "#12151e"
  obsidian-raised: "#171b26"
  bone-ink: "#f3f4f6"
  silver-muted: "#9ca3af"
  hairline-dark: "#222836"
  hairline-rule-dark: "#313a4d"
  signal-amber: "#f97316"
  signal-amber-ink: "#0a0b0e"
  citation-emerald: "#22c55e"
  cyan-link: "#38bdf8"
  danger-red: "#ef4444"
  paper-ground-light: "#f4f4f1"
  paper-surface-light: "#ffffff"
  carbon-ink-light: "#111214"
  vermilion-light: "#c8370f"
typography:
  display:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.625rem"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  control: "8px"
  frame: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  section: "56px"
components:
  button-primary:
    backgroundColor: "{colors.signal-amber}"
    textColor: "{colors.signal-amber-ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary:
    backgroundColor: "{colors.obsidian-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  surface-frame:
    backgroundColor: "{colors.obsidian-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.frame}"
    padding: "24px"
---

# Design System: DraftLedger

## Overview

**Creative North Star: "The Optical Sequence Desk"**

DraftLedger translates the precision of an analog darkroom sequence strip into a modern dark-first B2B editorial workbench. The interface defaults to deep obsidian surfaces framed by hairline rules so uploaded transcripts, verified claim badges, and multi-slide PDF/PNG previews carry the visual focus without decorative SaaS chrome.

**Key Characteristics:**
- Dark obsidian default (`#0a0b0e` ground, `#12151e` surfaces) paired with an explicit daylight zinc-paper toggle (`#f4f4f1` ground, `#ffffff` surfaces).
- Signal Amber (`#f97316`) reserved strictly for primary actions, active sequence focus, and POV markers with near-black ink (`#0a0b0e`) for >7:1 contrast.
- Citation Emerald (`#22c55e`) reserved strictly for grounded source matches, human-voice pass badges, and approved scheduling states.
- Motion grounded in custom ease-out curves (`cubic-bezier(0.23, 1, 0.32, 1)`), 140ms `scale(0.97)` button press feedback, and pauseable scroll/canvas graphics.

## Colors

High-contrast dark neutrals hold 90%+ of every surface, reserving amber and emerald exclusively for state and action.

### Primary & Functional Palette
- **Obsidian Ground** (`#0a0b0e`): Full-viewport canvas ground on landing and Studio routes.
- **Obsidian Surface** (`#12151e`): Primary card, editor panel, and modal surface layer.
- **Bone Ink** (`#f3f4f6`): Primary readable typography on dark surfaces.
- **Silver Muted** (`#9ca3af`): Secondary prose, timestamps, and form helper copy.
- **Signal Amber** (`#f97316`): Primary CTA fill, active step focus, and active border indicator.
- **Citation Emerald** (`#22c55e`): Source-verified badges, approved schedule state, and output rails.
- **Cyan Link** (`#38bdf8`): Interactive external reference URLs.
- **Paper Ground Light** (`#f4f4f1`) / **Vermilion Light** (`#c8370f`): Explicit daylight toggle palette.

### Named Rules
**The Semantic Signal Rule.** Never spend Signal Amber on passive background decoration; keep it tied to primary CTAs, active stage focus, or POV tags, and keep Citation Emerald strictly for verified grounding or approval states.

## Typography

**Display / Body / Mono Fonts:** `Schibsted Grotesk` (display headings), `Figtree` (body & form UI), and `JetBrains Mono` (citations, timestamps, secret previews).

### Hierarchy
- **Display** (`Schibsted Grotesk`, weight `700`, `36px–58px`, line-height `1.04`, tracking `-0.03em`): Landing hero headlines.
- **Heading** (`Schibsted Grotesk`, weight `700`, `20px–36px`, line-height `1.15`, tracking `-0.025em`): Section and panel titles; never preceded by tracked uppercase eyebrows.
- **Body** (`Figtree`, weight `400/500`, `14px–18px`, line-height `1.6`): Prose, drafts, and form controls.
- **Label** (`Figtree`, weight `500`, `13px`, sentence case): Visible `<label>` elements above every input via `.field-label`.
- **Mono** (`JetBrains Mono`, weight `400/500`, `11px–12px`, `tabular-nums`): Citation indexes, frame timings, and masked key previews.

## Layout

Single container rhythm (`max-w-6xl xl:max-w-[88rem]`) aligning header links, hero splits, sequence stages, and footer edges on every viewport (`390px`, `768px`, `1440px`). Interactive scroll sections stay within natural band height rather than empty tall sticky voids.

## Elevation & Depth

Flat tonal layering and crisp `1px solid var(--line)` borders separate regions instead of heavy ambient shadows, except on active sequence frames where a tight warm halo highlights current progress.

## Shapes

Sharp-soft modular corners: `8px` (`--rounded-control`) on buttons, inputs, and inline tags; `12px` (`--rounded-frame`) on primary surface frames, sequence cards, and modals; full pills (`9999px`) reserved strictly for compact status badges.

## Components

- **Primary Button (`button-primary`)**: Filled Signal Amber (`#f97316`) with dark ink (`#0a0b0e`), `min-h-10`–`min-h-12`, crisp `scale(0.97)` `:active` feedback (`.btn-press`), never wrapping multi-line on desktop/mobile headers.
- **Secondary Button (`button-secondary`)**: Hairline bordered obsidian control (`1px solid #222836`), darkening/lifting border on pointer hover.
- **Surface Frame (`surface-frame`)**: `1px` border elevation on `#12151e` surface with `12px` radius; never nested inside another bordered shadow card.
- **Connections Modal (`modal-enter`)**: Dark backdrop (`bg-black/65`), centered `scale(0.96) -> 1` `@starting-style` entrance (`220ms cubic-bezier(0.23, 1, 0.32, 1)`), housing dedicated provider cards for Gemini, OpenAI, Anthropic Claude, OpenRouter, and LinkedIn.

## Do's and Don'ts

### Do:
- **Do** keep hero `<h1>` and primary CTA (`Open Studio →`) rendered at full `opacity: 1` from initial paint so first-viewport text is never masked.
- **Do** include a discrete Pause/Play toggle beside ambient canvas motion and dashed signal diagrams, respecting `prefers-reduced-motion`.
- **Do** pair explicit `<label>` elements cleanly above every field without placeholder reliance or artificial character caps on Voice Profile textareas.

### Don't:
- **Don't** place tracked uppercase eyebrow kickers above section or modal headings, or decorative numbered (`01/02/03`) badges on non-sequential cards.
- **Don't** use `transition: all`, gradient text, violet/lavender fills, or one-sided accent bars on rounded containers.
- **Don't** overwrite user input fields with default templates while typing or polling.
