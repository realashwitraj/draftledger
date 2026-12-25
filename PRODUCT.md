# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are founders, B2B consultants, and B2B operators publishing on LinkedIn from real work artifacts (discovery call transcripts, PDFs, DOCX memos, screenshots, audio notes, and reference web URLs). Secondary personas documented across `/for/*` routes include B2B marketing teams, agencies, and independent professionals/creators.

## Product Purpose

DraftLedger is one place to write, review, schedule and publish LinkedIn posts. It turns a topic and point of view (POV), plus any sources the author adds, into three synchronized LinkedIn formats—long-form text post, downloadable MECE PDF carousel deck, and exportable MECE PNG infographic—with sentence-level claim verification and an explicit human approval gate before scheduling or publishing to LinkedIn.

## Positioning

From idea to LinkedIn, in one place: generation, line-by-line review, scheduling and publishing, instead of a chat window, a document, a design tool and a scheduler. Files are optional; a topic and an opinion are enough. DraftLedger anchors every factual claim to user-supplied sources or user POV tags in an inspectable grounding ledger, enforces a deterministic human-voice lint pass before publishing, and remains 100% open source (MIT, self-hostable or bring-your-own-key).

## Operating Context

Used at a desk during focused writing blocks and weekly content planning sessions. Authors switch between intake/source extraction, editing posts/slides/infographics, inspecting claim verification, configuring their Voice Profile, managing Generative AI provider keys, and approving scheduled LinkedIn slots.

## Capabilities and Constraints

- Routes: `/` (overview landing), `/for/[slug]` (`founders`, `b2b-teams`, `agencies`, `professionals`), `/app` (Studio workspace), `/privacy`, `/terms`.
- Multi-provider Generative AI parity under one `"Connect an AI"` dialog: Google Gemini, OpenAI, Anthropic Claude, OpenRouter, plus offline Built-in Grounded Synthesizer fallback.
- Real multimodal & document source extraction (PDF, DOCX, TXT/MD/CSV/JSON, PNG/JPG/WEBP, MP3/WAV/M4A, web URL scraping, notes/transcripts).
- Official LinkedIn publishing & scheduling (OAuth 2.0, direct access token, or sandbox mode) with `/api/cron/publish` sweep.
- Persistence: Upstash Redis (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) in production, `.data/draftledger.json` locally.
- Established user rules from prior corrections:
  - Never truncate or apply low character caps to Voice Profile fields, and never add decorative `(UNLIMITED)` noise tags.
  - Never overwrite or reset user-typed input with default placeholders during editing or background polling.
  - Keep dedicated API key, model selector, live model refresh, and verification controls for Gemini, OpenAI, Anthropic Claude, and OpenRouter equally accessible.
  - Every generated draft exposes used sources and lets the author opt in/out of appending formatted sources at the end of the post.

## Brand Commitments

- Name: **DraftLedger** (Open source · MIT License · Built by Ashwit Raj).
- Repository: `https://github.com/realashwitraj/draftledger`.
- Visual direction: "The Flight" (see `DESIGN.md`), chosen by the user from three previews. Tally, the mascot in a builder's hat, appears on every page; only the body colour changes.

## Evidence on Hand

- Live working Studio application and API routes verified locally (`http://localhost:3101/app`) and hosted (`https://draftledger-eight.vercel.app`).
- Voice lint unit test suite (`src/lib/voice-lint.test.ts`).
- Do not fabricate customer logos, revenue figures, fake testimonials, or unverified metrics.

## Product Principles

1. **Traceable truth first:** Every factual claim distinguishes attached-source citations, author POV, or unverified text requiring review.
2. **Human cadence over AI polish:** Strip algorithmic clichés, excessive em dashes, and vertical broetry; preserve the author's untouched words while typing.
3. **Explicit approval gate:** Nothing hits LinkedIn until the author reviews and approves the text, visual assets, and schedule slot.
4. **Bring any model, own your ledger:** Equal first-class support for Gemini, OpenAI, Claude, OpenRouter, or zero-key offline synthesis.

## Accessibility & Inclusion

Full keyboard navigation across tabs, drawers, and modals; explicit labels and status announcements (`role="alert"`, `role="status"`); WCAG AA contrast across light and dark themes; honors `prefers-reduced-motion`.
