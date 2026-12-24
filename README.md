# CYBER MOD — Your AI Cybersecurity Command Center

**Learn Cybersecurity. Automate Intelligence. Defend the Digital World.**

CYBER MOD is a full-stack AI cybersecurity education and defensive automation platform. It combines a structured 4-level academy, seven specialist AI agents, a tool explorer, a simulated terminal, guided labs, eight defensive automation workflows, progress tracking, and a secure account system in one dark, responsive interface.

## What is included

| Area | Route | What it does |
| --- | --- | --- |
| Landing page | `/` | Product overview, feature tour, agent list, workflow list, and clear responsible-use policy. |
| Login / Register | `/login`, `/register` | Not used. Both pages send visitors straight into the app as a guest. The Google and email/password routes stay in the code for later use. |
| Dashboard | `/dashboard` | Daily goal, next lesson, level progress, stats, recent conversations, recommended labs, and security news. |
| AI Assistant | `/assistant` | Streaming chat with all seven agents, auto-routing, conversation history, regenerate, stop, and safe text-file review. |
| AI Agents | `/agents` | The seven specialists: Cyber Mentor, Recon, Vulnerability Analyst, Code Security, Blue Team, Doubt Solver, and Lab Assistant. |
| Academy | `/academy`, `/academy/[slug]` | 4 levels, 23 lessons. Each lesson has explanations, an example, commands (where relevant), a lab, common mistakes, and a 3-question quiz. Pass with 2/3 to complete. |
| Tool Explorer | `/tools` | 15 security tools with purpose, installation, basic usage, explained commands, official docs, lab exercises, and a safety reminder. |
| Automation Center | `/automation` | 8 defensive workflows. Deterministic local analysis always runs; a live AI provider can add a narrative summary. Reports download as Markdown. |
| Terminal Lab | `/terminal` | A safe, simulated terminal with explained commands, history, eight auto-checked exercises, and mentor notes. No real commands execute. |
| Labs & Projects | `/labs` | 6 authorized labs with saved step checkboxes, plus 4 capstone projects. |
| Profile | `/profile` | Account identity, display-name editing, level progress, average quiz score, completed lessons, and bookmarks. |
| Settings | `/settings` | Daily goal, default agent, password change, AI provider status and setup guide, privacy notes. |

## Tech stack

- **Framework:** Next.js 15 (App Router, Route Handlers, Node runtime), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS 3 with a custom dark emerald/lime design system
- **Database:** PostgreSQL via `pg` in production; embedded PGlite (file-backed under `./.data/pgdata`) for zero-setup local development
- **Auth:** Google OAuth 2.0 / OpenID Connect sign-in, plus email/password accounts with `bcryptjs` (cost 12); session data in a `jose` HS256 JWT inside an HttpOnly, SameSite=Lax cookie
- **Validation:** `zod`
- **AI:** Server-side pluggable providers — OpenAI, OpenRouter, Groq, Google Gemini, Ollama, Anthropic, and any OpenAI-compatible `custom` endpoint — with streaming and an honest built-in **Demo mode** when no provider is configured
- **Markdown:** `react-markdown`, `remark-gfm`, `rehype-highlight`

## Quick start (local)

Requirements: Node.js 20+ (22 recommended) and npm.

```bash
npm install
cp .env.example .env.local
# Optional: set AUTH_SECRET to a random value of 32+ characters.
# Local development falls back to a fixed development secret when AUTH_SECRET is empty.
npm run dev
```

Open <http://localhost:3000>, create an account, and start learning. Local development uses the embedded database automatically; no PostgreSQL server is needed.

Other scripts:

```bash
npm run typecheck   # TypeScript check
npm run build       # Production build
npm start           # Run the production build (requires AUTH_SECRET)
```

## Environment variables

Copy `.env.example` to `.env.local`. Never commit real keys, and never use the `NEXT_PUBLIC_` prefix for secrets.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Production | Managed PostgreSQL connection string. If empty, the app uses embedded PGlite (dev, or production only when `ALLOW_EMBEDDED_DB=true`). |
| `DATABASE_SSL` | No | Set to `disable` for a local PostgreSQL without TLS. |
| `ALLOW_EMBEDDED_DB` | No | Set `true` only for a local production test with embedded storage. |
| `AUTH_SECRET` | Production | Random string of at least 32 characters used to sign session tokens. Generate with `openssl rand -base64 48`. |
| `GOOGLE_CLIENT_ID` | For Google login | OAuth 2.0 Web application client ID from Google Cloud Console. |
| `GOOGLE_CLIENT_SECRET` | For Google login | OAuth 2.0 client secret from Google Cloud Console. Keep it on the server only. |
| `APP_ORIGIN` | Production with Google login | Public origin of the app, for example `https://cyber-mod.example.com`. Used to build the OAuth callback URL. |
| `GOOGLE_REDIRECT_URI` | No | Explicit callback URL. Must match the Authorized redirect URI in Google Cloud Console. Defaults to `APP_ORIGIN + /api/auth/google/callback`. |
| `AI_PROVIDER` | No | `openai` (default), `openrouter`, `groq`, `gemini`, `ollama`, `anthropic`, or `custom`. |
| `AI_API_KEY` | For live AI | Server-side API key. Optional only for Ollama and local `custom` endpoints. If it is not set, `GOOGLE_API_KEY` or `GEMINI_API_KEY` is used with Gemini. |
| `AI_MODEL` | No | Model name. Defaults depend on the provider. |
| `AI_BASE_URL` | For `custom` | Base URL of an OpenAI-compatible endpoint. |
| `AI_TIMEOUT_SECONDS` | No | Provider timeout, 10–180 seconds (default 60). |
| `RATE_LIMIT_CHAT_PER_5MIN` | No | Chat requests per user per 5 minutes (default 30). |
| `RATE_LIMIT_AUTH_PER_15MIN` | No | Login/register attempts per IP per 15 minutes (default 20). |
| `RATE_LIMIT_AUTOMATION_PER_5MIN` | No | Automation runs per user per 5 minutes (default 30). |

The database schema is created automatically on first connection (see `src/lib/schema.ts`).

## AI provider setup and Demo mode

No AI key is required to run the product. With no key configured, the app runs in **Demo mode**:

- The UI labels AI answers as Demo mode in the chat, sidebar, header, and automation results.
- Chat answers come from built-in study notes and a local router; code and log uploads are reviewed by deterministic local rules.
- Automation workflows run fully deterministic analyzers and state that no AI narrative was generated.
- There is no fake streaming from a fictitious model. Responses use the `X-AI-Mode: demo` header and a `mode: 'demo'` message badge.

To enable live AI, set these on the **server** (`.env.local` locally, or your host's environment settings in production) and restart:

```bash
AI_PROVIDER=openai          # openai | openrouter | groq | gemini | ollama | anthropic | custom
AI_API_KEY=your_key_here
AI_MODEL=gpt-4o-mini
# AI_BASE_URL=https://your-openai-compatible-endpoint/v1
```

- **OpenAI:** `AI_PROVIDER=openai`, `AI_API_KEY=sk-...`
- **OpenRouter:** `AI_PROVIDER=openrouter`, `AI_API_KEY=...`, e.g. `AI_MODEL=openai/gpt-4o-mini`
- **Groq:** `AI_PROVIDER=groq`, `AI_API_KEY=gsk_...`, e.g. `AI_MODEL=llama-3.3-70b-versatile`
- **Google Gemini:** `AI_PROVIDER=gemini`, `AI_API_KEY=...`, default model `gemini-3.5-flash-lite`. If `AI_API_KEY` is not set, the app also accepts `GOOGLE_API_KEY` or `GEMINI_API_KEY` and uses Gemini automatically.
- **Anthropic:** `AI_PROVIDER=anthropic`, `AI_API_KEY=sk-ant-...`
- **Ollama (local):** `AI_PROVIDER=ollama`, `AI_MODEL=llama3.2`; no API key needed for local URLs
- **Custom:** `AI_PROVIDER=custom`, `AI_BASE_URL=...`, optional `AI_API_KEY`, `AI_MODEL=...`

If a provider is configured but unreachable, the chat shows a clear error and the automation result says the AI summary failed while keeping the local analysis. Browser clients never receive provider keys: settings only expose a safe status shape (`mode`, `provider`, `model`, `label`, `detail`).

## No-login guest access

Visitors do not need to log in. The first visit to any app page calls `/api/auth/guest`. That route creates a private guest account (random ID, no password), sets the normal session cookie, and opens the requested page. Each browser gets its own guest account, so progress and conversations stay separate. Guest accounts cannot set a password.

The `/login` and `/register` pages are not used. Both send visitors straight into the app: a signed-in user goes to the requested page, and everyone else goes through `/api/auth/guest`. The landing page buttons also open the app directly.

The email/password routes (`/api/auth/register`, `/api/auth/login`) still work when called directly. They are no longer linked from the pages.

## Optional Google sign-in (routes only)

The Google OAuth routes are still in the code for later use. `/api/auth/google` starts the sign-in flow, and `/api/auth/google/callback` verifies Google's ID token signature, audience, issuer and verified email, creates or links the user, sets the session cookie, and writes an audit log entry. While the login pages redirect to guest access, visitors never see a Google sign-in button.

To make the routes work, set these server variables and restart:

```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
APP_ORIGIN=https://your-public-domain.example
```

1. Open Google Cloud Console → **APIs & Services → Credentials**.
2. Configure the OAuth consent screen (External is fine for a public app).
3. Create an **OAuth client ID** of type **Web application**.
4. Add the Authorized redirect URI: `https://your-public-domain.example/api/auth/google/callback`.
5. Set the variables above on the server, then restart.

When `/api/auth/google` is called directly with these values set, Google sign-in works without a password. A first-time Google user gets an account with no password. An existing email/password account with the same verified email is linked to Google. If `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is missing, the route sends the visitor to `/login?error=google_not_configured`; that page then sends them to the guest app. Google-only accounts must use Google to sign in and cannot set a password. Password change is not available for them.

On localhost, add `http://localhost:3000/api/auth/google/callback` as an extra Authorized redirect URI in the same Google client if you want to test locally. Set `APP_ORIGIN=http://localhost:3000` for that test.

## Architecture

```text
src/
  app/
    page.tsx                     Landing page
    (auth)/login, register       Not used; redirect into the guest app
    (app)/                       Authenticated shell (sidebar + header)
      dashboard/ assistant/ agents/ academy/ academy/[slug]/
      tools/ automation/ terminal/ labs/ profile/ settings/
    api/
      auth/register|login|logout Session + account creation
      auth/google                  Google OAuth start + callback
      account/ account/password  Name, preferences, password change
      progress/ bookmarks/       Lesson quiz progress + bookmarks
      labs/progress/             Lab step checklists
      conversations/ chat/       Chat history, streaming chat, regenerate, file review
      automation/                Defensive workflow analysis + optional AI narrative
      ai/status/ news/ health/   Public AI mode, RSS headlines (with curated fallback), health check
  components/                    AppShell, chat, academy, tools, automation, terminal, labs, profile, settings, UI kit
  lib/
    db.ts schema.ts auth.ts session.ts api.ts rate-limit.ts audit.ts
    agents.ts academy/ tools.ts workflows.ts labs.ts resources.ts news.ts terminal-sim.ts
    analyzers/                   Source, log, and workflow analyzers (deterministic local rules)
    ai/                          Config, prompts, safety screen, providers, demo notes, orchestrator
  middleware.ts                  Protects authenticated app routes
```

### API summary

All mutating API routes check same-origin, require the session cookie where needed, validate the body with `zod`, and apply rate limits. Responses that could contain file content are returned as plain text and never rendered as HTML.

| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/register` | `{name,email,password}`; creates account and session. |
| `POST` | `/api/auth/login` | `{email,password}`; sets session cookie. |
| `POST` | `/api/auth/logout` | Clears session cookie. |
| `GET` | `/api/auth/google` | Starts Google OAuth 2.0 sign-in (redirects to Google, or back to `/login` with an error code when not configured). |
| `GET` | `/api/auth/google/callback` | Verifies Google's ID token, creates or links the user, sets the session cookie, and redirects to the app. |
| `PATCH` | `/api/account` | `{name?, preferences?: {daily_goal_lessons, default_agent}}`. |
| `POST` | `/api/account/password` | `{currentPassword,newPassword}`; invalidates other sessions. |
| `GET` / `POST` | `/api/progress` | Read learning progress; submit `{lessonSlug,score,total}`. |
| `POST` | `/api/bookmarks` | Toggle a lesson bookmark. |
| `GET` / `POST` | `/api/labs/progress` | Read or save a lab's completed step IDs. |
| `GET` | `/api/conversations` | List the current user's conversations. |
| `GET` / `DELETE` | `/api/conversations/[id]` | Load or delete one conversation (ownership enforced). |
| `POST` | `/api/chat` | `{conversationId?, agentId, message?, attachment?, regenerate?}`; streams plain text with metadata headers (`X-Conversation-Id`, `X-Agent-Id`, `X-AI-Mode`, `X-Provider`, `X-Model`). |
| `POST` | `/api/automation` | `{workflow, input, useAI?}` → `{result, aiStatus}`. |
| `GET` | `/api/ai/status` | Signed-in AI mode (`live` or `demo`) and safe provider info. |
| `GET` | `/api/news` | Public cybersecurity headlines from RSS; falls back to curated resources. |
| `GET` | `/api/health` | Database connectivity and AI mode. |

### Defensive automation workflows

1. **Phishing Email Analyzer** — header check (SPF/DKIM/DMARC), urgency, credential requests, sender and URL inspection.
2. **URL Reputation Analyzer** — structure, lookalike domains, shorteners, suspicious TLDs, IP hosts, obfuscation; never visits the URL.
3. **Code Security Scanner** — risky patterns in Python, JavaScript/TypeScript, PHP, Java, and shell snippets.
4. **Log Anomaly Analyzer** — brute-force, success-after-failures, injection attempts, scanning, privilege changes.
5. **File Metadata Fingerprint** — file name, reported MIME type, size, SHA-256; browser-side hashing, no upload.
6. **Incident Report Draft** — timeline, impacted systems, indicators, containment/eradication/recovery steps, Markdown report.
7. **Vulnerability Report** — turns findings into a prioritized Markdown report with CVSS notes.
8. **Malware Indicator Summary** — static indicators, MITRE ATT&CK-style tactics, containment guidance; never executes a sample.

Local analyzers never open links, run commands, execute files, scan networks, or send email. The optional AI narrative is generated only after the local result exists and is appended to the report with a clear label.

## Security and ethics

- **Authorized use only.** System prompts and a heuristic safety screen refuse requests for unauthorized access, credential theft, phishing deployment, malware creation, or destructive activity. Refusals are deterministic, persisted in the conversation, and marked as policy responses. The screen is a heuristic layer, not a complete classifier; the UI and prompts repeat the authorization policy.
- **No execution of uploads.** Chat attachments are read as text only, limited to text/code/log extensions and 256 KB, and never executed. Automation's file metadata tool computes SHA-256 in the browser and sends metadata only.
- **Auth hardening.** Passwords are bcrypt hashed (cost 12). Session tokens are HS256 JWTs in HttpOnly, SameSite=Lax cookies (Secure in production). Password changes update `sessions_valid_after`, which invalidates older tokens. Login/register responses avoid account enumeration.
- **Server-side secrets.** AI keys are read only on the server. No browser response contains them.
- **Rate limits and audit logs.** Login/register, chat, and automation endpoints are rate limited. Sign-ins, password changes, lesson completions, chat messages, refusals, and automation runs are written to `audit_logs`.
- **Input handling.** Every API body is validated with `zod`; SQL uses parameterized queries; Markdown renders without raw HTML.
- **Security headers.** `X-Frame-Options: DENY`, `nosniff`, strict referrer policy, restricted permissions policy, and `no-store` for API responses.

## Deployment

### Option A — Vercel (app) + managed PostgreSQL

1. Create a managed PostgreSQL database (Vercel Postgres/Neon, Supabase, Render PostgreSQL, etc.) and copy its connection string.
2. Import the repository into Vercel. Framework preset: **Next.js**. Build command: `npm run build`.
3. Add environment variables in the Vercel project settings:
   - `DATABASE_URL` = your PostgreSQL connection string (with TLS as required by the provider)
   - `AUTH_SECRET` = random 32+ character value
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_ORIGIN` = if you want Google sign-in
   - `AI_PROVIDER=gemini`, `GOOGLE_API_KEY` = your Google AI Studio key (or `AI_API_KEY`), optional `AI_MODEL`
4. Deploy. Vercel runs `next build` and serves the app and API routes as serverless functions (Node runtime). The schema is created on the first database connection.

> Vercel's filesystem is read-only/ephemeral, so do not rely on embedded PGlite there. Always set `DATABASE_URL`. Ensure the database allows connections from Vercel (SSL, pooled connection string if needed).

### Option B — Render (Docker web service + Render PostgreSQL) with `render.yaml`

The repository includes `render.yaml`, a Render Blueprint that creates:

- a Docker web service built from the included `Dockerfile`, health check at `/api/health`;
- a PostgreSQL database (`DATABASE_URL` is wired automatically);
- a generated `AUTH_SECRET`;
- `AI_PROVIDER=gemini` and an unset `GOOGLE_API_KEY` (set it in the Render dashboard to turn on live Gemini AI).

Steps:

1. Push the repository to GitHub/GitLab.
2. In Render: **New → Blueprint**, select the repository, and apply. Or create the resources manually with the same settings.
3. After the first deploy, open the web service's **Environment** tab and set `GOOGLE_API_KEY` to your Google AI Studio (Gemini) key. Optional: `AI_MODEL` (default `gemini-3.5-flash-lite`), `APP_ORIGIN=https://<your-service>.onrender.com`. For Google sign-in, also set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. Confirm `https://<your-service>.onrender.com/api/health` returns `{"status":"ok", ...}` and `"ai":{"mode":"live"}`.

If a plan in `render.yaml` is not available for your account or region, change it in the Render dashboard or in the file before applying. Set `DATABASE_SSL=disable` only for a local PostgreSQL without TLS.

### Option C — Docker anywhere

```bash
docker build -t cyber-mod .
docker run --rm -p 3000:3000 \
  -e AUTH_SECRET="$(openssl rand -base64 48)" \
  -e DATABASE_URL="postgresql://user:pass@host:5432/cybermod?sslmode=require" \
  -e AI_PROVIDER=openai -e AI_API_KEY="sk-..." \
  cyber-mod
```

Without `DATABASE_URL`, production refuses to start the database layer unless you explicitly set `ALLOW_EMBEDDED_DB=true` (for a local smoke test with a mounted `/app/.data` volume). The image exposes port 3000 and runs as a non-root user.

### Production checklist

- [ ] `AUTH_SECRET` set to a long random value (keep it stable across deploys so sessions remain valid).
- [ ] `DATABASE_URL` points to a managed PostgreSQL with backups.
- [ ] HTTPS is enabled by the host (required for Secure cookies in production).
- [ ] `AI_API_KEY` is set only if you want live AI; otherwise Demo mode is shown honestly.
- [ ] Verified `/api/health` shows `database.ok: true`.
- [ ] Reviewed the responsible-use policy and your rate-limit settings.

## Verification notes

- The app passes `npx tsc --noEmit` and the production build when dependencies are installed.
- With the dev server running (`npm run dev`), `node scripts/smoke-test.mjs` runs 100+ API and page checks against demo mode. It creates a throwaway account in the configured database. Set `BASE_URL` to test another running instance.
- After you set a live provider, keep the server running and run `node scripts/live-ai-smoke.mjs`. It checks live AI status, streamed chat chunks, a live file review, and live automation narratives for two workflows. It never reads or prints API keys, and it creates a throwaway account in the configured database. It exits with code 2 when the server is still in Demo mode.
- With no `AI_API_KEY`, the demo chat, safety refusal, file review, automation analyzers, progress, labs, terminal simulation, and news fallback work without any external AI service. The live-provider streaming path requires real credentials; use the live smoke script to verify it against your chosen provider.
- The terminal is a deterministic simulator. It is not a sandbox for real commands and never touches the host.
- Accounts, progress, bookmarks, lab checklists, and conversations are stored in the configured database; deleting the embedded `.data` folder resets local development data.

## License / responsible use

This project is provided for education and authorized defensive work. Use it only on systems you own or have written permission to test. Do not use it to gain unauthorized access, steal credentials, deploy phishing, create malware, or cause harm.
