# NextLevel — Seven-Stage Learning Methodology

**Status:** Definition delivered, **awaiting owner ratification** (closes OD-1 on approval)
**Parent document:** [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) — principle PP-1, modules 1, 6, 8
**Consumers:** Learning Academy (module 6), Today (module 1), Engineering Lab (module 3), Interview Studio (module 4), Progress & Growth Intelligence (module 8)
**Last updated:** 2026-11-14

---

## 1. What this document is, and is not

The owner approved a **seven-stage learning methodology** as a product principle without specifying the stages. This document supplies that definition: seven named stages, each with an entry condition, an activity, the evidence it produces, and an exit gate.

It is a **proposal for ratification**, not a claim of validated pedagogy. Nothing here is described as proven science, and no stage is presented as implemented unless the Phase 1 audit verified the underlying mechanic (§4 "Current support").

**One rule frames everything:** a stage is credited only by *evidence the system can observe*. Reading a concept produces different evidence than passing hidden tests; both count, but only for the stage they actually demonstrate.

---

## 2. Design principles

1. **Evidence over assertion.** No stage advances on "I understand this" or on an AI's opinion of understanding. Every gate names its evidence source.
2. **Assistance is recorded, not hidden.** Hints, concept reads and sample answers are legitimate learning, but they lower the credit a stage can award (PP-2, OD-11).
3. **Regress one stage, never reset.** A failed gate moves the learner back one stage; total reset destroys momentum and history.
4. **Stage is per skill, not per problem.** Solving one array problem does not make "Arrays" transferable. Progression is tracked per (skill, item) and rolled up to skill.
5. **Modality follows the stage.** Concepts can be read, reasoning must be spoken or written, and engineering must be executed.
6. **AI recommends within rules.** The planner may choose *which* item to surface, never *whether* a gate passed (PP-5).

---

## 3. The seven stages

| # | Stage | One-line purpose | Primary evidence | Default exit gate (proposed) |
|---|---|---|---|---|
| **S1** | **Orient** | Understand what the problem asks and which concepts it exercises | Quiz result on the underlying concepts | ≥ 3 of 4 quiz items correct |
| **S2** | **Guided Attempt** | Produce a first attempt with support available | Any recorded attempt (spoken answer or code), plus assistance level | One attempt submitted; any score |
| **S3** | **Independent Solve** | Succeed unaided, verifiably | Verified code tests, or rubric-scored spoken/written answer at assistance A0 | Coding: all hidden tests pass, 0 hints. Conceptual: rubric ≥ 70/100, 0 hints |
| **S4** | **Articulate** | Explain the reasoning, complexity and trade-offs | Evaluated explanation against four criteria | Explanation score ≥ 70/100 |
| **S5** | **Stress Test** | Survive probing on edge cases, alternatives and failure modes | Follow-up round scores | Understanding ≥ 86 with ≥ 2 rounds answered |
| **S6** | **Transfer** | Apply the same skill to an unseen problem or under interview conditions | Verified pass on a novel same-pattern item, or interview-condition rubric | Coding: novel problem passes unassisted. Conceptual: rubric ≥ 75 in Interview Studio |
| **S7** | **Retain** | Keep the skill after time has passed | On-time spaced reviews | Pass at the 7-day and 21-day reviews; "durable" after 45 |

---

## 4. Stage detail

### S1 — Orient

- **Entry:** item selected from Today, the Academy, or a session report.
- **Activity:** read the statement, the mental model, the core concepts and the expert framing; then answer the concept quiz.
- **Evidence:** `quiz` section output — 4 multiple-choice items with `correct_index` and explanations.
- **Gate:** ≥ 3 of 4 correct. A wrong quiz is diagnostic, not a failure: the missed concepts are named and re-offered.
- **Current support (verified):** `concepts` and `quiz` section generators exist (`routers/practice.py:75`, `:150`); the quiz returns `correct_index` so grading is local. **Not implemented:** persisted quiz results — today the quiz is rendered and scored in the browser only.
- **Gap:** quiz outcomes are not stored, so S1 cannot be credited from history.

### S2 — Guided Attempt

- **Entry:** S1 credited, or exemption granted by S6-level evidence elsewhere in the same skill.
- **Activity:** attempt with help visible — three progressive hints (`:66`), an approach outline (`:84`), and a worked sample answer (`:95`) available but not pre-expanded.
- **Evidence:** the attempt itself (spoken answer with rubric, or code submission) **plus an assistance level** (§5).
- **Gate:** one attempt recorded. No quality bar — this stage is about producing a first artefact, and punishing early attempts suppresses exactly the behaviour the product wants.
- **Current support (verified):** hints, approach and sample answer exist; practice follow-up and voice answers exist; code submission persists an attempt with `hints_used` (as a 0/1 flag — G8).
- **Gap:** assistance is not modelled as levels; S2 credit is therefore approximate today.

### S3 — Independent Solve

- **Entry:** S2 credited.
- **Activity:** the same item, unaided. No hints, no sample answer, and for coding no run against hidden tests first.
- **Evidence:** for coding — **executed hidden tests** (this is why the Engineering Lab's verified grading is a prerequisite, not a nicety); for conceptual — a rubric-scored answer (the existing 100-point rubric: technical correctness 40, depth 25, communication 20, problem solving 15).
- **Gate:** coding requires all hidden tests pass with assistance A0; conceptual requires ≥ 70/100 with A0.
- **Current support (verified):** rubric scoring exists (`services/assessor.py`) and drives the interview loop; code submission exists but its "accepted" is an **LLM opinion** with a fail-open fallback (Lab doc G1/G2).
- **Gap:** the coding gate cannot be honestly credited until execution lands. Until then, S3 applies to conceptual items only, and coding items cap at S2 with the reason shown in the UI.

### S4 — Articulate

- **Entry:** S3 credited.
- **Activity:** explain the solution as if to an interviewer: restate the problem, state the approach, justify complexity, name trade-offs and one alternative.
- **Evidence:** a new explanation evaluation scoring four criteria — problem restatement, approach clarity, complexity correctness, trade-off awareness — each 0–25, for a 0–100 explanation score. Voice or text; if voice, the transcript is the artefact.
- **Gate:** ≥ 70/100, with no criterion below 10 (a 90 that never mentions complexity is not articulate).
- **Current support (verified):** the interview loop already asks for spoken explanations and the `deep_dive` section teaches the framing; answer analysis returns `what_you_got_right`, `key_gaps`, `misconceptions`.
- **Gap:** there is no dedicated four-criterion explanation evaluation, and no storage for it.

### S5 — Stress Test

- **Entry:** S4 credited.
- **Activity:** the interviewer pushes — edge cases, complexity trade-offs, "what if the array were sorted", "why not a hash map", "what breaks at scale". Reuses the existing follow-up loop.
- **Evidence:** per-round `understanding_score` from `assessor.review_followup_answer`.
- **Gate:** understanding ≥ 86 across ≥ 2 answered rounds. (86 is the threshold the existing practice loop already uses to stop; reusing it avoids inventing a second, conflicting scale.)
- **Current support (verified):** practice follow-up runs up to 5 rounds and stops at understanding ≥ 86 (`routers/practice.py:214`); the interview engine allows up to 30 rounds (`routers/interview.py:19`); `assessor.compose_followup_message` composes the probes.
- **Gap:** follow-up state is returned to the client as a turn array but not persisted as durable evidence; practice rounds are not linked to a stage record.

### S6 — Transfer

- **Entry:** S5 credited.
- **Activity:** a **different** item exercising the same skill, with no hints, in one of two conditions: a Lab problem sharing the pattern (coding) or an Interview Studio session on that topic (conceptual).
- **Evidence:** verified pass on the novel item, or an interview-condition rubric score ≥ 75.
- **Gate:** the novel item passes unassisted. Repeating the original item cannot satisfy S6 — that is the whole point of the stage.
- **Current support (verified):** `questions` supports topic/company/difficulty filtering and a random practice board; Interview Studio produces per-topic rubric scores; practice `learning-state` already selects weak topics (`practice.py:614`).
- **Gap:** no pattern/skill grouping exists, so "same pattern, different problem" cannot be computed today. Requires a `skill` or `pattern` tag on items.

### S7 — Retain

- **Entry:** S6 credited.
- **Activity:** scheduled reviews at expanding intervals. Each review is a short unaided re-solve (or a targeted question set), not a reread.
- **Evidence:** a passing review at each scheduled interval; the schedule ladder is 1 → 3 → 7 → 21 → 45 days.
- **Gate:** passing the 7-day and 21-day reviews credits retention; 45 days marks the skill **durable**.
- **Current support (verified):** `dsa_submissions.next_review_at` with a fixed 3-day (accepted) / 1-day (otherwise) interval; `learning-state` returns up to 5 due revisions; the dashboard shows the streak.
- **Gap:** the interval never advances (Lab doc G9), reviews are not recorded as reviews, and a missed review has no consequence in the model.

---

## 5. Assistance model (closes the ambiguity behind OD-11)

| Level | What the learner used | Stage credit allowed |
|---|---|---|
| **A0** | Nothing beyond the problem statement | Full credit for S3–S7 |
| **A1** | Concept/mental-model sections or the concept quiz | Full credit for S3 (concepts are reference material, not the answer) |
| **A2** | Hint tier 1 or 2 | S3 **not** creditable; attempt counts as S2 |
| **A3** | Hint tier 3, the approach outline, the sample answer, or a chat solution | S3 not creditable; attempt counts as S2 and sets a flag for coaching |

Rules: assistance is per attempt and per item; a later A0 attempt on the same item can still earn S3. Assistance never un-credits an already-earned stage — mastery records the *best verified* performance plus the assistance profile behind it.

---

## 6. Mastery model

**Mastery is a function of stage reached, evidence quality, and recency — never a single averaged score.**

| Mastery level | Requires |
|---|---|
| **Seen** | S1 |
| **Practicing** | S2 |
| **Competent** | S3 (verified) |
| **Articulate** | S3 + S4 |
| **Robust** | S3 + S4 + S5 |
| **Transferable** | + S6 on a novel item |
| **Durable** | + S7 at 45 days |

**Decay:** a skill keeps its level while reviews are on time. Each missed review interval beyond 2× the scheduled interval lowers the *displayed* level by one step, without deleting the underlying evidence. No stage is ever erased from history.

**Topic rollup:** a topic's mastery is the **minimum** stage across its items weighted by coverage — deliberately not an average. An average lets one strong problem hide three weak ones, which is the failure mode of today's `topic_mastery.avg_score`.

**Separation from other scales:** interview rubric totals and Lab verdicts are *evidence for stages*, not mastery numbers. They must not be averaged into a single "mastery score" (Lab doc G7).

---

## 7. Evidence ledger (proposed data shape, not implemented)

One append-only table makes every stage auditable:

```
stage_events(
  id, item_type, item_id, skill, stage, outcome,      -- 'credited' | 'failed' | 'regressed'
  evidence_kind,                                       -- 'quiz' | 'rubric' | 'code_verdict' | 'explanation' | 'followup' | 'review'
  evidence_ref,                                        -- id of the row that proves it
  score, assistance, verified, created_at
)
```

Derived state (`stage_progress` per item/skill) can be recomputed from this ledger, which means a corrected gate rule can be re-applied honestly instead of silently rewriting progress. No schema change is made in this step.

---

## 8. What the Academy (module 6) becomes

A course is a **sequence of items grouped by skill**, and each item carries its stage state. The Academy therefore structures content by stage type rather than by page:

| Stage | Academy unit type |
|---|---|
| S1 | Concept lesson + concept quiz |
| S2 | Worked example with progressive hints |
| S3 | Unassisted problem (Lab problem or rubric question) |
| S4 | Explain-it-back prompt (voice or text) |
| S5 | Probe set — edge cases, alternatives, failure modes |
| S6 | Transfer set — same pattern, new surface |
| S7 | Review queue entry on the 1/3/7/21/45 ladder |

**Implication to plan for:** the Academy cannot ship before S1 quiz results and S3 evidence are persisted, and it needs a `skill`/`pattern` tag that the question bank does not have today.

---

## 9. What Today (module 1) becomes

Today answers one question: *what is the single highest-value next action?* The planner is rule-based first, AI-assisted second (PP-5):

1. **Overdue reviews** (S7) — oldest overdue first, capped at 3.
2. **Transfer work** (S6) — skills at S5 with no novel item attempted.
3. **Stuck independent solves** (S3) — items failed twice unassisted, highest-weight weak topic first.
4. **One new item** (S1→S2) — from the weakest uncovered skill, capped at 1 for a new or returning learner.
5. **Follow-ups from a session report** — gaps named by the last interview report.

The AI may reorder *within* a rule's candidates and explain why; it may not invent a category or skip a due review. Every card shows its reason ("due 3 days ago", "you passed the concept quiz but not the unassisted solve"), which is what makes the recommendation user-controlled rather than opaque.

---

## 10. Metrics the methodology produces

| Metric | Definition | Stage |
|---|---|---|
| Stage conversion | learners reaching S(n+1) / reaching S(n) | all |
| Hint reliance | S3 credits at A0 / all S3 credits | S3 |
| Articulation rate | S4 credits / S3 credits | S4 |
| Robustness rate | S5 credits / S4 credits | S5 |
| Transfer rate | S6 credits / S5 credits | S6 |
| Retention rate | S7 passes at 21 days / S6 credits | S7 |
| Time in stage | median days between stage credits | all |

These are the numbers Progress & Growth Intelligence should report instead of a blended "readiness" score.

---

## 11. Implementation order (proposal, no code in this step)

| Step | Work | Unblocks |
|---|---|---|
| **M1** | Persist quiz results and rubric/verdict references; add `skill`/`pattern` tag to items | S1, S6 |
| **M2** | `stage_events` ledger + derived `stage_progress`; record S1–S3 from existing evidence | Mastery v1 |
| **M3** | Assistance levels replacing the 0/1 hint flag | S3 integrity |
| **M4** | Four-criterion explanation evaluation | S4 |
| **M5** | Persist follow-up rounds as S5 evidence | S5 |
| **M6** | Review ladder 1/3/7/21/45 + review events | S7 |
| **M7** | Today planner (rule-based) | Module 1 |
| **M8** | Academy unit types mapped to stages | Module 6 |

M1–M2 are inert unless the Engineering Lab's verified grading exists; S3 for coding depends on it.

---

## 12. Provisional parameters requiring ratification (OD-13)

These are defaults chosen to be defensible, not authoritative:

1. Quiz gate 3/4; rubric gate 70/100; explanation 70/100 with a 10-per-criterion floor.
2. Follow-up understanding gate 86 (inherited from the existing practice loop, not independently validated).
3. Review ladder 1/3/7/21/45 and the "2× interval" decay rule.
4. Daily caps: 3 overdue reviews, 1 new item.
5. Topic rollup uses minimum-with-coverage weighting rather than an average.

Changing any of these must not require rewriting history — which is exactly why §7 is append-only.

---

## 13. Honest limitations

- No stage's pedagogy has been validated with learners; this is a coherent operational model, not research evidence.
- S3 for coding is blocked on verified execution (Lab OD-2).
- S4, S5 and S7 have no persistence today, so their gates cannot be credited retroactively.
- S6 needs item grouping the bank does not have.
- The seven stages are *defined* here; they are not approved, implemented, or surfaced in the UI.
