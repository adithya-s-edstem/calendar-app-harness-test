---
name: start-issue
description: The front door for picking up a GitHub issue. Reads the issue, maps its labels to the relevant stack-convention skill (if one is installed), loads only what the issue needs, and produces a scoped plan + branch name. Use at the start of any issue work, e.g. "/start-issue 28" or "let's start issue 5".
---

# Start an issue

You are about to begin work on a GitHub issue. The goal of this skill is to load **only** the
context that issue needs — no more — and turn the issue into a concrete, scoped plan before any
code is written.

## Steps

1. **Read the issue — body *and* comments.** Run:
   ```bash
   gh issue view <N> --json number,title,body,labels,milestone,assignees,comments
   ```
   Read the `comments` too, not just the body: clarifications, scope changes, and refined acceptance
   criteria are often posted there after the issue is opened, and can override the original body.
   If no number was given, list candidates with the shape `/triage-issues` uses:
   ```bash
   gh issue list --state open --limit 100 --json number,title,labels,milestone,updatedAt
   ```
   (add `--milestone "<earliest open phase>"` if the repo uses milestones).

2. **Cross-reference the backlog before diving in.** Don't start blind — check how this issue sits in
   the rest of the open work, so you don't duplicate or begin something blocked. Reuse the open-issue
   list from step 1 if you already ran it (the no-number path); otherwise fetch it now. Either way the
   open-PR list is new:
   ```bash
   gh issue list --state open --limit 100 --json number,title,labels,milestone,updatedAt   # skip if already fetched in step 1
   gh pr list    --state open --limit 50  --json number,title,headRefName
   ```
   Watch for a **duplicate/overlapping** issue (same area or acceptance criteria — read its body *and
   comments* with `gh issue view <M>` to be sure, since scope is often added in the comments), a
   **blocking** issue this one depends on (bodies often say "depends on #N"; confirm it isn't still
   open), and an **open PR** already touching the same files. If the issue is a duplicate or is blocked,
   surface that and confirm with the user before creating a branch. For a fuller "what should I work on
   next" survey, `/triage-issues` ranks the whole backlog.

3. **Map labels → what to load.** If a stack-convention skill is installed for the area this issue
   touches, load it — issues often touch several areas, so load each match. A base harness ships **no**
   stack-convention skills; stack packs add them later (e.g. a language or framework convention skill
   keyed to the label for that area). If none is installed for a label, work directly against the
   repo's own conventions. Do not load skills for areas the issue doesn't touch.

4. **Read narrowly.** Open only the files and areas the issue actually names — do not read the tree
   wholesale. Pull in just enough surrounding code to understand the change.

5. **Confirm preconditions.** The backlog is the plan of record (every PR will `Closes #N`). If the
   issue has no clear acceptance criteria, say so and ask before coding. If the target area doesn't
   exist yet, this is likely a scaffolding issue — check the issue body for what to stand up first.

6. **Create the working branch** (never work on `main`), from an up-to-date
   `main`:
   ```bash
   git switch main && git pull --ff-only
   git switch -c <type>/<short-slug>     # type: feat | fix | chore | docs | test
   ```
   Choose `<type>` from the issue's nature and a short kebab slug from its title. From here on follow
   `.claude/conventions/git-hygiene.md` — atomic commits, and merge `main` (don't rebase)
   when the branch drifts.

## Output

End with a short brief, then stop and let the user confirm before implementing:
- **Scope:** 2–4 lines on what the issue asks for and its acceptance criteria.
- **Loaded:** which convention skill(s), if any, and which files/areas you read.
- **Branch:** the branch you created.
- **Plan:** the first few concrete steps.

When you're ready to open the PR, use `/raise-pr`.
