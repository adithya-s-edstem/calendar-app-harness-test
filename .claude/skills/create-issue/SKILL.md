---
name: create-issue
description: Files a GitHub issue the way this repo requires — the right labels and (if the repo uses them) milestone, plus a structured body with acceptance criteria — from a description or the current chat context. Use whenever the user says "create an issue", "file an issue", "open an issue", "raise a ticket", "log this as a bug", "track this", "add this to the backlog", or similar, even if they never type the command. Invoke as "/create-issue". Pairs with `/start-issue`, which picks the issue back up to work on.
---

# Create an issue

Issues are this repo's plan of record — every PR `Closes #N`. This skill turns a bug, a need, or a
loose idea into one well-formed issue: correctly labelled and scoped enough that `/start-issue` can
pick it up later. Creating an issue is outward-facing — **draft it, confirm with the user, then
create.**

**Precondition:** `gh` installed and authenticated (`gh auth status`). All commands are plain `gh …`,
identical under PowerShell and bash.

## 1. Gather what the issue is about

Take the substance from how you were invoked — the user's description, or the bug/idea already in this
chat's context (e.g. an out-of-scope review comment handed off by `/fix-review-comments`). If the core
problem or the desired outcome is unclear, ask before drafting — don't invent acceptance criteria.

Then check the open backlog for a **duplicate** before drafting — a second issue for something already
tracked just fragments the discussion:
```bash
gh issue list --state open --limit 100 --json number,title,labels,milestone,updatedAt
```
If a candidate looks like the same thing, read its body **and comments** (`gh issue view <N> --json
title,body,comments`) — a scope change or addition often lands in the comments, so the existing issue
may already cover more (or less) than its title suggests. If it is a duplicate, don't open a new one:
offer to add the new detail as a comment on the existing #N (`gh issue comment <N>`) and point the user
there instead. (If a stray duplicate was already filed, close it with the `duplicate` label.)

## 2. Classify it against the repo's labels

Pick from the **actual** label set (confirm the labels still exist with `gh label list` if unsure). A
generic starting set is:

- `bug` — something is broken.
- `feature` — new user-facing capability.
- `chore` — maintenance, refactor, tooling, or dependency work.
- `infra` — CI, build, deploy, or repo plumbing.
- `docs` — documentation.

These are the same labels `/start-issue` routes on. An issue may carry several. If the repo uses
GitHub milestones to group work into delivery phases, set the appropriate milestone too (list the open
ones with `gh api repos/{owner}/{repo}/milestones`); default to the earliest open one that fits unless
the user says otherwise.

If the issue clearly belongs to a delivery phase that has **no** matching milestone yet, don't force it
into an ill-fitting one — offer to create the milestone. Creating one is outward-facing, so propose the
name and confirm with the user before filing it:

```bash
gh api repos/{owner}/{repo}/milestones --method POST --field title="<name>"
```

Only create a milestone when the repo already organises work this way and none fits — never introduce
milestones into a repo that doesn't use them.

When the issue delivers a user-facing feature, decide up front whether a surface will expose it in the
same unit of work. A capability that no surface yet reaches is not a shipped feature — say so in the
body and plan the downstream follow-up. The capability isn't done until a surface exposes it (the close
gate in `/raise-pr`).

## 3. Draft title and body

Short, specific, imperative title (no trailing period). Write the body to a file first (a `#` at the
start of a body line can trip command-string guards), in this shape:

```text
Write  issue-body.md
```
Body sections:
- **Context / problem** — one or two sentences: what's wrong or needed, and why.
- **Acceptance criteria** — a short checklist of what "done" means, concrete enough to verify.
- **References** — any related issue/PR or the code area involved. Omit if none.

## 4. Confirm, then create

Show the user the drafted title, labels, milestone (if any), and body, and confirm before filing. Then:

```bash
gh issue create --title "<title>" --body-file issue-body.md --label "<label>" --label "<label>"
```

Pass one `--label` per label; add `--milestone "<name>"` if the repo uses milestones. Report the
created issue number and URL, then remove the local `issue-body.md`.

## Output

End with the issue number/URL and its labels (and milestone, if set). If the user will work on it now,
point them to `/start-issue <N>`.
