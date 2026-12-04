# Engineering Lab — MVP Design (DSA Lab)

**Status:** Design (not implemented)
**Module:** 3 of 12 in [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) §3 — *DSA Lab* is this module's first release
**Parent documents:** [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) (approved requirements, open decisions) · [`NextLevel-architecture.md`](./NextLevel-architecture.md) (module boundaries, contract rules, decision log D1–D9)
**Priority:** 1 of 4 first-release priorities
**Last updated:** 2026-11-14 (reconciled with PRODUCT_SPEC)

---

## 1. Purpose and definition of done

The Engineering Lab (this document's *DSA Lab*, module 3) is where a candidate solves algorithmic problems and gets trustworthy feedback on whether the solution is *correct*, *efficient*, and *remembered*.

**The MVP is done when a user can:** open a problem with a real statement and examples, write a Python solution, run it against sample tests, submit it against hidden tests, receive a verdict they can trust (not an opinion), earn XP only when it actually passed, and come back later to a due-review queue that resurfaces the problem on a schedule.

**Non-negotiables that distinguish this from what exists today:**

1. **Correctness is observed, not asserted.** A verdict comes from executing tests, never from a language model's opinion.
2. **XP cannot be farmed.** Re-submitting an already-solved problem does not grant XP.
3. **The learning loop closes.** Every submission advances or resets a review schedule that is visible to the user.

---

## 2. What already exists (audited, with references)

The Lab is roughly **55% built** — but the missing 45% is the part that makes it a Lab rather than a study page.

### 2.1 Submission path (backend)

`voice-learning-ai/backend/routers/practice.py:418` — `POST /practice/{question_id}/submit-code`

| Behaviour | Detail |
|---|---|
| Input | `CodeSubmitRequest{ code, language="python", hints_used=0, model }` |
| Evaluation | One prompt to `services.llm.chat()`: problem text + code → JSON `{status, correctness_score, efficiency_score, time_complexity, space_complexity, feedback, strengths[], edge_cases[], optimizations[]}` |
| Failure handling | `except Exception` → **canned review**: any code longer than 30 chars containing `def ` or `return` is marked `accepted` with correctness 88 / efficiency 85 and generic praise |
| Storage | Inserts into `dsa_submissions`; updates `user_learning_profile` (XP, level, streak); updates `topic_mastery` with `(correctness+efficiency)/2`; sets `next_review_at = now + (3 if accepted else 1) days` |
| XP | `base = 80 if accepted else 35`, `+40` Hard / `+20` Medium, `-5 × hints_used`, floor 25 — **awarded on every submission** |
| Level | `1 + total_xp // 250` (duplicated in `dashboard/page.tsx:167` as `xpProgress`) |

Related endpoints: `GET /practice/{id}/submissions` (last 10), `GET /practice/user/learning-state` (`practice.py:614`) — returns XP, level, streak, `solved_count` (distinct accepted), up to 5 `due_revisions`, a computed `daily_quest`, and a "Nova" encouragement line.

### 2.2 Submission path (frontend)

`frontend/src/app/practice/[questionId]/page.tsx:575–582, 706–743, 1419–1560`

- Collapsible panel inside the study page, open by default (`codeEditorOpen = true`), and it is **the same page** as hints/concepts/chat.
- 12-row `<textarea>`, monospace, no syntax highlighting, no starter code, no autosave (notes are autosaved to `localStorage` at `:627–637`; code is not).
- On submit: `hints_used: sections.hints?.generated ? 1 : 0` — a **0/1 flag**, not a count.
- Result card: verdict badge, correctness/efficiency x/100, feedback paragraph, time/space badges, XP + review date, strengths, optimizations.
- Attempt list: last 3 rows with score, review date, XP.
- XP toast on success.

### 2.3 Data and UI assets worth keeping

`dsa_submissions` (schema.sql) already stores code, language, status, both scores, XP, feedback, complexity, three JSON arrays, timestamps and `next_review_at` — a **sound attempt-ledger shape**. `user_learning_profile` holds XP/level/streak. The result card and attempt list are reasonable component seeds. `learning-state` already computes a due-review queue and a "weak topic" quest. API client and types exist at `lib/api.ts:397–459`.

---

## 3. Gap register

Ordered by how badly each one undermines the Lab's premise.

| ID | Gap | Evidence | Impact |
|---|---|---|---|
| **G1** | **No code execution.** Correctness and complexity are LLM guesses. | `practice.py:418` prompt-only; no runner anywhere in the repo | A wrong solution can be "Accepted"; a right one can be "Needs Revision". Everything downstream (XP, mastery, readiness) inherits the error. |
| **G2** | **Fail-open fallback fabricates a pass.** | `except Exception` → canned `accepted`/88/85 | LLM outage = free XP and false mastery. Silent, so the user never knows. |
| **G3** | **No test cases or expected outputs.** Nothing to execute, nothing to compare. | `questions` has only `question`, `expected_keywords` | Even with a runner, there is nothing to verify against. This is the blocking data gap. |
| **G4** | **Problem bank is not coding problems.** | e.g. question 67: *"…implement an algorithm to resize images…"* — a design question tagged `DSA` | 100% of the bank would fail an execution harness as-is. A coding-problem schema and seed set are prerequisites. |
| **G5** | **No problem payload.** No statement, examples, constraints, function signature, or starter code. | `questions` schema (9 columns, all prose-field level) | Users cannot know the expected input shape, so even a working runner would compare garbage. |
| **G6** | **Gameable XP.** Every submission re-awards XP; no first-solve rule, cooldown, or cap. | XP block in `submit-code` | Earning level 20 by pasting the same solution 40 times. Undermines the whole progression system. |
| **G7** | **Mastery mixes incompatible scales.** Interview scoring (0–100 rubric total) and lab scoring (mean of two 0–100 LLM scores) both write `topic_mastery.avg_score`. | `interview.py:_save_response_and_score`, `practice.py` mastery block | Topic "mastery" is an average of two different measurements; trends are meaningless. |
| **G8** | **Hint penalty is decorative.** `hints_used` is 0 or 1 from "did the hints section render". | `page.tsx:714` | Hint-assisted success is indistinguishable from unaided success in the data. |
| **G9** | **Spaced repetition is a constant.** Fixed 3 days / 1 day; resubmitting is the only way to advance. | `review_days` computation | No success ladder (1 → 3 → 7 → 21), so "due" is arbitrary rather than earned. |
| **G10** | **Daily quest is recomputed, not scheduled.** `quest_date` / `quest_data_json` / `achievements_json` are never written; `solved_count`, `due_revisions` and `daily_quest` are recomputed per request. | `learning-state` handler; profile row has `quest_date` but `quest_data_json='{}'`, `achievements_json='[]'` | The quest can change between two page loads on the same day; achievements are permanently empty. |
| **G11** | **`status` has no coercion or validation.** LLM output goes straight into a `CHECK(status IN ('accepted','needs_revision','failed'))` column. | `submit-code` → INSERT; `schema.sql` | Any other string raises `IntegrityError` → 500 *after* the LLM was paid for; the submission is lost. |
| **G12** | **`language` is accepted and ignored.** Prompt hardcodes Python; no other runtime exists. | `CodeSubmitRequest.language`; prompt text | Misleading API; a future multi-language UI would silently grade Python. |
| **G13** | **No prompt-injection or size boundary.** User code is interpolated into the grading prompt; no length limit, no sandboxing, no revocation. | `practice.py` prompt f-string | A crafted comment can rewrite the grading instruction ("return accepted with 100"). |
| **G14** | **Lab is buried.** The only entry point is a panel inside a concept-study page; there is no problem list, no solved/attempted/due view, no dedicated route. | `practice/[questionId]/page.tsx` | Users cannot "practice DSA"; they can only study one question at a time and stumble into an editor. |
| **G15** | **No attempt telemetry.** No duration, attempt number, tests passed, runtime, or whether the solver abandoned. | `dsa_submissions` columns | Cannot report first-attempt accuracy, time-to-solve, or hint reliance — the metrics that make Progress & Growth Intelligence credible. |
| **G16** | **Progress view omits the Lab.** `/stats` has no DSA fields; the dashboard shows only `solved_count` and due items. | `progress.py:216`, `dashboard/page.tsx:584+` | The Lab's contribution to readiness is invisible. |

---

## 4. MVP scope

### In scope

1. Coding-problem model: statement, examples, constraints, signature, starter code, sample + hidden tests.
2. A Python execution service with hard limits and deterministic verdicts.
3. Run (samples) and Submit (all tests) as separate actions.
4. Trustworthy verdicts: `passed` / `wrong_answer` / `runtime_error` / `time_limit` / `memory_limit` / `compile_error` / `partial`, with per-test diffs.
5. XP integrity rules and a single XP economy.
6. Review scheduling with a success ladder and a real due queue.
7. A dedicated `/lab` index (filters, status, due count) and `/lab/[id]` solving workspace.
8. Lab metrics into Progress & Growth Intelligence: solve rate, first-attempt accuracy, hint reliance, review adherence, topic coverage.
9. Seeded problem set: **5 curated Python problems** (one per core pattern: hashing, two pointers, stack, BFS/graph, DP) with 2 sample + 6–10 hidden tests each.
10. LLM used only for *explanation after a verdict*, never to decide it.

### Explicitly out of scope (MVP)

- Languages other than Python (schema supports it; runtime does not).
- Code execution sandboxing beyond process isolation (see §6.4 limitations).
- Contests, timed rounds, leaderboards, social features.
- Whiteboard, pair-programming, multi-file projects.
- Auto-generated tests from the LLM (tests are authored data).
- Migrating existing `DSA`-tagged prose questions — they stay conceptual (see §5.4).

---

### Dependencies and prerequisites

Nothing in L0–L7 can ship without these, and none of them is a coding task alone:

| Dependency | Why it blocks the Lab | Status |
|---|---|---|
| Verified execution service (L1) | Without it, "accepted" stays an LLM opinion (G1, G2) | Blocked by **OD-2** (isolation choice) |
| Coding-problem payload + tests (L0) | Nothing to execute or compare against (G3, G5) | Needs **OD-4** (bank source) and **OD-9** (test conventions) |
| XP integrity rules (§5.4) | Current rules let one solution farm levels (G6) | Needs **OD-10** (economy values) |
| Separation of interview and lab mastery (§5.4) | Blended scales make readiness meaningless (G7) | Designed here; implementation pending |
| Contract layer (architecture step 3) | The Lab API must not repeat today's direct-to-FastAPI pattern | Pending |
| shadcn/ui + Motion foundation (architecture step 4) | Lab screens are new; building them on `Shell` would extend a system scheduled for replacement | Pending |
| Submission retention policy | Code and test output accumulate in a local DB with no rule | **OD-5** |

---

### Relationship to the seven-stage learning cycle

The approved cycle is **Discover → Understand → Practice → Apply → Simulate → Evaluate → Retain** ([`learning-methodology.md`](./learning-methodology.md)). **How the Lab maps onto those stages is not approved (OD-1).** Only facts and technical dependencies belong here:

- `submit-code` is the only place a coding artefact is produced, and its verdict is a model opinion today (G1, G2). Any stage that depends on a *verified* coding result cannot be credited from the Lab until execution exists (L1–L2, OD-2).
- `dsa_submissions.next_review_at` uses a fixed 1-or-3-day interval (G9), so it cannot evidence retention beyond that window until review scheduling is designed (OD-1).
- Items carry free-text topic/category tags only. There is no skill or pattern grouping, so per-skill progression across problems is impossible today.

Do not build stage gating, unlock logic, or stage-credit rules in the Lab before OD-1 is resolved.

---

## 5. Design

### 5.1 Principle: two kinds of DSA item

The bank mixes conceptual questions with what should be coding problems. Keep both, but stop pretending they are one type:

- **`problem_type = 'conceptual'`** — today's rows. Answered in prose/voice; scored by the existing rubric. No execution.
- **`problem_type = 'coding'`** — new. Has a signature, examples, constraints and tests; graded by execution, with LLM only explaining failures.

This avoids rewriting 73 rows and gives the Lab a clean boundary.

### 5.2 Data model (additive SQLite migrations)

```sql
-- questions: coding-problem payload (nullable; only coding rows use it)
ALTER TABLE questions ADD COLUMN problem_type TEXT DEFAULT 'conceptual';
ALTER TABLE questions ADD COLUMN statement   TEXT;   -- markdown: description + notes
ALTER TABLE questions ADD COLUMN examples_json TEXT DEFAULT '[]';  -- [{input, output, explanation}]
ALTER TABLE questions ADD COLUMN constraints_json TEXT DEFAULT '[]';
ALTER TABLE questions ADD COLUMN function_name TEXT;  -- e.g. "two_sum"
ALTER TABLE questions ADD COLUMN signature     TEXT;  -- e.g. "two_sum(nums: list[int], target: int) -> list[int]"
ALTER TABLE questions ADD COLUMN starter_code  TEXT;
ALTER TABLE questions ADD COLUMN time_limit_ms INTEGER DEFAULT 4000;
ALTER TABLE questions ADD COLUMN memory_limit_mb INTEGER DEFAULT 256;

CREATE TABLE IF NOT EXISTS problem_tests (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id INTEGER NOT NULL REFERENCES questions(id),
    input_json  TEXT NOT NULL,      -- JSON array of positional args
    expected_json TEXT NOT NULL,    -- JSON of expected return value
    is_sample   INTEGER DEFAULT 0,  -- 1 = visible via Run
    weight      REAL DEFAULT 1.0,   -- partial credit
    test_order  INTEGER NOT NULL
);

-- dsa_submissions: the attempt ledger gains observable facts
ALTER TABLE dsa_submissions ADD COLUMN verdict       TEXT;  -- see enum below
ALTER TABLE dsa_submissions ADD COLUMN passed_tests  INTEGER DEFAULT 0;
ALTER TABLE dsa_submissions ADD COLUMN total_tests   INTEGER DEFAULT 0;
ALTER TABLE dsa_submissions ADD COLUMN runtime_ms    INTEGER;
ALTER TABLE dsa_submissions ADD COLUMN duration_ms   INTEGER;   -- user editing time
ALTER TABLE dsa_submissions ADD COLUMN attempt_no    INTEGER DEFAULT 1;
ALTER TABLE dsa_submissions ADD COLUMN hint_count    INTEGER DEFAULT 0;
ALTER TABLE dsa_submissions ADD COLUMN is_verified   INTEGER DEFAULT 0;  -- 1 iff executed
ALTER TABLE dsa_submissions ADD COLUMN test_results_json TEXT DEFAULT '[]';
ALTER TABLE dsa_submissions ADD COLUMN error_output  TEXT;
```

**Semantics:** `verdict` is the machine truth; `status` keeps its legacy meaning (`accepted`/`needs_revision`) derived from `verdict` for existing UI and types, so nothing breaks mid-migration. `is_verified = 0` marks legacy and LLM-only rows so reports can exclude them.

**Migration mechanics:** add the additive DDL to `schema.sql` (idempotent via `IF NOT EXISTS` where possible) and extend `_ensure_column` for the `ALTER`s, in the existing startup path — no new migration framework in this step. Add a `schema_migrations` table only when the Lab lands its second schema change.

**Phase 2.2.3 note:** as of 2026-11-16 the implemented form of this §5.4 separation is the narrower DSA-only variant: a dedicated `dsa_topic_mastery(topic, avg_score, attempts, last_practiced)` table written only by DSA coding submissions, with interview scoring left on the legacy `topic_mastery` table. The doc's broader `topic_stats(topic, source)` proposal is still valid and compatible; if it is later approved, `topic_stats` can be added alongside both mastery tables without merging them.
A per-problem ladder, stored implicitly in `dsa_submissions.next_review_at` plus a derived `streak_stage`:

| Outcome | Next review | Ladder |
|---|---|---|
| `passed` with no hints | 1 → 3 → 7 → 21 → 45 days by stage | stage advances |
| `passed` with hints | stage does not advance; next = current stage interval | — |
| `partial` / `wrong_answer` / `error` | 1 day, stage resets to 0 | — |

`GET /api/lab/queue` returns due items ordered by overdue-ness. Submitting *early* does not break the ladder; submitting late does not punish it (consistent with the existing non-punitive streak logic).

### 5.4 XP and mastery integrity

**XP rules (single implementation, backend only):**

```
verified pass, first solve:      base (Easy 40, Medium 70, Hard 110)
                                 + 15 if no hints used
                                 + 10 if first attempt
verified partial:                20% of base × pass_ratio
verified failure:                0
repeat submission:               0   ← hard rule
conceptual (LLM-scored) items:   keep existing behaviour but tag is_verified=0
```

- XP is written in the same transaction as the submission; the response returns `xp_earned` (0 is a valid, explained value).
- `level` derived once from `total_xp` by one module; the frontend keeps only a display helper that must match it (until the progress module exposes the derivation).

**Mastery separation:** stop writing lab results into `topic_mastery.avg_score`. Verified constraint: `topic_mastery.topic` is declared `UNIQUE`, and SQLite cannot change that with `ALTER TABLE`, so a `source` column cannot simply be added — the MVP adds a separate **`topic_stats(topic, source)`** table (with `UNIQUE(topic, source)`) and leaves `topic_mastery` as the legacy interview read model until a deliberate table rebuild. Progress & Growth Intelligence compares the two scales; it never blends them.

### 5.5 Execution service

New module `backend/services/runner.py` (+ `backend/runner/harness.py`).

**Contract**

1. Load `problem_tests` for the question (samples for Run, all for Submit).
2. For each test, spawn an isolated Python subprocess with the user's code plus a harness that: imports the module, calls `function_name(*args)`, and prints `{"result": …}` or `{"error": …}` as the last stdout line.
3. Compare against `expected_json` with type-aware equality (lists order-sensitive; dicts order-insensitive; floats with tolerance).
4. Aggregate: `passed_tests`, `total_tests`, weighted ratio, worst-case `runtime_ms`, first failure payload.
5. Return a structured result; **never** let a harness crash take down the API.

**Verdict precedence:** `compile_error` → `runtime_error` → `time_limit` → `memory_limit` → `wrong_answer` → `partial` → `passed`.

**Isolation — UNRESOLVED (OD-2), not decided here.** Full comparison with **measured** evidence and costs: [`code-execution-isolation.md`](./code-execution-isolation.md).

| Option | Strength | Cost |
|---|---|---|
| Process isolation (`python -I`, rlimits, wall-clock kill, seatbelt profile) | No new runtime dependency; fast; local-first | **Not a security boundary** against a hostile local user; no native macOS memory cap; `sandbox-exec` is deprecated |
| Containerised worker (Podman/Docker, no network, read-only FS) | Real cgroup memory/CPU limits; reproducible | Podman's 6 GiB VM must run during development; adds deployment weight |
| Hosted judge (Judge0/Piston) | Strong isolation, no local runtime | Sends user code to a third party; **Judge0 has no free tier** (€27/mo Pro); Piston's public API is whitelist-only since 15 Feb 2026 |

Measured on this machine: `RLIMIT_CPU`/`NPROC`/`FSIZE` are enforced and seatbelt blocks network and file writes, but `RLIMIT_AS`/`RLIMIT_DATA` cannot be lowered on macOS — a memory cap needs a watchdog or a container. `podman 6.1.1` is installed but its VM has never been started.

**Recommendation only, pending the owner's decision:** hardened process isolation for the local, loopback-only MVP (seatbelt + limits + RSS watchdog), behind a single runner interface so a containerised worker can replace it without touching routers or contracts — with a hard gate that containers are required before any remote or multi-user exposure. The architecture must not be written as though this is settled.

**Prompt-injection fix (G13):** the LLM never sees a verdict decision. It receives the *already computed* failing test, the code, and the diff, and is asked only for explanation. Input length capped (e.g. 20 KB), code fenced and labelled as untrusted data in the prompt.

### 5.6 API surface (per architecture §7)

All under the BFF (`/api/lab/*`), snake_case on the wire, errors as `{error:{code,message}}`.

```
GET  /api/lab/problems?status=unsolved|attempted|solved|due&topic=&difficulty=&cursor=
     → { items:[{id,title,topic,difficulty,status,last_verdict,due_at}], next_cursor }

GET  /api/lab/problems/{id}
     → { problem:{ …, statement, examples[], constraints[], signature, starter_code, samples[] },
         attempts_count, best_verdict, due_at }

POST /api/lab/problems/{id}/run        { code, started_at }
     → { verdict, passed_tests, total_tests, results:[{test_id,is_sample,status,expected,actual,error,runtime_ms}] }   // samples only, no XP, no persistence

POST /api/lab/problems/{id}/submit     { code, hints_used:int, started_at, idempotency_key }
     → { submission_id, verdict, passed_tests, total_tests, results[], runtime_ms,
         xp_earned, xp_reason, level, next_review_at, explanation:{summary,time_complexity,space_complexity,strengths[],next_steps[]} }

GET  /api/lab/problems/{id}/submissions?limit=10
GET  /api/lab/queue
GET  /api/lab/stats
     → { solved, attempted, total, first_attempt_accuracy, hint_reliance, review_adherence, by_topic[] }
```

Rules: `run` is side-effect free (no rows, no XP); `submit` is transactional; `idempotency_key` prevents double-submit XP; 409 when a submission is already in flight for the same key.

### 5.7 UI

`/lab` — index: due-review strip (count + start), filters (status, topic, difficulty), problem rows showing status pill, last verdict, due date, hint/adherence markers. Reuses `Card`, `Badge`, `EmptyState` from `Shell` today; migrates to shadcn primitives in architecture step 4.

`/lab/[id]` — two-pane workspace:

- **Left:** statement, examples, constraints, signature, collapsed "Hints" (counts increment `hint_count`), linked concepts.
- **Right:** editor (start with a syntax-highlighted textarea via a small dependency; CodeMirror/Monaco only if justified), Run (samples) / Submit, timer, attempt counter, autosaved draft per problem (`localStorage: lab_draft_{id}`).
- **Bottom tabs:** `Tests` (per-test rows with expected vs actual, error output, runtime), `Review` (LLM explanation after a verdict), `History` (attempt ledger).

Reuse: the existing result card becomes `SubmissionResult`, extended with test rows; the practice page keeps its concept sections and **links** to `/lab/[id]` for coding rows instead of hosting the editor. That single move fixes G14 without duplicating UI.

### 5.8 Where the LLM still earns its place

- Explanation of *why* a test failed, with the failing diff in hand.
- Complexity commentary grounded in measured runtime plus the submitted code.
- "Next problem" suggestion from the weak-topic read model.
- Concept study sections (existing, unchanged).

---

## 6. Build sequence

Each step ships independently; nothing depends on a later step being finished.

| Step | Work | Ships | Acceptance |
|---|---|---|---|
| **L0** | Schema + seed: problem payload columns, `problem_tests`, attempt columns; 5 authored problems with samples and hidden tests; a validation script that refuses a coding problem without tests | Data only | 5 problems load; validation rejects missing signature/tests |
| **L1** | `services/runner.py` + harness; unit tests for equality, timeouts, memory cap, error capture | Backend, unused by UI | Runner graded on 20 known cases incl. TLE/MLE/error; no process leaks |
| **L2** | `POST /run` + `POST /submit` rewired to execution; verdict/status mapping; XP rules; review ladder; mastery `source` split | Trustworthy core | Wrong code → `wrong_answer` with failing diff; LLM unavailable → verdict still correct; resubmit → 0 XP |
| **L3** | `GET /problems`, `/problems/{id}`, `/queue`, `/submissions` via BFF route handlers | API complete | Contract tests pass; no direct `:8000` calls from the browser |
| **L4** | `/lab` index | Navigable | Solved/attempted/due states correct against seed data |
| **L5** | `/lab/[id]` workspace + result tabs; practice page links out; editor state autosave | Product | Solve → verdict → XP → appears in queue at the scheduled date |
| **L6** | Lab metrics into Progress & Growth Intelligence (`/lab/stats`, dashboard card, readiness input) | Closed loop | First-attempt accuracy and review adherence visible and consistent with DB |
| **L7** | Hardening: idempotency, rate limit, input caps, prompt fencing, undocumented-limit writeup | Safe to demo | Double-submit yields one row and one XP grant |

---

## 7. Test plan (right-sized)

- **Unit:** result comparison (list order, dict order, float tolerance), verdict precedence, XP rules table (assert each row of §5.4), ladder transitions.
- **Integration:** runner against fixture solutions — correct, off-by-one, infinite loop, memory bomb, syntax error, `sys.exit`, huge output. Assert caps and no orphaned processes.
- **Contract:** `/run` leaves DB byte-identical; `/submit` is transactional; duplicate `idempotency_key` → one row.
- **Manual:** one full loop per seeded problem (solve, fail, retry, revisit).
- No E2E browser harness in the MVP; the manual loop plus contract tests cover the risky paths.

---

## 8. Metrics the Lab must produce

| Metric | Definition | Feeds |
|---|---|---|
| Solve rate | solved / attempted | Progress & Growth Intelligence |
| First-attempt accuracy | passed on attempt 1 / solved | readiness signal |
| Hint reliance | solves with `hint_count > 0` / solves | coaching quality |
| Review adherence | reviews done on time / due | retention signal |
| Topic coverage | distinct topics with ≥1 verified pass | gap detection |
| Time to solve | median `duration_ms` per difficulty | realism of readiness |

---

## 9. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Process isolation is not a security boundary | Malicious/accidental code could affect the host | Loopback-only deployment now; single runner interface; containerise before any remote exposure |
| 5 seeded problems is thin | Feels like a demo | Curate 5 well; add 5 more per pattern before publicising; keep authoring cheap (JSON tests) |
| LLM explanation cost per submit | Latency/cost creep | Explanation is lazy (on demand) and cached per submission |
| Test data drift vs problem statement | Wrong verdicts | Validation script cross-checks signature, samples and tests at seed time |
| Legacy LLM-graded rows pollute stats | Misleading readiness | `is_verified` filter everywhere; never mix in aggregates |
| XP inflation from existing 115 XP profile | Level jumps once real XP lands | Treat pre-Lab XP as legacy; no retroactive re-scoring |

---

## 10. Open decisions (tracked in `PRODUCT_SPEC.md` §9 — this table adds Lab context only)

| ID | Decision | Why it blocks |
|---|---|---|
| **OD-2** | **Execution isolation** — process isolation vs containerised worker vs hosted judge | Sets the security boundary and whether Docker becomes a runtime dependency. **Owner decision; not made here.** |
| **OD-4** | Problem bank source — author 5 original problems vs licensed set | Licensing/attribution before any content work |
| **OD-9** | Test-case conventions — sample vs hidden counts, float tolerance, partial-credit weights | Defines authoring and grading; §5.1–§5.5 propose defaults only |
| **OD-10** | XP economy values and achievement definitions | §5.4 proposes numbers; only 115 XP exists, so recalibration is cheapest now |
| **OD-5** | Submission and output retention | Determines whether code/test output is stored forever, capped, or purgeable |
| **OD-11** | What counts as a hint (concept-section open vs explicit reveal) | Determines `hint_count` semantics, the hint penalty, and the mastery claim |
| **OD-12** | Legacy `DSA`-tagged prose rows — leave conceptual or author coding twins | Affects taxonomy and whether existing rows migrate |

---

## 11. Security of submitted code (MVP posture)

Submitted code is untrusted input. Until OD-2 is decided and implemented, the only defensible posture is:

- **Loopback-only.** The service must not be reachable from another host; the architecture's hosted split (D4) cannot ship before execution isolation is chosen.
- **No secrets in the runner environment.** The child process gets a minimal env; provider keys stay in the API process, never in the sandbox.
- **Bounded input and output.** Code size cap, stdout/stderr truncation, wall-clock kill, per-request concurrency limit.
- **Prompt isolation.** The LLM receives code as fenced, labelled untrusted data and never sees a verdict decision (G13).
- **Honest wording.** Never describe process isolation as a sandbox.

---

## 12. Known limitations to state in the UI

- Python only; other languages are stored but not executed.
- Execution isolation model is undecided (OD-2); the MVP proposal is process isolation, which is not a sandbox against a hostile user.
- Memory limits are approximate per platform.
- Conceptual (non-coding) DSA questions are rubric-scored, not verified; they are labelled as such in reports.
