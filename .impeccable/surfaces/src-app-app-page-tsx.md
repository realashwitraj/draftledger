---
version: 1
slug: "src-app-app-page-tsx"
primary_target: "src/app/app/page.tsx"
related_targets: ["src/components/studio/StudioClient.tsx","src/components/studio/ConnectionsModal.tsx"]
---

# Surface Brief — DraftLedger Studio Workspace (/app)

- **Scope:** `src/app/app/page.tsx`, `src/components/studio/*`, `src/app/globals.css`, `src/app/layout.tsx`
- **Mode:** Operate
- **Audience:** Active authors composing grounded posts, inspecting claim citations, tuning voice rules, managing Generative AI keys (Gemini, OpenAI, Claude, OpenRouter), and publishing/scheduling via LinkedIn.
- **Job:** Ingest files/URLs/notes, synthesize drafts with chosen AI providers, audit every sentence in the Grounding Inspector, edit cleanly without losing keystrokes, export PDFs/PNGs, and approve LinkedIn slots.

## Direction contract

- **THESIS:** Unifies the Obsidian Sequence instrument aesthetic into an ergonomic, high-clarity workbench (`Operate` mode) where workflow stages share the exact obsidian/silver/amber/emerald token system (plus optional daylight toggle) and responsive tactile feedback.
- **OWN-WORLD:** Deep obsidian dark mode default (`#0a0b0e` canvas, `#121620` elevated surface, `#f3f4f6` foreground, `#f97316` primary CTA/active stage accent, `#22c55e` verified cite state, `#ef4444` alert/unverified), preserving full contrast in daylight paper mode (`#f4f5f7`) via ThemeToggle. One border or elevation rule per panel (never nested bordered boxes), crisp `150–200ms` `--ease-out` transitions, `scale(0.97)` button press feedback, zero decorative `(UNLIMITED)` noise.
- **STORY:** Author enters `/app`, checks active LinkedIn & Generative AI status at a glance, connects Gemini/OpenAI/Claude/OpenRouter in the unified modal, attaches sources, writes topic + POV safely without input clobbering, inspects grounded citations, approves voice lint, and schedules to LinkedIn.
- **FIRST VIEWPORT:** Compact `StudioHeader` utility bar with active engine pill, `Connect Generative AI` trigger, LinkedIn status panel, and top workflow stepper (`Sources & Topic` → `Edit & Export` → `Audit & Voice` → `Schedule`), keeping controls crisp and keyboard-accessible without decorative hero fluff.
- **FORM:** Code-led Operate surface inheriting `cinema-cinematography-editing-hand-processed-film-bloom` visual system (`seed:b54abbf2f4995f7b`).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
