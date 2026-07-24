---
name: triage-issues
description: Surveys the repo's open GitHub issues, reads the codebase's current status, and recommends the next issue to pick up — then offers to hand off to `/start-issue <N>`. Use whenever the user asks "what should I work on next", "what's next", "triage the backlog", "which issue should I do", or "/triage-issues". Pairs with `/start-issue` (picks the recommended issue up) and `/create-issue` (files new ones).
---

# Triage issues

Answer the question **"what should I work on next?"** for this repo. This skill surveys the
open backlog, reads where the codebase actually stands, and recommends one issue to start next —
then hands off to `/start-issue`. It does **not** write code or change anything; it reads and
recommends.

**Precondition:** `gh` installed and authenticated (`gh auth status`). Every command below is plain
`gh` / `git` / `node`, identical under PowerShell and bash.

## Steps

1. **Enumerate the open issues.** Pull the whole open backlog with the fields you need to reason
   about it:
   ```bash
   gh issue list --state open --limit 100 --json number,title,labels,milestone,updatedAt
   ```
   These are the same labels (and, if the repo uses them, milestones) that `/start-issue` routes on
   and `/create-issue` sets — so treat them as the source of truth for area and delivery phase. If
   the repo groups work into phases with milestones, note the **earliest open** one; that is usually
   where the next work lives.

2. **Read the codebase's current status.** Don't recommend from titles alone — check what's actually
   done:
   - Read the repo's roadmap / status doc if one exists (e.g. a plan, roadmap, or `README`) to see
     which phase is in progress.
   - List recently merged work to see momentum and what just landed:
     ```bash
     gh pr list --state merged --limit 15 --json number,title,mergedAt
     ```
   - Map each open issue to its milestone/phase and to any issue it depends on or is blocked by
     (issues often say "depends on #N" in the body — `gh issue view <N>` to confirm before relying
     on it).

3. **Recommend the next issue.** Prefer work that is, in this order: in the **earliest open
   milestone/phase**, **unblocked** (its dependencies are merged), and **self-contained** enough to
   land in one PR. Present:
   - **The top pick** — issue number, title, and 1–2 lines on *why now* (phase, unblocked, scoped).
   - **A couple of alternatives** — each with a one-line reason, so the user can override.
   - Skip issues that are explicitly deferred, blocked, or belong to a later/terminal phase, and say
     so briefly rather than silently dropping them.

4. **Offer to hand off.** End by offering to start the recommended issue:
   > Want me to start on #<N> with `/start-issue <N>`?

   `/start-issue` is the front door that reads the issue, maps its labels to the right convention
   skill(s), and produces a scoped plan. To **file** a new issue instead, use `/create-issue`.

## Output

A short ranked recommendation: the top pick with its reason, a couple of alternatives, and the
`/start-issue <N>` offer. Do not begin implementation from this skill — that starts only once the
user picks an issue and `/start-issue` runs.
