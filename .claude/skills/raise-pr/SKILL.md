---
name: raise-pr
description: Open a pull request the way this repo requires — verify branch, run the checks that apply to the diff, enforce clean commits, fill the PR template with "Closes #N". Use when work on an issue is done and you want to raise the PR, e.g. "/raise-pr" or "open the PR for this".
---

# Raise a PR

Land the change as a PR that passes review on the first try. Read
`.claude/conventions/git-hygiene.md` and `.claude/conventions/github-pr.md` for the full rules;
this skill is the checklist that applies them.

## Pre-flight (block on any failure)

1. **Branch, not `main`.** Confirm you are on a feature branch
   (`git rev-parse --abbrev-ref HEAD`). If on `main`, stop — create a branch and move the
   commits.
2. **Issue linkage.** Identify the issue number this implements. Every PR must `Closes #N` (or
   `Refs #N` — see the close gate below). If there is no issue, create one first (`/create-issue`) —
   the backlog is the plan of record.
3. **Run the checks that apply to the diff** (each must exit 0):
   - The project's own test/lint/type suite, if one is configured for the area you touched. A base
     harness ships none; stack packs add the per-stack commands.
   - Always available: `node .claude/hooks/tests/run-all.cjs`, and `node .claude/review/verify-rules.cjs`
     if you touched the harness.
4. **Commit hygiene** (full rules in `.claude/conventions/git-hygiene.md`). Confirm the diff is split
   into atomic, self-contained commits with short imperative messages (no emoticons); WIP/fixup noise
   squashed; no secrets and no `--no-verify`; `git status` clean and `git log` reads commit-by-commit
   as a clear story.

## Fill the template

Read `.github/PULL_REQUEST_TEMPLATE.md` (the single source of truth) and complete every section it
defines. Guidance when filling it:
- End the "What" line with `Closes #N` (or `Refs #N`).
- Tick a checklist item only when it is genuinely true — never tick an item on a guess.

## Open it

```bash
git push -u origin HEAD
gh pr create --fill --base main --body-file <filled-template>
```
Then post the PR URL. If automated review runs on the PR, address its comments before requesting
human review.

## The close gate — a capability isn't done until it's reachable

Some PRs deliver a *capability* — a library, an API, a bit of plumbing — that no user-facing surface
yet exposes; a user only gets a *feature* when a surface reaches it. Before a PR `Closes #N` for a
user-facing feature, confirm the consuming surface exists in this PR or already shipped. If it does not:

- File the downstream follow-up issue first (`/create-issue`), labelled for the consuming area and
  linked back to the feature issue.
- Make this PR say **`Refs #N`**, not `Closes #N`, and leave the feature issue open until the surface
  ships.

## Definition of done

- The checks that apply to the diff are green (see Pre-flight).
- The PR template is filled and honest; every ticked item is genuinely true.
- Commits are atomic with clear imperative messages; no secrets, no `--no-verify`.
- The close gate is satisfied: a user-facing capability is reachable from a surface in this PR, or a
  linked follow-up is filed and this PR uses `Refs #N` (see "The close gate" above).
