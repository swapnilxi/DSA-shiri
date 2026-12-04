# NextLevel — Product Architecture

**Status:** Phase 1 baseline, approved direction of record
**Owner:** NextLevel
**Last updated:** 2026-11-14
**Scope:** How NextLevel is structured, what it inherits from the existing Voice Learning AI application, and the rules new work must follow.
**Companion documents:** [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) (approved vision, 12 modules, 8 agents, open decisions) · [`learning-methodology.md`](./learning-methodology.md) (seven-stage model, evidence and gates) · [`dsa-engineering-lab-mvp.md`](./dsa-engineering-lab-mvp.md) (Engineering Lab design) · [`code-execution-isolation.md`](./code-execution-isolation.md) (OD-2 decision support)
**Precedence:** `PRODUCT_SPEC.md` owns *what* NextLevel is; this document owns *how* it is built.

---

## 1. Product intent

NextLevel is a premium AI-powered engineering development and career-preparation platform.

**It evolves from the existing Voice Learning AI application. It is not a rewrite.** The current codebase already contains a working realtime voice interview engine, a FAANG-style assessment rubric, a DSA practice loop with XP and spaced repetition, and a question bank. Those are the foundation, and the migration strategy is incremental: preserve what works, re-shape what blocks the product, replace only what contradicts the direction.

### First-release priorities (modules 2, 3, 4, 8 of 12)

1. **Engineering Lab** (module 3) — hands-on practice with verified feedback and retention loops. Design: [`dsa-engineering-lab-mvp.md`](./dsa-engineering-lab-mvp.md).
2. **AI Coach** (module 2) — an interviewer/coach that grills *and* teaches, per answer and per session.
3. **Progress & Growth Intelligence** (module 8) — evidence-based view of readiness, gaps, and trends.
4. **Interview Studio** (module 4) — realtime voice mock interviews with scoring and reports.

The complete 12-module catalogue, the eight AI agents and the product principles live in [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) §3–§4. Modules outside this list are planned or deferred; nothing here authorises building them.

Learning progression is defined by the seven-stage model in [`learning-methodology.md`](./learning-methodology.md): evidence (verified verdicts, rubric scores, explanation evaluations, review passes) is produced by modules and consumed by the planner and mastery model. This is why verified execution is a prerequisite for claiming any coding competence.

---

## 2. Decision log

Decisions are recorded here so they are not re-litigated in code reviews. Add new entries at the bottom; never silently change an old one.

| # | Decision | Rationale | Consequences |
|---|---|---|---|
| D1 | **Evolve the existing app; do not rebuild.** | The interview WebSocket engine, `assessor` rubric, provider abstraction, and 73-question bank are genuine assets. A rewrite would discard the hardest, most differentiated code. | New work must fit the existing seams or leave them better; no parallel "v2" app. |
| D2 | **SQLite is the primary database.** | Single-user local-first product; the DB is one file, backup is a copy, and the existing `aiosqlite` + SQLAlchemy stack already works. Removes a migration that no MVP feature needs. | PostgreSQL and Supabase are **deferred, not rejected** (open decision OD-6). The Python service requires a persistent writable disk, so it cannot run on serverless hosting. |
| D3 | **Supabase is deferred.** | Its main pulls were Postgres and auth; D2 removed the first, and identity is not yet a product requirement. | Revisit only for identity/storage, and only as a deliberate decision. |
| D4 | **Vercel hosts the frontend only.** | Static/SSR Next.js deploys cleanly there; the FastAPI service needs a persistent disk for SQLite and local speech models. | Backend runs on a persistent-disk host (or locally). Deployment is split by design, not by accident. |
| D5 | **The Node LTS pin is authoritative.** | Next 15.1 is not validated on the current Node 25 line. | `.nvmrc` = `22`, `engines.node` = `>=22 <23`. Build must be verified on Node 22 before release. |
| D6 | **The SQLite database is never committed.** | It holds personal learning history and produced a binary diff on every session. | `data/voicelearning.db` is gitignored; back up with `sqlite3 .backup` before schema work. |
| D7 | **Free-tier-first infrastructure.** | The product must be runnable without recurring paid commitments while it is pre-release. | No paid provisioning without explicit approval; provider choices must have a usable free tier or a local path. Concrete limits are open decision OD-7. |
| D8 | **The AI provider stays replaceable.** | Models churn; the product's value is the coaching and evidence loop, not a vendor. | All model access goes through `services/llm.py`; model ids are configuration, never hardcoded into product logic. |
| D9 | **`PRODUCT_SPEC.md` is the vision of record.** | Two documents disagreeing is how scope silently drifts. | Approved requirements enter the spec with a status before code; the architecture document may not add product scope. |

---

## 3. Inherited system (as audited)

This is what exists today, measured — not aspirational.

### 3.1 Frontend — `voice-learning-ai/frontend`

Next.js **15.1.0** App Router, React **19.2.7**, TypeScript **5.9.3** (strict), Tailwind **3.4.19**. No shadcn/ui, no Motion, no `components.json`. No `src/app/api` route handlers and no shared `src/types` module (both directories are empty).

| Route | LOC | Role |
|---|---|---|
| `/dashboard` | 1,174 | Overview (stats, mastery radar, sessions, XP/streak/quest) + Practice Board (filters, random board, 10-question set); launches interviews |
| `/dashboard/session/[sessionId]` | 1,030 | Session report: per-question transcripts, rubric scores, follow-up report, FAANG readiness panel, AI analysis, PDF export |
| `/practice` | 250 | Infinite-scroll question browser with filters |
| `/practice/[questionId]` | 1,700 | 7 AI study sections, practice chat tutor, Python code submission + review, submissions/spaced repetition |
| `/generate` | 803 | Resume/document → question generation, daily practice set |
| `/database` | 802 | In-app DB browser (search, resize, edit, batch delete, CSV import/export) |
| `/sessions` | 382 | Session list, expandable previews, AI evaluation, delete |
| `/settings` | 1,504 | LLM/STT/TTS provider configuration, key entry with live latency test |
| `/interview/[sessionId]` | 18 | Wrapper mounting `InterviewRoom` |

Supporting code: `lib/api.ts` (648, the typed client), `hooks/useInterview.ts` (182, socket lifecycle + PCM playback), `hooks/useAudioRecorder.ts` (57, `MediaRecorder` + volume meter), `components/interview/*` (557 total), `components/ui/Shell.tsx` (541, hand-rolled design system plus `NavBar`, `Breadcrumbs`, `ToastContext`, `NovaBadge`, `WisdomModal`), `components/dashboard/TopicRadar.tsx` (29).

### 3.2 Backend — `voice-learning-ai/backend`

FastAPI **0.115.0**, Uvicorn **0.30.6**, Python **3.11.14** (dedicated `.venv`, 1.6 GB). ~4,444 LOC across routers and services.

| Module | LOC | Responsibility |
|---|---|---|
| `main.py` | 479 | App setup, CORS, lifespan (DB init + TTS warmup), `/health`, `/models`, `/settings`, ~20 `/config/*` endpoints that mutate `.env` |
| `routers/interview.py` | 699 | `POST /interview/start` and `WS /interview/ws/{session_id}`: the realtime loop (opening pre-generation cache, STT → score → feedback → optional follow-up, completion/abandonment) |
| `routers/practice.py` | 734 | 7 study-section generators, chat tutor, answer analysis, code submission + XP/streak/mastery/spaced repetition |
| `routers/resume.py` | 507 | PDF/DOCX/TXT extraction, question generation, dedupe, history |
| `routers/questions.py` | 326 | Question CRUD, filters, practice set, topics/companies, CSV upload |
| `routers/progress.py` | 244 | Session list/detail, session analysis, FAANG feedback, mastery, stats, generic table browse/delete |
| `services/assessor.py` | 630 | Rubric scoring, opening, follow-up grilling, reports, FAANG feedback — the product's intelligence |
| `services/llm.py` | 86 | Single provider seam: Ollama / DeepSeek / Gemini |
| `services/stt.py` | 170 | whisper / moonshine / groq / deepgram dispatch |
| `services/tts.py` | 178 | kokoro / piper / apple / cartesia / deepgram dispatch |
| `services/question_generator.py` | 84 | Resume → questions |

### 3.3 Data — `voice-learning-ai/data/voicelearning.db`

SQLite, accessed through raw `aiosqlite` calls in five routers (a SQLAlchemy engine is created but effectively unused). Schema is idempotent `CREATE TABLE IF NOT EXISTS` plus a hand-rolled `_ensure_column` helper. **Ten** user tables (verified against `sqlite_master`; no views, no triggers): `questions`, `sessions`, `session_questions`, `responses`, `scores`, `topic_mastery`, `resumes`, `response_followups`, `dsa_submissions`, `user_learning_profile`.

Live volumes at audit: 73 questions, 22 sessions, 6 responses, 6 scores, 3 mastery rows, 2 resumes, 1 follow-up report, 1 DSA submission, 1 learning profile (hardcoded `id = 1`). Three seed CSVs in `data/question_banks/`.

### 3.4 Inherited constraints that shape everything below

- **Single-user by construction.** No auth, no users table, no `user_id`. `user_learning_profile.id = 1`.
- **The browser used to call the Python service directly** at `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`), with the `/api/*` rewrite in `next.config.ts` dead code and CORS making it work. Fixed in the contract step (§7.1); this line records the audited baseline, not current behaviour.
- **Configuration is mutated over HTTP.** `POST /config/*-key` writes `backend/.env` in cleartext.
- **Destructive endpoints are open.** `DELETE /progress/db/{table}/rows` deletes arbitrary rows.
- **Platform-tied fallbacks.** macOS `say`/`afconvert` for TTS; Whisper runs CPU/int8 despite CoreML documentation.
- **No tests.** No `pytest`, no test runner, no test files.

---

## 4. Target architecture

### 4.1 Shape

```
┌──────────────────────────────────────────────────────────────┐
│  Next.js app (hosted: Vercel)                                │
│                                                              │
│  UI layer            shadcn/ui + Tailwind tokens + Motion     │
│  Domain hooks        useInterview, useAudioRecorder, …        │
│  Contract layer      src/types (generated/owned) + client     │
│  App backend (BFF)   src/app/api/* route handlers  ← NEW      │
└───────────────────────────────┬──────────────────────────────┘
                                │  server-to-server HTTP + WS
                                ▼
┌──────────────────────────────────────────────────────────────┐
│  FastAPI AI service (persistent-disk host or local)           │
│                                                              │
│  Domain routers      interview · practice · questions · …     │
│  AI services         assessor · llm · stt · tts               │
│  Persistence         repository layer over SQLite  ← NEW      │
└───────────────────────────────┬──────────────────────────────┘
                                ▼
                        voicelearning.db (SQLite)
```

**Why a BFF layer exists at all:** it gives the browser one origin, keeps provider/service URLs server-side, makes CORS unnecessary, and gives us a place to add rate limits and auth later without touching the Python service. It is deliberately thin — routing, not business logic.

### 4.2 Runtime boundaries

| Boundary | Rule |
|---|---|
| Browser ↔ Next.js | Same-origin only. No `localhost:8000`, no service URLs, no API keys in client bundles. |
| Next.js ↔ FastAPI | Server-to-server. `FASTAPI_URL` is a server-only env var. |
| WebSocket | Proxied through the app origin once the BFF lands; until then the direct `NEXT_PUBLIC_WS_URL` path is grandfathered. |
| FastAPI ↔ SQLite | Single writer process. No second worker against the same file. |
| Secrets | Server-side env only. Never in `NEXT_PUBLIC_*`, never returned by an endpoint. |

---

## 5. Module boundaries

Modules own their data and expose one interface. A module may call a *service* (llm/stt/tts), never another module's tables.

This table covers only the modules that have code today. The canonical catalogue is all **12 modules** in [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) §3, with the eight AI agents in §4; module numbers below match the spec.

| Module | Owns | Depends on | UI surface | Does **not** |
|---|---|---|---|---|
| **Interview Studio** | `sessions`, `session_questions`, `responses`, `scores`, `response_followups`; `routers/interview.py`; `components/interview/*`; `useInterview` | assessor, stt, tts | `/interview/*`, `/dashboard/session/*`, `/sessions` | own question selection logic beyond filtering |
| **Engineering Lab** (module 3; *DSA Lab* is its first release) | `dsa_submissions`, mastery updates from code review, spaced repetition; `submit-code` + submissions endpoints; practice detail's code area | assessor/llm, questions | `/practice/[questionId]` code section | generate questions; own XP policy alone (shared with Progress) |
| **AI Coach** | Rubric + follow-up prompts, study sections, chat tutor (per-question and, later, cross-session memory) | llm | `/practice/[questionId]` study sections, chat; coaching panels | persist sessions; own sessions or scores |
| **Progress & Growth Intelligence** (module 8) | `topic_mastery`, `user_learning_profile`, aggregate read models (`/stats`, `/mastery`, session analysis, FAANG feedback) | reads other modules' rows **through queries only** | `/dashboard` overview, report panels, radar | write interview or submission rows |
| **Question Bank** (shared service) | `questions`, `resumes`, seed CSVs, generation + import | llm | `/database`, `/generate`, filters everywhere | score or coach |
| **Platform / Settings** | provider config, health, model discovery | config, llm, stt, tts | `/settings` | store user data or product state |

**Rule of thumb:** if a feature needs another module's data, it asks that module (or a read model), never its tables directly. This is the seam that makes a future database change a single-module edit.

---

## 6. Data architecture (SQLite, decision D2)

### 6.1 Principles

1. **One file, one writer.** `voice-learning-ai/data/voicelearning.db`. The path resolves from a single config value; routers must stop recomputing it.
2. **Schema ownership is central.** `db/schema.sql` is the source of truth; migrations are additive and idempotent, run at startup, and tracked in a `schema_migrations` table (new) before the third migration lands by hand.
3. **The DB is data, not source.** Gitignored (D6). Backups via `sqlite3 .backup`, never `cp` while running.
4. **Read models are derived, not authoritative.** `topic_mastery` today is a mutating average with no history. Progress & Growth Intelligence eventually needs an append-only score history so trends and percentiles are possible; until then, do not treat the average as time-series data.
5. **Single-user is explicit.** `id = 1` is a placeholder for "the owner". Any new table that stores user activity should carry an owner column from the start (nullable, defaulting to the local owner) so introducing identity is additive rather than a rewrite.

### 6.2 Retention and integrity

- Session history is the product's evidence. Never delete it as a side effect of a UI action; deletes must be explicit, confirmed, and (once identity exists) scoped to the owner.
- Foreign keys are declared but SQLite does not enforce them without `PRAGMA foreign_keys = ON` per connection. Either enable it in one place or stop advertising referential integrity that isn't enforced.
- The generic table browser + batch delete is **debug tooling**, not a product feature (see §8).

---

## 7. API contract plan

### 7.1 One path, one type source

Today the client talks to `http://localhost:8000` directly while `next.config.ts` claims to proxy `/api/*`, and response types are declared inline in `lib/api.ts` and re-declared per page. That is three sources of truth for one contract.

Target:

1. **`src/types/` becomes the single owner** of request/response and WebSocket event types. `lib/api.ts` imports them; pages stop re-declaring shapes.
2. **The browser talks only to `/api/*`** (route handlers). The dead rewrite in `next.config.ts` is deleted at that point, not before, so behavior never breaks mid-migration.
3. **Route handlers proxy** to `FASTAPI_URL`. Where two modules need the same data, the handler composes it — the client should not fan out.

**Delivered (2026-11-14):** `src/types/api.ts` owns every response shape and `lib/api.ts` re-exports it; `src/app/api/[...path]/route.ts` proxies all methods to `FASTAPI_URL` (server-only), follows FastAPI's trailing-slash redirects internally, and returns a typed 503 envelope when the service is down; `next.config.ts` no longer declares a rewrite. Verified through the running stack: nine GET endpoints proxied with zero redirects, 404 and 503 passthrough correct, and no service address in the client bundle. The interview WebSocket stays direct per §4.2.

### 7.2 Conventions

| Concern | Convention |
|---|---|
| Paths | `/api/<module>/<resource>` in the app; the Python service keeps its current `/interview`, `/practice`, `/questions`, `/progress`, `/resume` prefixes behind the BFF. |
| Naming | snake_case on the wire (matches FastAPI today). Do not mix in camelCase mid-surface. |
| Errors | `{ "error": { "code": string, "message": string } }` with correct status codes. Today errors are bare `{"detail": ...}` or raw text — normalize at the BFF. |
| Mutations | Explicit verbs, idempotent where possible, never side effects on GET. |
| Secrets | Provider keys are write-only: accept a new value, return `configured: boolean`. Never echo. |
| Versioning | Additive changes only within Phase 1. A breaking change means a new path (`/v2/...`), not a silent field change. |
| Long jobs | LLM calls stay request-scoped with explicit timeouts; anything longer becomes a job + poll, not a hanging socket. |

### 7.3 WebSocket protocol (Interview Studio)

The socket is the highest-risk contract in the product; document it as a protocol, not an implementation detail.

- **Client → server:** JSON control frames (`{"action": "next" | "end"}`) and binary audio frames.
- **Server → client:** JSON events `session_config`, `question`, `interviewer_message`, `followup_state`, `transcript`, `score`, `followup_report`, `status`, `session_complete`, `error`, plus binary audio with `audio_end` sentinels.
- **Invariants:** one reader per socket; text-before-audio so the UI can render without waiting on synthesis; `audio_end` (or an error) always follows a binary frame so the mic never locks; disconnect always resolves the session (complete or abandon).
- **Change control:** the event union in `src/types` and the `InterviewEvent` union in the client must be the same type. Any new event is added to both plus the protocol table here.

---

## 8. Security and configuration posture

| Issue (audited) | Target |
|---|---|
| `POST /config/*-key` writes `backend/.env` from an unauthenticated request | Keys configured by environment/secret store; endpoints become read-only status (`configured: boolean`). Until then, keep the service bound to loopback. |
| `DELETE /progress/db/{table}/rows` deletes arbitrary rows | Remove from the product surface; replace with a migration/seed CLI. A read-only debug view at most. |
| No auth, single-user schema | Acceptable while local-only. The moment the app is remotely reachable, the BFF requires identity before proxying. |
| CORS allows `localhost:3000` only | Disappears once the BFF is the sole client. |
| Keys in `backend/.env` | Untracked and gitignored today; keep it that way, never print or copy values. |
| Platform-tied TTS fallback | Treat `say`/`afconvert` as a local-development convenience; any hosted voice path must be web/cloud. |

**Standing rule:** nothing that mutates configuration or deletes data may be reachable without authentication once the app is not loopback-only.

---

## 9. Frontend architecture

- **Design system:** shadcn/ui becomes the primitive layer; `Shell.tsx` survives as a thin compatibility adapter while pages migrate (it must not grow). Tailwind 3 stays until a deliberate v4 migration.
- **Tokens:** the existing NextLevel palette in `globals.css` + `tailwind.config.ts` (deep navy, electric blue, gold) is the brand source of truth, independent of the component library.
- **Motion:** added with the shell rebuild, not retrofitted into every page.
- **Page composition:** the four monoliths (`settings` 1,504, `practice/[questionId]` 1,700, `dashboard` 1,174, session report 1,030) decompose into module-scoped components as each is touched — no big-bang refactor.
- **Server vs client:** data fetching moves toward server components/route handlers where it reduces client bundle (today `dashboard` ships 214 kB first load).

---

## 10. Deferred (not in current scope)

- PostgreSQL, Supabase, database migration (D2, D3).
- User accounts, multi-tenancy, sharing, collaboration.
- Resume intelligence as a product surface, multi-round sequences, whiteboard, code execution sandbox, career tracking.
- Deployment automation, CI, and any change to hosting while local-first.
- Upgrading Next.js or Tailwind major versions as part of other work.

---

## 11. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| SQLite on a serverless backend | Data loss on deploy | Persistent-disk host for FastAPI (D4); never Vercel functions |
| Unauthenticated destructive endpoints | Data loss if exposed | Loopback-only until the BFF enforces identity |
| Single-writing process assumption | Corruption from concurrent writers | One uvicorn worker; document it in the run scripts |
| Contract drift across client/types/service | Silent breakage | Single type owner (§7.1); event unions unified |
| DSA grading is LLM-only with a permissive fallback | Fake correctness signal | Do not surface "accepted" without verification; treat the fallback as an error path |
| Large monolithic pages | Slow, untestable change | Decompose on touch; no rewrites |
| No tests | Regressions go unnoticed | Add focused tests around the contract and scoring as those seams stabilize |
| Local-only environment | "Works on my Mac" | Node pin (D5), committed venv requirements, documented run path |

---

## 12. Migration sequence (current position marked)

1. ✅ **Preserve and checkpoint** — backups taken; dirty work committed and pushed to `origin/improve-ui`; DB untracked.
2. ✅ **Make it green** — TypeScript error fixed; `tsc --noEmit` and `next build` pass; FastAPI boots from `backend/.venv` and `/health` returns 200. *(Node 22 pin recorded but not yet installed locally.)*
3. ✅ **Freeze the contract** — `src/types/api.ts` owns the shapes (re-exported from `lib/api.ts`), the browser calls `/api/*` through one proxy route handler, and the dead rewrite is deleted. WebSocket remains the one grandfathered direct path.
4. ⬜ **Add the UI foundation** — `components.json`, shadcn primitives, Motion; `Shell` becomes an adapter.
5. ⬜ **Decompose on touch** — settings (security first), practice detail, dashboard, session report.
6. ⬜ **Harden persistence** — one repository module owns the DB path and queries; remove the unauthenticated delete surface.
7. ⬜ **Engineering Lab vertical slice** — verified code execution + test cases on the existing submission flow (see the Lab design's L0–L7).
8. ⬜ **Identity, then split hosting** — owner-scoped rows when needed; frontend on Vercel, FastAPI on a persistent-disk host.

---

## 13. How to change this document

- A change to §2 requires an explicit product decision; add a new numbered entry rather than editing history.
- A change to §5 (module ownership) or §7 (contract) requires updating the affected table **and** the code in the same change.
- If code and this document disagree, the disagreement is a bug in one of them — say which, in the commit message.
- Product scope, module names, agents and open decisions are defined in `PRODUCT_SPEC.md`; this document must follow it, not extend it.
- Documents reconciled 2026-11-14: table count confirmed as ten against the live schema; PostgreSQL/Supabase status aligned to *deferred*; module names aligned to the 12-module catalogue; decisions D7–D9 added.
