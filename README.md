# DraftLedger

> Write, review and publish LinkedIn posts from one place. Open source, by **Ashwit Raj** (MIT License).

Start with a topic, an opinion, a link, a file or a voice note. DraftLedger writes the post, a **PDF carousel** and a **PNG/SVG infographic**, shows where every sentence came from, and schedules or publishes it through LinkedIn's official API once you approve it.

---

## Features

- **Landing Pages & Persona Guides:** A scroll-driven 3D paper-plane flight on `/` (with a still version for reduced motion or no WebGL), plus persona routes (`/for/founders`, `/for/b2b-teams`, `/for/agencies`, `/for/professionals`), dark/light mode persistence, JSON-LD structured data, and optional release-updates subscription.
- **Real File & Source Ingestion (`/api/sources`, `/api/sources/upload`):**
  - Drag-and-drop **PDF**, **DOCX**, **CSV/TSV**, **JSON**, **HTML**, **TXT/MD**, **Images (PNG/JPG/WEBP)**, and **Audio (MP3/WAV/M4A)** files (max 15 MB). PDF/DOCX/CSV parse natively; screenshots, scanned PDFs, and audio notes extract via **Gemini Multimodal**.
  - Fetch and extract readable article text and key facts from public URLs (with private-network SSRF protection).
- **In-App Connections & API Keys (`/api/settings`):**
  - Connect your **Google Gemini API key** (`gemini-2.5-flash` / `gemini-2.5-pro`) directly inside the Studio UI with a live **Test Gemini Key** verifier, or use OpenAI, Anthropic, or the built-in deterministic **Grounded Synthesizer** (zero API keys required).
  - Connect LinkedIn via **Official LinkedIn OAuth 2.0 App** credentials, a **Direct LinkedIn OAuth Access Token**, or the **Local Sandbox**—with real REST publishing for text posts, PDF Carousel documents (`/rest/documents`), and PNG Infographics (`/rest/images`).
- **Grounded Multi-Format Studio (`/app`):**
  - **LinkedIn Post Copy:** Synthesizes your two-sentence point of view and attached sources with either your configured LLM (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY`) or the built-in deterministic **Grounded Synthesizer** (works out of the box with zero API keys).
  - **Source Grounding Inspector:** Maps every sentence to `[1]` source excerpts or `[POV]` your point of view, and re-evaluates claims live as you edit.
  - **Carousel Studio (PDF):** Interactive slide editor with `Editorial Paper`, `Charcoal Ink`, and `Vermilion Cover` themes and one-click `1:1` LinkedIn Document PDF export (`jspdf`).
  - **Infographic Studio (PNG/SVG):** Live `1080×1350` visual breakdown editor with high-DPI PNG and vector SVG download.
  - **LinkedIn Feed Preview:** Accurate `"see more"` fold preview and `3,000`-character counter.
- **Official LinkedIn Sign-In, Approval Gate & Weekly Queue:**
  - Supports LinkedIn Official OAuth 2.0 (`openid profile email w_member_social`) and `POST https://api.linkedin.com/rest/posts`, plus a built-in **Official Sign-in Sandbox** for instant local testing.
  - Explicit human approval gate: editing approved copy automatically returns the draft to `"Waiting for your approval"`.
  - Weekly schedule queue with quick weekday slots. Posts go out at the time you picked, with the Studio open or closed.

---

## Quick Start

```bash
git clone https://github.com/realashwitraj/draftledger.git
cd draftledger
npm install
npm run dev
```

Open `http://localhost:3000` (landing page), `http://localhost:3000/for/founders`, or `http://localhost:3000/app` (Studio).

---

## Optional Environment Configuration

Copy `.env.example` to `.env.local` if you want to connect your own LLM provider, custom GitHub URL, or live LinkedIn OAuth app:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL (defaults to `http://localhost:3000`) |
| `NEXT_PUBLIC_GITHUB_URL` | Repository link shown in header/footer |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` | Optional LLM provider (falls back to built-in grounded synthesizer if unset) |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | Optional LinkedIn Developer App OAuth credentials (falls back to local Sandbox if unset) |
| `LINKEDIN_REDIRECT_URI` | OAuth callback URL (`http://localhost:3000/api/linkedin/callback`) |
| `CRON_SECRET` | Optional bearer token protecting `/api/cron/publish` |

---

## Deploy to GitHub and Vercel

1. **GitHub:** create an empty repository, then from this folder:
   ```bash
   git init   # skip if this is already a git repo
   git add -A && git commit -m "DraftLedger"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
   `.data/`, `.env` and `.env.local` are gitignored, so your local keys and drafts are not uploaded.
2. **Vercel:** *Add New → Project*, import the repository. The defaults (Next.js, `npm run build`) are correct.
3. **Storage:** in the project, open *Storage → Marketplace → Upstash Redis* (free plan) and connect it to the project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Redeploy. Without it, the Studio shows "No storage configured".
4. **Environment variables** (*Settings → Environment Variables*):
   - `NEXT_PUBLIC_SITE_URL` = your Vercel URL, e.g. `https://draftledger.vercel.app`
   - `CRON_SECRET` = any long random string (Vercel Cron sends it automatically)
   - Leave the AI keys empty unless you want every visitor to use your key.

**How it works when hosted.** Every visitor gets a private workspace, tied to a random cookie in their browser. Their API keys, LinkedIn connection, sources and drafts are visible only to that browser. Clearing cookies or switching browsers starts a fresh workspace. Visitors add their own Gemini / OpenRouter / OpenAI / Anthropic keys in **Connections**. Without a key, the built-in writer still works.

**LinkedIn.** Each visitor can connect their own LinkedIn account in two ways:
- with their own LinkedIn app (Client ID and Secret in Connections, redirect URL `https://<your-domain>/api/linkedin/callback`);
- with a direct access token.

If you set `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` on Vercel, visitors can sign in through your app instead. Add the same redirect URL to it. Without LinkedIn, posts can still be written, edited and downloaded. DraftLedger just tells the visitor it cannot publish them.

**Scheduled posts.** When you schedule a post, DraftLedger asks [Vercel Queues](https://vercel.com/docs/queues) to wake it at that moment, so the post goes out on time with the Studio closed. This works on the free Hobby plan and needs no setup. If LinkedIn refuses a post, DraftLedger tries again every 15 minutes, five tries in all, and shows the reason in the queue. Vercel Cron also calls `/api/cron/publish` once a day (08:00 UTC, set in `vercel.json`). That run sends anything that was missed, and sets the wake-up for posts more than six days ahead.

**Scheduled posts without Vercel.** With the local JSON file, DraftLedger checks for due posts every 10 seconds while it is running. With Redis, have your own scheduler call `/api/cron/publish` every minute with the header `Authorization: Bearer <CRON_SECRET>`. Otherwise posts only go out while the Studio is open.

**Limits on Vercel.** Files up to 15 MB are sent in small parts, so Vercel's 4.5 MB request limit does not get in the way.

**Release-notes sign-ups.** Addresses from the form at the bottom of each page are saved in one shared list. Open the key `dl:waitlist` in Upstash's data browser to see them. DraftLedger does not send the emails itself.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling and motion:** Tailwind CSS v4, `three`, `lenis`, Newsreader and Figtree
- **PDF & Extraction:** `jspdf`, `cheerio`, `lucide-react`
- **Persistence:** Local JSON file (`.data/draftledger.json`); per-visitor Upstash Redis workspaces when hosted

---

## License

Released under the [MIT License](./LICENSE) by **Ashwit Raj**.
