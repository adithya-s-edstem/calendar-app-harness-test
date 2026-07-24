# Git hygiene

Shared reference, read on demand by `/start-issue`, `/raise-pr` and the review agents. Not
auto-loaded, but it governs **every** change on the repo — from the first commit on a branch, not
just at PR time.

## Branches

- `main` stays releasable at all times. **Never commit directly to `main`**
  (a hook blocks it).
- One branch per issue. Name it `<type>/<short-slug>` where `<type>` ∈
  `feat | fix | chore | docs | test` and the slug is a short kebab of the issue title.
- Branch from an up-to-date `main`; keep branches short-lived.

```bash
git switch main && git pull --ff-only
git switch -c feat/rate-limit-login
```

## Commits

- Short, meaningful, **imperative** subject lines ("Add rate limiting to login"), no trailing
  period, no emoticons anywhere.
- **Atomic commits — do not dump the whole change as one commit.** Each commit is one coherent,
  self-contained step that builds and passes on its own, with a message describing *that* step. Split
  a task along its natural seams, e.g. schema change → logic → tests → docs, or refactor first then
  behaviour change. A reviewer should be able to read the diff commit-by-commit and follow the
  reasoning; `git revert` of any single commit should make sense.
- Stage selectively so unrelated edits don't ride along — never blanket `git add -A`.

```bash
git add -p                                  # stage hunk-by-hunk
git commit -m "Add rate limiting to login"
```

- Squash only true WIP/fixup noise (typos, "oops") before opening the PR — keep the meaningful steps
  as separate commits; don't collapse a multi-step change into one.
- Body (optional) explains *why*, wrapped ~72 cols. Reference the issue when useful.
- **Never** `--no-verify` / skip hooks. **Never** commit secrets, credentials, or `.env` values
  (use `.env.example` with placeholders).
- Do not rewrite shared history. Prefer a new commit over amending a pushed branch; if you truly must
  update a pushed branch, use `--force-with-lease`, never `--force`, and never on `main`.

```bash
git push --force-with-lease                 # only as a last resort, on your own pushed branch
```

## Keeping a branch in sync with `main`

When your branch drifts behind `main`, **merge `main` into your branch — do not
rebase.** Rebasing a branch that has been pushed (or that someone else may have based work on) rewrites
its history and forces everyone else to recover from it; a merge preserves history, is safe to repeat,
and never strands a collaborator.

```bash
git switch main && git pull --ff-only
git switch feat/rate-limit-login
git merge main                    # resolve any conflicts, then commit the merge
```

## Before you push

- `git status` clean; no stray debug files, large binaries, or generated artifacts.
- Run the checks that apply to your diff (see `/raise-pr`), including the harness hook tests
  (`node .claude/hooks/tests/run-all.cjs`).
- Your branch is up to date with `main` — merge it in if it has drifted (see above).

```bash
git status
git push -u origin HEAD
```
