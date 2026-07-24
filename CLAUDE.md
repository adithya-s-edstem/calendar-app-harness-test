# CLAUDE.md

Thin router for the Calendar App repository. This file is intentionally small and stays loaded
every session. **It does not pull in stack conventions** — those load on demand. When you pick up an
issue, run `/start-issue <N>` first; it reads the issue, maps its labels to the right skill(s), and
loads only what that work needs. Do not pre-read the convention skills "just in case".

## What this repo is

**Calendar App** — a calendar application with a FastAPI backend and a React web client

## Documentation

Product documentation lives in `docs/`.

## How work is organised

- **Tasks = issues**, labelled by layer/stack. Every change lands via a PR from a branch;
  `main` stays releasable; every PR says `Closes #N`.

## Routing — load only what the issue needs

Whenever work starts from a GitHub issue — a pasted issue URL or number, or a request like "work on
this", "do this", "pick up #N" — run `/start-issue <N>` **first**, even if the user never typed the
command. It reads the issue and its comments, maps the issue's labels to the right skill(s), and
applies this table:

| issue label | stack / layer | dir | load |
|---|---|---|---|
| `backend` | Python | `backend/` | skill `python-conventions` |
| `frontend` | React / TypeScript | `frontend/` | skill `react-conventions` |

To decide **what to work on next** — "what's next", "triage the backlog", "which issue should I do" —
run `/triage-issues`; it surveys the open issues, reads the codebase status, and recommends one to
start. To **create** an issue — "create an issue", "file an issue", "raise a ticket" — run
`/create-issue`, even if the user never typed the command. To **review** a pull request — "review
this PR" or a pasted PR URL — run `/pr-review <N>` (the local, cross-platform reviewer; it talks to
`gh` directly). To **act on the review comments** of a PR, run `/fix-review-comments <N>`. Merge a PR
manually once it is approved and green (see `.claude/conventions/github-pr.md`).

## Skills available

- `/triage-issues` — survey the open backlog, read codebase status, and recommend the next issue.
- `/create-issue` — file an issue the repo's way (labels, milestone, acceptance criteria).
- `/start-issue <N>` — front door: scope an issue and load its conventions.
- `/raise-pr` — open a PR the right way (template, `Closes #N`, suites, commit hygiene, close gate).
- `/pr-review <N>` — review an open PR locally on any platform (uses `gh` directly).
- `/pr-review-ci` — the locked CI-server variant of the review, invoked only by the workflow.
- `/fix-review-comments <N>` — act on a PR's review comments: verify each claim, fix or refute, reply.
- `/fix-workspace-trust` — repair the workspace-trust flag when `additionalDirectories` are ignored.

Shared references (read by the skills/agents, not auto-loaded): `.claude/conventions/git-hygiene.md`,
`.claude/conventions/github-pr.md`, `.claude/conventions/review-conventions.md`. The harness layout
and the authority map — which file owns which rule — are in `.claude/README.md`.

## Guardrails (hooks)

`.claude/hooks/` block secret/env leakage and unsafe shell commands, prevent commits to
`main`, warn on edits to protected paths, and lint touched files per stack. They fire
automatically — if one blocks you, fix the cause; do not work around it.

## Always true

Repo-wide invariants. Where a rule has a detailed home, this section states it once and points there
(see `.claude/README.md` for the full authority map).

- **Paths are repo-root-relative.** Every file path in the harness (`.claude/…`, …) is written
  relative to the repository root — resolve them from the repo root.
- **Git hygiene & commit style govern all work** — branching, atomic commits, short imperative
  messages (no emoticons), merge-`main`-don't-rebase, no secrets:
  `.claude/conventions/git-hygiene.md`.

