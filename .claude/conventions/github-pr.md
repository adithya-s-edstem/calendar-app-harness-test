# GitHub & PR conventions

Shared reference, read on demand by `/raise-pr` and the review agents. Not auto-loaded.
The authoritative template is `.github/PULL_REQUEST_TEMPLATE.md`.

## Issues are the plan of record

- Every PR implements an issue and says **`Closes #N`** (or **`Refs #N`** when the capability's
  consuming surface has not shipped yet — see the close gate in `/raise-pr`) in the "What" section.
  Work without an issue gets one first (`gh issue create`, via `/create-issue`).
- Issues are labelled by area — that's what `/start-issue` routes on. If the repo groups work into
  GitHub milestones (delivery phases), pick from the earliest open milestone unless agreed otherwise.
- **Milestone the issue, not the PR.** The PR inherits its phase through `Closes #N`; GitHub counts
  both issues and PRs in a milestone's progress, so milestoning both double-counts one unit of work.
  Labelling the PR by area is fine (it aids filtering/review routing) — the milestone lives on the
  issue.

## The PR template (fill every part)

The template lives in **`.github/PULL_REQUEST_TEMPLATE.md`** — read it there and fill every section;
that file is the single source of truth, so this doc deliberately does not copy it.

- Tick a checklist item only when it is genuinely true — never on a guess.

## Review & merge

- CI runs the guardrail hook tests, the review-harness rule checks, and a secret scan on every push;
  keep it green before merging.
- Merge only once CI is green, a human review is `APPROVED` (the bot never approves), and the PR
  template is satisfied. Then squash-merge and close the loop:
  `gh pr merge <N> --squash --delete-branch` (confirm the linked issue closes via `Closes #N`).

## Creating the PR

```bash
git push -u origin HEAD
gh pr create --base main --fill        # then edit the body to match the template
```
