# NextLevel — Stage Progression Rules (OD-1 design proposal)

**Status:** PROPOSED — for owner approval. OD-1 stays open until accepted.
**Basis:** approved stage names and order — Discover → Understand → Practice → Apply → Simulate → Evaluate → Retain ([`learning-methodology.md`](./learning-methodology.md), spec §5)
**Parent documents:** [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) §5, §9 (OD-1) · [`dsa-engineering-lab-mvp.md`](./dsa-engineering-lab-mvp.md) · [`code-execution-isolation.md`](./code-execution-isolation.md)
**Last updated:** 2026-11-14

---

## 1. What this document decides, and what it does not

This is the design the owner asked for now that the stage *names* are fixed: entry conditions, exit conditions, unlock mechanics, and the evidence that credits each stage.

Everything here is a **proposal**. Nothing becomes product behaviour until OD-1 is approved, and no code may implement it before then. Numbers (thresholds, counts, intervals) are defaults chosen to be defensible and are listed for ratification in §12.

Two design commitments drive every rule below:

1. **Evidence must be persisted before a stage can be credited.** A stage that cannot be re-derived from stored events is not credited.
2. **The AI never decides a stage.** It may generate material, explain feedback, and suggest what to work on. Gates read deterministic evidence: quiz answers, executed test results, rubric scores, stored reflections, review outcomes.

---

## 2. Unit of progression

| Level | Definition | Role |
|---|---|---|
| **Item** | One question or problem | Produces evidence |
| **Skill** | A pattern/technique tag (e.g. `two-pointers`, `hash-map-lookup`) | The thing that progresses |
| **Topic** | Broad area (Arrays, Graphs) | Reporting rollup only |

**Rule:** stages are tracked **per skill**, and evidence comes from items tagged with that skill. Today items have free-text `topic`/`category` only, so a `skill` tag is a prerequisite (OD-1 dependency, §10).

An item contributes at most one credit per stage per learner; repeated attempts on the same item refine the record but do not multiply credit.

---

## 3. Evidence primitives

Every gate reads one of these. Each is a persisted, idempotent record with a source reference.

| ID | Primitive | Produced by | Requires |
|---|---|---|---|
| **E1** | `quiz_result` | Concept quiz per item | Client-side scoring persisted to the server (missing today) |
| **E2** | `attempt` | Spoken/written answer or code submission, with `assistance` level | Submission storage (exists for code, partial for answers) |
| **E3** | `verified_verdict` | Executed hidden tests | Execution service (missing — OD-2) |
| **E4** | `rubric_score` | Assessor scoring of an answer | Exists |
| **E5** | `explanation_eval` | Four-criterion evaluation of a teach-back explanation | Missing |
| **E6** | `followup_rounds` | Probe answers with understanding scores | Loop exists; rounds not persisted |
| **E7** | `reflection` | Learner-written gaps + next action | Missing |
| **E8** | `review_result` | Scheduled unaided re-attempt | Reuses E2/E3/E4 with a review flag |

**Assistance levels** (recorded on E2/E3/E4/E8):

| Level | Meaning |
|---|---|
| **A0** | Statement only |
| **A1** | Concept/mental-model sections or the quiz |
| **A2** | Hint tiers 1–2 |
| **A3** | Hint tier 3, approach outline, sample answer, or chat solution |

---

## 4. Entry, exit and evidence per stage

| Stage | Entry condition | Evidence required | Exit condition (proposed default) | Assistance rule |
|---|---|---|---|---|
| **1 Discover** | None — any item can start a skill | E1 attempt *or* a recorded concept-section view | One deliberate engagement action recorded | n/a |
| **2 Understand** | Stage 1 credited | E1 `quiz_result` | ≥ 3 of 4 correct | A1 allowed |
| **3 Practice** | Stage 2 credited | E2 `attempt` | One attempt recorded, any score, with assistance level | Any level |
| **4 Apply** | Stage 3 credited | E3 verified verdict, or E4 rubric score | Coding: **all hidden tests pass at A0**. Conceptual: **≥ 70/100 at A0** | A0 only |
| **5 Simulate** | Stage 4 credited | E6 or E3/E4 under simulated conditions | Interview Studio session on the skill: **rubric ≥ 75**, ≥ 1 follow-up round answered; *or* Lab timed run passing at A0 | A0 only |
| **6 Evaluate** | Stage 5 credited | E7 `reflection` (report read + 1 gap + 1 next action + 1 recommendation acknowledged) | Reflection persisted | n/a |
| **7 Retain** | Stage 6 credited | E8 review results | Pass reviews at **7 and 21 days**; **durable** at 45 | A0 only |

**Why these evidence choices:** they use mechanics that already exist where possible (rubric, follow-ups, review dates) and mark clearly where a mechanic must be built (quiz persistence, explanation evaluation, reflection, execution). Stage 6 deliberately gates on *reflection*, not on an AI judgement of the learner's self-assessment — otherwise the model decides whether the learner "evaluated" correctly.

---

## 5. Unlock mechanics

### 5.1 Sequencing

- **Linear within a skill:** stage *N* unlocks when stage *N−1* is credited for that skill.
- **Concurrent across skills:** a learner may be at Apply in `arrays` and Practice in `graphs`.
- **No global lock:** stages never gate the whole product, only the progression display and stage-specific activities.

### 5.2 Placement (test-out)

| Evidence presented | Credits | Does not credit |
|---|---|---|
| Verified pass at A0 on a skill's item | Stages 1–4 | 5, 6, 7 |
| Interview-condition rubric ≥ 75 | Stages 1–5 | 6, 7 |

Placement must be earned by the same evidence as the gate itself; there is no self-declared placement. Stages 6–7 always require their own evidence — that is the point of "Evaluate" and "Retain".

### 5.3 Failure and regression

| Situation | Effect |
|---|---|
| Stage 3 attempt scores poorly | Stage 3 still credited (an attempt is the evidence) |
| Apply fails (wrong answer, timeout, rubric < 70) | Stays at Practice; immediate retry allowed |
| Simulate fails | Stays at Apply; one retry hint surfaced |
| Evaluate reflection empty/incomplete | Stays at Simulate |
| Missed review in Retain | **No stage loss.** If 2× the scheduled interval is missed, the skill is marked *stale*; a refresher (short unaided re-attempt) clears it |
| Repeated Apply failures (≥ 2) | Coaching suggestion surfaced; no forced regression, no unlock reset |

**Stages are never reset.** History is evidence; losing it would make mastery claims unfalsifiable.

### 5.4 Coverage requirement (anti-fluke)

A skill reaches a stage only when the required evidence comes from the stated number of **distinct items**:

| Stage | Distinct items |
|---|---|
| 1–3 | 1 |
| 4 Apply | 1 (proposed; 2 for a "solid" flag) |
| 5 Simulate | 1 |
| 7 durable | 1, reviewed at each interval |

This is deliberately low for the MVP. Raising it later is a rule change that *re-derives* progress from the ledger rather than rewriting history.

---

## 6. Stage 7 schedule (Retain)

| Outcome | Next review |
|---|---|
| Pass at A0 | 1 → 3 → 7 → 21 → 45 days (advance one step) |
| Pass with A2/A3 assistance | Same interval repeated; no advance |
| Fail | 1 day; ladder restarts at step 1 |
| Early review (learner-initiated) | Allowed; pass advances, fail does not penalise the schedule |

Due dates are stored as UTC timestamps and displayed in local time. A review is "on time" within ±1 day of its due date.

---

## 7. Credit calculation and display

- **Per item:** highest stage credited, with the evidence behind it.
- **Per skill:** highest stage credited by the coverage rule; **stale** flag from §5.3.
- **Progress display:** stage name plus the next unmet gate ("Practice — needs one recorded attempt"), never a percentage that implies precision the evidence does not have.
- **No blended score.** Interview rubric totals, Lab verdicts and quiz results stay separate measurements (PP-3, Lab G7).

---

## 8. Data model (proposal, not implemented)

```sql
-- skill tagging
question_skills(question_id, skill, is_primary)

-- append-only evidence
stage_events(
  id, skill, item_type, item_id,
  stage, outcome,            -- credited | failed | stale | cleared
  evidence_kind,             -- quiz | attempt | verdict | rubric | explanation | followup | reflection | review
  evidence_ref,              -- row id of the proving record
  assistance, verified, score, created_at
)

-- derived, rebuildable
stage_progress(skill, stage, coverage_count, stale, updated_at)
```

`stage_progress` is a projection of `stage_events`. Any rule change re-derives it; events are never edited. This is what makes a threshold change honest rather than a rewrite of someone's history.

---

## 9. Where each stage is exercised

| Stage | Academy (6) | Engineering Lab (3) | Interview Studio (4) | Today (1) |
|---|---|---|---|---|
| Discover | topic intro | problem statement | — | new-skill suggestion |
| Understand | concept + quiz | concept links | — | quiz due |
| Practice | worked example | attempts with hints | — | "practice weak skill" |
| Apply | unassisted item | verified problem | — | stuck-skill card |
| Simulate | — | timed run | voice session | "simulate this skill" |
| Evaluate | report review | verdict review | session report | reflection due |
| Retain | review queue | review ladder | — | due reviews first |

Today's ordering rule remains **unapproved**: this table says where each stage lives, not the priority algorithm.

---

## 10. Dependencies and blockers

| Dependency | Blocks | Status |
|---|---|---|
| Persisted quiz results (E1) | Stages 1–2 | Missing |
| `skill` tags on items | All per-skill progression | Missing |
| Execution service | Apply/Simulate for coding | OD-2 |
| Explanation evaluation (E5) | Not required by this design — the four-criterion score is optional enrichment | Missing (optional) |
| Persisted follow-up rounds (E6) | Simulate | Loop exists, storage missing |
| Reflection capture (E7) | Evaluate | Missing |
| Review ladder + review events (E8) | Retain | Fixed interval today |
| Evidence ledger | Credit, re-derivation | Missing |

---

## 11. Edge cases

1. **LLM unavailable.** Quiz generation, rubric scoring and reflection prompts fail; stages 1–2 and 4–5 stall, while Apply on coding (execution) still works. No stage is credited from a degraded model call.
2. **Unverified verdict.** Never credits Apply. Marked "unverified" in the UI if shown at all.
3. **Retroactivity.** Evidence created before a rule exists cannot credit a stage unless it satisfies the current rule (e.g. a stored quiz result from an earlier build counts once persistence exists).
4. **Duplicate submissions.** One credit per item per stage; later attempts update `best` evidence only.
5. **Time zones.** Due dates in UTC; "today" resolved in the learner's local zone.
6. **Multiple skills per item.** An item may credit each skill it is tagged with, subject to coverage per skill.
7. **Owner override.** Not designed. If wanted, it must be an explicit, logged event — never a silent database edit.

---

## 12. Provisional parameters (ratify with OD-1)

| # | Parameter | Proposed default |
|---|---|---|
| 1 | Understand gate | 3 of 4 quiz items correct |
| 2 | Apply gate (conceptual) | rubric ≥ 70/100 |
| 3 | Simulate gate | interview rubric ≥ 75, ≥ 1 follow-up round |
| 4 | Review ladder | 1 / 3 / 7 / 21 / 45 days; durable at 45 |
| 5 | Stale threshold | 2× the scheduled interval |
| 6 | Coverage | 1 distinct item through Apply; "solid" flag at 2 |
| 7 | On-time window | ±1 day |
| 8 | Timed Lab run limit | reuse the problem's `time_limit_ms`, doubled |

---

## 13. Acceptance criteria for OD-1

OD-1 closes when the owner approves:

1. The evidence primitives in §3 and the assistance levels.
2. Linear-within-skill, concurrent-across-skills sequencing, plus earned placement (§5.1–§5.2).
3. No-reset regression policy and the anti-fluke coverage rule (§5.3–§5.4).
4. The Retain ladder and stale rule (§6).
5. The provisional parameters in §12 (or replacements).

Until then: implement prerequisites that stand on their own merit (quiz persistence, execution, review scheduling) — but no gating, unlocking or stage-credit logic.

---

## 14. Honest limitations

- The thresholds are defensible defaults, not validated pedagogy or A/B-tested values.
- Stage 5 assumes Interview Studio can target a skill; it currently scores a session, not a tagged skill.
- Stage 2 assumes quizzes measure understanding; with 4 LLM-written MCQs that is a proxy, not a guarantee.
- The design depends on evidence that does not exist yet, so none of it is implementable end-to-end today.
