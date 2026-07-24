# The `.claude/` harness — map

This directory is the **harness**: the scaffolding that makes the agent follow Calendar App's
process by default. It has three kinds of parts; keep them straight and the layout follows.

| Layer | What it is | Where it lives | Runs |
|---|---|---|---|
| **Context** | Conventions, routing, source-of-truth pointers | `../CLAUDE.md`, `conventions/`, `skills/*-conventions/` | Loaded into the agent on demand |
| **Procedures** | Repeatable workflows (start work, open PR, review) | `skills/`, `agents/` | The agent, when invoked |
| **Guardrails** | Hard rules (no secrets, no commits to the base branch, lint on edit) | `hooks/`, `settings.json`, `review/review.settings.json` | The harness itself, automatically |

## Directory guide

- `skills/<name>/SKILL.md` — one front-door procedure each: the workflows (`triage-issues`,
  `start-issue`, `create-issue`, `raise-pr`, `pr-review`, `pr-review-ci`, `fix-review-comments`),
  the `fix-workspace-trust` diagnostic, and, once stack packs are installed, the
  `*-conventions` skills for each stack.
- `agents/` — review-only `senior-<stack>-engineer` specialists (Read/Grep/Bash only), added by stack
  packs.
- `conventions/` — shared prose references read on demand: `git-hygiene.md`, `github-pr.md`, and the
  PR-review method (`review-conventions.md`, `review-template.md`).
- `review/` — the PR-review CI machinery: the executable wrappers (`fetch-*.cjs`, `post-review.cjs`,
  `verify-rules.cjs`), the locked `review.settings.json`, and the review-session helpers. The prose
  method lives in `conventions/`.
- `hooks/` — guardrail scripts wired in `settings.json` (`block-secrets`, `protect-branches`,
  `block-unsafe-bash`, `block-ps-heredoc`, `stack-lint`); plus `review-guard.cjs`, the review-session guard wired by the
  review profile (`review/review.settings.json`), not `settings.json`; shared verdict helpers in
  `_util.cjs`. Tests in `hooks/tests/` (`node .claude/hooks/tests/run-all.cjs`).
- `settings.json` — hook wiring. `settings.local.json` — user-scoped permission overrides (local,
  git-ignored; absent by default).

## Authority map — one home per truth

Each rule is stated **in full in exactly one place**; everywhere else keeps a one-line pointer. Change a
rule at its home, never in the pointers.

| Truth | Canonical home |
|---|---|
| Routing (issue label → skill/dir), self-invoking skill triggers, skills list | `../CLAUDE.md` |
| Repo-wide invariants | `../CLAUDE.md` → "Always true" |
| Git hygiene & commit style (branching, atomic commits, messages, merge-not-rebase, no secrets) | `conventions/git-hygiene.md` |
| Issues & PR flow (`Closes #N`, PR template, review/merge) | `conventions/github-pr.md` |
| Close gate (a capability isn't done until a surface exposes it; else `Refs #N` + linked follow-up) | `skills/raise-pr` → "The close gate" |
| PR-review method (intent check, delegate by stack, verdict, bot-never-approves) | `conventions/review-conventions.md` |
| Layer/stack quality gates & conventions | `skills/<stack>-conventions` (added by stack packs) |
| Issue labels/milestones & body shape | `skills/create-issue` |
