# NextLevel — Seven-Stage Learning Cycle

**Status:** Stage **names and order are APPROVED**. Everything else on this page is a working note, not a rule.
**Parent document:** [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) — principle PP-1, open decision OD-1
**Consumers:** Learning Academy (module 6), Today (module 1), Engineering Lab (module 3), Interview Studio (module 4), Progress & Growth Intelligence (module 8)
**Last updated:** 2026-11-14

---

## 1. Approved cycle

The seven-stage learning cycle was approved in the NextLevel product discussions. The names and their order are of record; nothing else about the cycle is defined yet.

| # | Stage | State |
|---|---|---|
| **S1** | **Discover** | APPROVED |
| **S2** | **Understand** | APPROVED |
| **S3** | **Practice** | APPROVED |
| **S4** | **Apply** | APPROVED |
| **S5** | **Simulate** | APPROVED |
| **S6** | **Evaluate** | APPROVED |
| **S7** | **Retain** | APPROVED |

**Order is approved.** Whether a learner must complete stages strictly in sequence, may enter at a later stage, or may work on several stages at once is **not** decided (OD-1).

---

## 2. Working interpretation (not approved)

The names are approved; their meanings are not. The one-line readings below are recorded only so that later design work starts from a shared reading — they are **not** requirements, and no code should depend on them.

- **Discover** — encounter the topic or problem and see why it matters.
- **Understand** — grasp the underlying concepts well enough to explain them.
- **Practice** — rehearse the skill with support available.
- **Apply** — use the skill on a new case without scaffolding.
- **Simulate** — perform under conditions resembling the real setting (interview, time pressure, voice).
- **Evaluate** — receive and act on an assessment of performance.
- **Retain** — keep the skill after time has passed.

If the owner's intended meaning differs, the reading above is to be replaced, not reconciled.

---

## 3. What is deliberately undecided (OD-1)

The following are **future design decisions**. They are not defined here, must not be assumed by implementation, and are not to be inferred from the current product's behaviour:

1. **Entry and exit conditions** for each stage.
2. **Completion criteria** — what counts as "done" at a stage, and for what object (item, skill, topic).
3. **Unlock mechanics** — strict sequencing, placement/diagnostic entry, skipping, or concurrent stages.
4. **Evidence per stage** — which observable events count, and with what weight.
5. **Gating thresholds** and how assistance (hints, concepts, sample answers) affects credit.
6. **Remediation** — what happens on failure: repeat, regress one stage, or reset.
7. **Review intervals and decay** — the schedule for Retain and what a missed review means.
8. **Stage-level UX** — whether stages are visible to the learner, and how progress is displayed.
9. **Relationship between stages and mastery levels** — whether mastery is a stage, a score, or a separate model.

**Rule until OD-1 is resolved:** do not build gating, unlocking, completion logic, or stage-credit rules. Existing mechanics may be improved on their own merits (verified grading, hint counting, real review scheduling) without adopting a stage model.

A concrete design proposal for these rules — evidence primitives, entry/exit gates, unlock and placement, regression, coverage, and the Retain ladder — is in [`stage-progression.md`](./stage-progression.md). It is proposed, not approved.

---

## 4. Verified product touchpoints (facts, not mappings)

These are the audited capabilities that a future design could draw evidence from. **No mapping to stages is approved**, and listing one here implies nothing about which stage it belongs to.

| Capability | State (verified) |
|---|---|
| Concept, hints, approach, sample-answer, follow-up, deep-dive and quiz sections per question | Exist as LLM generations (`routers/practice.py:66–150`) |
| Concept quiz with answer key | Generated and scored **in the browser only**; no quiz result is persisted |
| Rubric scoring of spoken/written answers | Exists (100-point rubric in `services/assessor.py`) |
| Follow-up probing loop | Exists; practice stops at 5 rounds or understanding ≥ 86 (`practice.py:214`); interview allows up to 30 rounds |
| Code submission with review | Exists, but the verdict is **an LLM opinion** with a fail-open pass — no execution, tests, or problem payload |
| XP, level, streak | Exist; XP is re-awarded on every submission |
| Review scheduling | Exists as a fixed 1-or-3-day `next_review_at`; the interval never advances |
| Achievements | Column exists; never written |
| Skill/pattern grouping of items | Does not exist |

---

## 5. Technical constraints that are already true

Independent of how the stages are eventually defined, three facts limit what can be claimed today:

1. **No objective coding evidence.** Without execution, any statement about coding competence rests on a model opinion (Lab doc G1/G2). This is why verified grading is a prerequisite for evidence-based mastery (PP-3), whichever stage consumes it.
2. **Evidence is not retained.** Quiz results, follow-up rounds and submission timing are not persisted as durable records, so historical progress cannot be reconstructed.
3. **Nothing is grouped by skill.** Progression "per skill" cannot be computed while items carry only free-text topic/category tags.

---

## 6. Planning implications (conditional, not approved)

Useful only once OD-1 is resolved:

- **Learning Academy (module 6)** will need a course/unit structure expressed in stage terms; the exact unit types depend on the stage definitions.
- **Today (module 1)** will need a rule for choosing the next action; without stage semantics, it can only surface due reviews and weak topics as it does now.
- **Progress & Growth Intelligence (module 8)** should report evidence-derived measures rather than a blended readiness score, consistent with PP-3.

Any earlier sequencing proposals from this document's previous revision (numeric gates, assistance credit levels, mastery ladder, daily caps) are **withdrawn**; they were proposals made without an approved stage definition and are not part of the product.

---

## 7. Honest limitations

- Only the seven names and their order are approved. This document adds no approved behaviour.
- The working interpretations in §2 are mine, not the owner's, and are labelled as such.
- The touchpoints in §4 describe existing code; they do not assert that those mechanics are correct, sufficient, or stage-appropriate.
- No stage is implemented, displayed, or enforced anywhere in the product.
