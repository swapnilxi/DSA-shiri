# AGENTS.md — NextLevel documentation checkpointing

This file is the single source of agent guidance for working in this repo. It exists so every run of this agent starts from the same project map, commit discipline, and open-decision state. Read it at the start of a session before touching docs or Git.

## Purpose of this repo

NextLevel is a voice-learning product. The documentation set under `docs/` is the canonical record:
- `docs/PRODUCT_SPEC.md` — product spec with an open decisions table
- `docs/learning-methodology.md` — the seven-stage learning methodology
- `docs/NextLevel-architecture.md` — architecture doc (Phase 1 / Phase 2)
- `docs/stage-progression.md` — proposal doc for OD-1

App code lives under `voice-learning-ai/`.

## Approved facts

### The seven-stage cycle (approved)
The approved seven-stage cycle is, in order:
`Discover → Understand → Practice → Apply → Simulate → Evaluate → Retain`

Only the names and the order are approved. The stage progression **rules** are not yet approved.

### Open decision OD-1
OD-1 is: **"Approve the stage progression rules."**

The proposal document for OD-1 is `docs/stage-progression.md`. OD-1 is still open. Do not treat the rules as approved in any checkpoint or spec language.

## Commit discipline for documentation checkpoints

When asked to commit a documentation checkpoint, commit **only the files the user names** and no others. A checkpoint is scoped by intent, not by "what is changed on disk." Specifically:

- If the request says to commit PRODUCT_SPEC + learning-methodology cross-references, the commit must contain **only** `docs/PRODUCT_SPEC.md` and `docs/learning-methodology.md`.
- Do not let other modified docs (`NextLevel-architecture.md`, `stage-progression.md`) or app-code changes into that commit just because they are dirty.
- Do not amend or rewrite a checkpoint commit that has already been published to Git. If a published checkpoint has the wrong file set, fix it with a revert + clean re-commit that restores the desired files, rather than amending the existing commit.
- Preserve every unrelated dirty state in the working tree across the fix: uncommitted architecture edits, uncommitted app-code changes, and untracked files the user wants kept must all still be there afterward.

### How to correct an over-broad checkpoint commit

If the most recent commit included files it should not have:
1. Save the on-disk versions of the files that must be preserved (including ones that should not be committed) before any revert, so they are not lost.
2. `git revert --no-edit HEAD` to undo the over-broad commit without rewriting history.
3. Restore the desired versions of the files that should have been in the checkpoint (from the saved copies if needed).
4. Stage **only** the files the checkpoint is supposed to contain.
5. Commit with a message that names what the checkpoint records (for example, the approved seven-stage cycle references for OD-1).
6. Verify with `git show --stat --oneline HEAD` and `git status --short` that the commit contains exactly the right files and that all unrelated dirty state is still present.

### Verification expectations

After any docs checkpoint commit:
- `git show --stat --oneline HEAD` should list **only** the intended docs files.
- `git status --short` should still show any architecture modifications as uncommitted and any stage-progression work as untracked (if the user treats it that way), plus any pre-existing app-code modifications — none of which should be in the commit.

## Working-tree state awareness

Do not assume a clean tree. Before any commit or revert, inspect `git status --short` and understand what is already dirty. The app-code paths `voice-learning-ai/frontend/.env.example`, `voice-learning-ai/frontend/next.config.ts`, `voice-learning-ai/frontend/src/lib/api.ts`, and any new files under `voice-learning-ai/frontend/src/app/api/` and `voice-learning-ai/frontend/src/types/` are Phase-2 app work and are frequently dirty in this repo. They are **not** part of any docs checkpoint unless the user explicitly asks.

## What to do when the docs ask for something uncertain

If a checkpoint request is ambiguous about which files to include or whether a prior commit should be amended, do not guess:
- Prefer the stricter interpretation (commit exactly the named files).
- Ask one focused question only if the right scope is genuinely unclear and you cannot derive it from the repo state and prior instructions.
- When the user says "commit only X and Y" or "commit only the cross-references," take it literally.
