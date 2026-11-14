# NextLevel — Product Specification

**Status:** Approved vision of record (Phase 1, Step 3)
**Companion documents:** [`NextLevel-architecture.md`](./NextLevel-architecture.md) (system design, decision log) · [`learning-methodology.md`](./learning-methodology.md) (approved seven stages) · [`stage-progression.md`](./stage-progression.md) (OD-1 progression rules, proposed) · [`dsa-engineering-lab-mvp.md`](./dsa-engineering-lab-mvp.md) (first module design) · [`code-execution-isolation.md`](./code-execution-isolation.md) (OD-2 options, measured evidence, recommendation)
**Last updated:** 2026-11-14
**Precedence:** This document owns *what the product is*. The architecture document owns *how it is built*. Where they disagree, that is a defect in one of them — name which, in the change that fixes it.

---

## 0. Status legend

Every statement in this document carries one of these states. Nothing is presented as working unless it was verified in the Phase 1 audit.

| Tag | Meaning |
|---|---|
| **APPROVED** | Direction decided by the owner. Do not reverse silently. |
| **IMPLEMENTED** | The defined module functionality is substantially available and verified. |
| **PARTIALLY IMPLEMENTED** | Some meaningful module functionality exists, but significant requirements remain. |
| **FOUNDATION EXISTS** | Supporting infrastructure or initial capabilities exist, but the actual module is not substantially implemented. |
| **PLANNED** | Approved for future implementation. |
| **DEFERRED** | Intentionally postponed. |
| **NOT IMPLEMENTED** | A requirement with no implementation and no supporting foundation. |
| **UNRESOLVED** | Needs an owner decision before implementation. Tracked in §9. |

A module is never classified IMPLEMENTED because *some* supporting functionality exists; that is exactly what FOUNDATION EXISTS is for.

---

## 1. Vision — APPROVED

NextLevel is a premium AI-powered engineering development and career-preparation platform. It grows out of the existing Voice Learning AI application rather than replacing it: the realtime voice interview engine, assessment rubric, practice loop and question bank are the foundation, and the product expands from there into a complete engineering and career development environment.

**What "premium" means as a requirement, not a mood:** the interface is immersive, responsive and visually deliberate; every AI surface is clearly attributable and controllable; the product measures real evidence rather than asserting progress.

**Long-term vision — APPROVED:** NextLevel covers the full arc of an engineer's growth — daily practice, interview readiness, company-specific preparation, systems and leadership depth, and career progression — in one coherent platform rather than a set of disconnected tools.

**Constraint that protects the vision:** preserving existing functionality is a requirement, not a courtesy. A step that discards working capability must show why that capability contradicts the approved direction.

---

## 2. Product principles — APPROVED

These are requirements. They constrain design decisions and are testable.

| ID | Principle | What it means in practice | Current state |
|---|---|---|---|
| **PP-1** | **Seven-stage learning methodology** | Learning follows a staged path rather than an unstructured question feed. | **APPROVED (names and order); NOT IMPLEMENTED** — Discover → Understand → Practice → Apply → Simulate → Evaluate → Retain (§5). Progression rules, gates and completion criteria are unresolved (OD-1). No stage is surfaced or enforced today. |
| **PP-2** | **Progressive hints** | Help is escalatable and recorded, so assistance is measurable and never disguises unaided ability. | **PARTIALLY IMPLEMENTED** — three-tier hints exist per question, but hint use is stored as a 0/1 flag (`practice/[questionId]/page.tsx:714`). |
| **PP-3** | **Evidence-based skill mastery** | Mastery is inferred from verified outcomes (executed tests, scored answers over time), not from a single model opinion. | **PARTIALLY IMPLEMENTED** — scores are LLM-assigned; no verified execution exists; mastery is a mutating average blending two scales. |
| **PP-4** | **Deep but meaningful gamification** | Motivation mechanics (XP, levels, streaks, quests, achievements) must attach to real learning behaviour, not to repetition or button pressing. | **PARTIALLY IMPLEMENTED** — XP/level/streak exist and work; XP can be farmed by resubmitting; `achievements_json` is never written; the "daily quest" is recomputed per request. |
| **PP-5** | **User-controlled AI recommendations** | AI may suggest, never silently decide. The user can see, accept, decline or override coaching, plans and model choice. | **PARTIALLY IMPLEMENTED** — model selection is user-controlled; coaching is advisory by design; no recommendation lifecycle (accept/dismiss) exists. |
| **PP-6** | **Hybrid light/dark visual experience** | Both appearances are first-class, not an inverted afterthought. | **NOT IMPLEMENTED** — the app is dark-only (`layout.tsx` hardcodes `className="dark"`); design tokens are layered so a light theme is additive. |
| **PP-7** | **Premium, immersive, responsive UI/UX** | Deliberate visual system, real component primitives, motion used with intent, usable from small laptop to wide display. | **PARTIALLY IMPLEMENTED** — a branded token system and shell exist; primitives are hand-rolled (`Shell.tsx`), no shadcn/ui, no Motion, no light theme. |
| **PP-8** | **Voice-first interview experience** | Speaking is the primary interaction for interviews; transcripts and text are support, not the main path. | **IMPLEMENTED (code-level)** — microphone capture, STT (4 engines), TTS (5 engines), realtime WebSocket interview, audio waveform. No end-to-end audio session was run in the audit, so this rests on code reading plus a healthy `/health`, not a live interview. |
| **PP-9** | **Complete long-term engineering and career development vision** | The platform spans practice, interviews, company intelligence, academies, career intelligence, and administration — not only interview drills. | **PLANNED** — implementation covers practice, interviews and progress only. |

---

## 3. Module catalogue — 12 modules (APPROVED)

The module list is approved. Module *purpose statements* below are minimal restatements of the approved names; detailed feature specifications are **not** approved and are marked accordingly. Four modules form the first release; the rest are planned or deferred.

| # | Module | Purpose (approved in scope) | Verified foundation in the existing app | Status | Release |
|---|---|---|---|---|---|
| **1** | **Today** | The daily entry point: what to do now, across modules. | Nothing dedicated. `/dashboard` has an overview tab plus a *computed* daily quest and due-review strip (`practice.py:614`) — data a Today module could use, not the module. | FOUNDATION EXISTS | First release (dashboard reframed) |
| **2** | **AI Coach** | Conversational coaching that grills and teaches, per answer and per session. | `assessor.py` rubric + follow-up grilling; practice chat tutor; answer analysis; study sections. No cross-session memory, no coaching plan, no recommendation lifecycle. | PARTIALLY IMPLEMENTED | First release |
| **3** | **Engineering Lab** | Hands-on engineering practice — DSA first, then coding/engineering problems — with verified feedback and retention. | Python-only code submission with **LLM-only grading**, XP, mastery, fixed review dates, submission history. No execution, no tests, no problem payload, no lab surface. | FOUNDATION EXISTS | First release — designed in [`dsa-engineering-lab-mvp.md`](./dsa-engineering-lab-mvp.md) |
| **4** | **Interview Studio** | Realtime voice mock interviews with assessment and reports. | WebSocket interview engine, STT/TTS, 100-point rubric, follow-up mode, session reports, FAANG readiness panel, PDF export, session list. **Verification is code-level plus build/boot only — no end-to-end audio interview was run in the audit.** | IMPLEMENTED | First release |
| **5** | **Company Intelligence** | Company-specific preparation and research. | Company tags on questions + `/questions/companies` aggregation; company filter for sessions. No research capability. | FOUNDATION EXISTS | Later phase |
| **6** | **Learning Academy** | Structured courses/curricula for engineering topics. | Seven AI study sections per question, MCQ quizzes, concept deep-dive; no courses, curricula, or progress paths. | FOUNDATION EXISTS | Later phase |
| **7** | **Leadership Academy** | Leadership, behavioural and business skill development. | Behavioural/leadership questions in the bank and the interview rubric; no leadership curriculum. | PLANNED | Later phase |
| **8** | **Progress & Growth Intelligence** | Evidence-based readiness, gaps and trends. | `/stats`, `/mastery`, session analysis, FAANG readiness report, radar chart, XP/streak; no trend history, no Lab metrics, mastery blends two incompatible scales. | PARTIALLY IMPLEMENTED | First release |
| **9** | **Career Intelligence** | Career-path planning and progression support. | Resume text extraction + question generation (`resume.py`), which serves question generation rather than career modelling. No career-path capability. | DEFERRED | Deferred |
| **10** | **Resource & Knowledge Library** | Curated reference material and knowledge base. | A 73-question bank and per-question AI explanations; that is content for other modules, not a library. | DEFERRED | Deferred |
| **11** | **Gamification & Motivation Engine** | XP, levels, streaks, quests, achievements as a coherent system. | XP, level, streak, due-review queue, quest computation, Nova encouragement lines. Achievements persist as an empty array; quests are not scheduled; XP is farmable. | PARTIALLY IMPLEMENTED | Cross-cutting, from first release |
| **12** | **Administration & Personalization** | Configuration, personalization, and (future) user administration. | `/settings` provider configuration, model picker, `/health`, `/models`; single-user only; no admin surface, no accounts. | PARTIALLY IMPLEMENTED | Cross-cutting, from first release |

**First-release scope (APPROVED):** modules **2, 3, 4, 8**, supported by **1** and the shared mechanics of **11** and **12**. Modules **5, 6, 7** are planned for later phases; **9, 10** are deferred. Detailed scope for every module outside the first release is unapproved and must not be built from this document.

---

## 4. AI agent catalogue — 8 agents (APPROVED)

Agent names and their functional domain are approved. Persona, memory model, tool access, cost limits and evaluation criteria are **not** specified → **OD-3**. Every agent must obey PP-5 (user-controlled recommendations) and the architecture's provider seam (`services/llm.py`), which keeps the provider replaceable.

| # | Agent | Serves | Verified foundation | Status |
|---|---|---|---|---|
| **1** | **NextLevel Personal Coach** | Cross-module coaching, daily guidance | Nova encouragement text in `learning-state`; practice chat tutor | FOUNDATION EXISTS |
| **2** | **DSA & Computer Science Tutor** | Engineering Lab, Learning Academy | Study sections (hints/concepts/approach/sample answer/deep dive/quiz), answer analysis | PARTIALLY IMPLEMENTED |
| **3** | **Coding & Engineering Mentor** | Engineering Lab | Code-review prompt in `practice.py:submit-code` (**unverified grading — must be replaced by execution**) | FOUNDATION EXISTS |
| **4** | **System Design & Scalability Mentor** | Engineering Lab, Interview Studio | 21 system-design and 2 large-scale-system questions; rubric scoring and follow-ups | PARTIALLY IMPLEMENTED |
| **5** | **Interview Simulator & Assessor** | Interview Studio | `assessor.py` + the WebSocket interview engine — the most complete agent today | IMPLEMENTED |
| **6** | **Company Intelligence Researcher** | Company Intelligence | None; only company tags on questions | PLANNED |
| **7** | **Leadership & Business Coach** | Leadership Academy, Career Intelligence | Behavioural questions are scored by the existing rubric | PLANNED |
| **8** | **Learning Planner & Progress Analyst** | Today, Progress & Growth Intelligence | Session analysis, FAANG feedback, weak-topic selection, due-review queue | PARTIALLY IMPLEMENTED |

**Agent constraints (APPROVED):** an agent may explain and recommend; it may not fabricate a verdict, silently change a plan, or spend the user's provider credits without a user-initiated action. Agent output that claims correctness must be grounded in verified evidence (PP-3).

---

## 5. Learning cycle — APPROVED names and order

**APPROVED:** the seven-stage learning cycle, with these names in this order.

| # | Stage |
|---|---|
| **1** | **Discover** |
| **2** | **Understand** |
| **3** | **Practice** |
| **4** | **Apply** |
| **5** | **Simulate** |
| **6** | **Evaluate** |
| **7** | **Retain** |

**Not approved — OD-1:** entry and exit conditions, completion criteria, unlock mechanics, evidence per stage, gating thresholds, effects of assistance on credit, remediation rules, review intervals and decay, stage-level UX, and whether mastery is a stage or a separate model. A concrete design proposal covering all of these is in [`stage-progression.md`](./stage-progression.md); it is **not approved**, and implementation must not adopt it before OD-1 closes.

No stage is implemented, displayed, or enforced anywhere today. The existing product has ad-hoc mechanics — study sections, three-tier hints, rubric scoring, follow-up probing, review dates, XP — that the proposed design draws evidence from. [`learning-methodology.md`](./learning-methodology.md) records the approved names and nothing more.

---

## 6. Experience requirements — APPROVED

| ID | Requirement | State |
|---|---|---|
| **PP-6** | Hybrid light/dark themes, both first-class | NOT IMPLEMENTED (dark-only today) |
| **PP-7** | Premium, immersive, responsive UI; shadcn/ui primitives; Motion for React used with intent | PARTIALLY IMPLEMENTED — token system exists, primitives hand-rolled |
| **PP-8** | Voice-first interviews | IMPLEMENTED |
| **PP-2** | Progressive hints with recorded assistance | PARTIALLY IMPLEMENTED |
| **PP-4** | Deep but meaningful gamification | PARTIALLY IMPLEMENTED, with integrity gaps |
| **PP-5** | User-control over AI recommendations | PARTIALLY IMPLEMENTED |

Accessibility, performance budgets, and mobile-specific requirements are **not** approved; treat any such claim as unapproved and raise it as an open decision rather than inventing thresholds.

---

## 7. Technical decisions — APPROVED (current)

These mirror the architecture decision log; the log is authoritative for rationale and consequences.

Decisions are labelled **T1–T10** here for stable traceability; the architecture document's log (D1–D9) carries the same decisions with fuller rationale and is authoritative for consequences. Neither list may change without the other.

| # | Decision | Status | Architecture log |
|---|---|---|---|
| **T1** | The existing application evolves into NextLevel; no rebuild. | APPROVED | D1 |
| **T2** | Next.js + React + TypeScript for the application. | APPROVED — Next 15.1.0, React 19.2.7, TS 5.9.3 | architecture §3.1 (inherited stack) |
| **T3** | Tailwind CSS + shadcn/ui + Motion for React for the interface. | APPROVED — Tailwind 3.4.19 present; shadcn/ui and Motion not yet installed | (planned, architecture §9) |
| **T4** | Python FastAPI for AI and coding services. | APPROVED — FastAPI 0.115.0, Python 3.11 venv | architecture §3.2 (inherited stack) |
| **T5** | **SQLite is the current primary database.** | APPROVED — ten tables, single user | D2 |
| **T6** | **PostgreSQL and Supabase are deferred.** | APPROVED (deferred, not rejected) | D2, D3 |
| **T7** | **Vercel is preferred for the frontend only.** | APPROVED | D4 |
| **T8** | **FastAPI needs a persistent-disk environment.** | APPROVED — serverless hosting cannot host the service | D4 |
| **T9** | **Free-tier-first infrastructure.** | APPROVED — no paid provisioning without explicit approval | D7 |
| **T10** | **AI provider remains replaceable.** | APPROVED — one provider seam (`services/llm.py`); model ids are configuration, not architecture | D8 |

---

## 8. Data, privacy and evidence

- **APPROVED:** the database is local, one file, and never committed to Git (architecture D6). Session history and attempts are the user's evidence and are not deleted as a side effect of UI actions.
- **IMPLEMENTED:** no authentication, no user accounts, single profile row `id = 1`. Any hosted exposure requires identity before data routes are reachable.
- **UNRESOLVED — OD-5:** retention policy for submissions (how long code and test output are kept, and whether users can purge them).
- **UNRESOLVED — OD-6:** identity timing — when accounts become a requirement, and whether Supabase auth is reconsidered at that point.

---

## 9. Open decisions (consolidated, single source of truth)

| ID | Decision needed | Blocks | Notes |
|---|---|---|---|
| **OD-1** | **Approve the stage progression rules** — entry/exit conditions, completion criteria, unlock mechanics, evidence per stage, thresholds, remedies, review intervals | PP-1, Learning Academy, Today, Progress | Names and order APPROVED; full design proposal in [`stage-progression.md`](./stage-progression.md) with acceptance criteria in its §13, awaiting approval |
| **OD-2** | Code execution isolation model (process isolation vs containerised worker vs hosted judge) | Engineering Lab L1–L2, methodology S3 | Comparison, measured macOS evidence, costs and a recommendation in [`code-execution-isolation.md`](./code-execution-isolation.md); **owner decision pending** |
| **OD-3** | Agent specification: persona, memory, tools, cost ceiling, evaluation | All 8 agents beyond current prompts | Determines prompting, storage, and guardrails |
| **OD-4** | Problem bank source and licensing (author vs licensed set) | Engineering Lab L0 | Legal/attribution implications |
| **OD-5** | Submission and transcript retention policy | Engineering Lab, data model | Privacy + growth of the local DB |
| **OD-6** | Identity timing and Postgres/Supabase reconsideration | Admin module, hosting | Deferred by D6 today |
| **OD-7** | Free-tier provider allowlist and per-user cost limits | Agents, hosting | Free-tier-first (D9) needs concrete budgets |
| **OD-8** | Light/dark default and whether the current dark palette is the light-theme base | PP-6 | Tokens exist; strategy not chosen |
| **OD-9** | Test-case design conventions (sample vs hidden counts, float tolerance, partial credit weights) | Engineering Lab L0 | Proposed defaults exist in the Lab doc, unapproved |
| **OD-10** | XP economy values and achievement definitions | PP-4 | Only 115 XP exists on the books — cheapest time to recalibrate |
| **OD-11** | What counts as hint use (concept-section open vs explicit reveal) | PP-2, Engineering Lab | Determines hint counting, penalties, and how mastery claims unaided ability |
| **OD-12** | Handling of the 73 legacy question-bank rows tagged `DSA` that are prose/design questions | Engineering Lab taxonomy | Leave as conceptual, or author coding twins |

---

## 10. Phase map — PROPOSED sequencing (not an approved commitment)

Ordering is proposed to keep each phase independently shippable; only Phase 1 is complete.

| Phase | Focus | State |
|---|---|---|
| **1** | Baseline: preserve work, green build, audit, documentation of record | **COMPLETE** (docs reconciliation in this step) |
| **2** | Foundation: API contract + shadcn/ui + Motion + shell migration | Proposed next |
| **3** | Engineering Lab MVP (modules 3, 8 contribution, gamification integrity) | Designed, not built |
| **4** | Interview Studio depth + AI Coach memory (modules 2, 4) | Planned |
| **5** | Today, Company Intelligence, Learning Academy (modules 1, 5, 6) | Planned |
| **6** | Leadership Academy, Career Intelligence, Library, Administration (modules 7, 9, 10, 12) | Planned / deferred |

---

## 11. Traceability

- **Principles:** PP-1 … PP-9 (§2, §6).
- **Modules:** 12 modules (§3), four in the first release.
- **Agents:** 8 agents (§4).
- **Decisions:** T1 … T10 (§7), mapped to the architecture log D1–D9.
- **Open decisions:** OD-1 … OD-12 (§9).
- **Implementation detail:** architecture document (§3 inventory, §5 boundaries, §7 contract) and the Lab design document (L0–L7).

Any new requirement must be added here with an ID and a status before it is built. Any document that contradicts this one is out of date and must be corrected in the same change.

---

## 12. Change control

1. Add approvals as new rows/tables; do not rewrite history to make a past decision look different.
2. Moving an item from PLANNED to IMPLEMENTED requires verified evidence (a check that was run), not the existence of files.
3. An UNRESOLVED item may not be resolved implicitly by code. It resolves only by an explicit owner decision recorded in §9 and mirrored into the architecture log.
4. If a document and the code disagree, state which is wrong in the commit message that fixes it.
