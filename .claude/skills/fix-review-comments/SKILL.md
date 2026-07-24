---
name: fix-review-comments
description: Acts on the review comments of an open pull request — verifies each comment's claim against the repo's conventions, weighs fix options with you, then writes the code, commits to the PR's own branch, pushes, and posts one summary reply. Use whenever the user says "fix the review comments on PR X", "there are comments on PR X, fix them", "address the review on this PR", or similar — with a PR number/URL or the PR already in this chat's context. Invoke as "/fix-review-comments 81". This is the counterpart to `/pr-review`, which posts the comments this skill acts on.
---

# Fix review comments

Turn an open PR's review comments into verified, decided, committed fixes, then close the loop with one
reply. You **verify before you change** — a comment is a discussion point, not an order. A claim that
contradicts the repo's conventions gets refuted, not obeyed; a valid claim gets fixed the way *you and
the user agree*; a claim whose fix falls outside this PR's scope is deferred to its own issue/PR.

**Precondition:** `gh` installed and authenticated (`gh auth status`). All commands are plain `gh …` /
`git …` / `node …`, so this skill is identical under PowerShell and bash. This is a local, full-access
skill — there is no locked profile. The repo hooks still apply: commits to `main` are
blocked (`protect-branches.cjs`) and touched files are linted (`stack-lint.cjs`) — fix what they flag,
never `--no-verify`.

## 1. Gather context (read narrowly)

Take the PR number from how you were invoked (`/fix-review-comments 81`, a pasted URL, or the PR in
context). Substitute the literal number for `<PR>`:

```bash
gh pr view <PR> --json number,title,body,headRefName,baseRefName,headRefOid,labels,files,reviews
gh api repos/{owner}/{repo}/pulls/<PR>/comments  --paginate --jq '.[] | {id, path, line, original_line, author: {login: .user.login}, in_reply_to_id, body}'
gh api repos/{owner}/{repo}/issues/<PR>/comments --paginate --jq '.[] | {author: {login: .user.login}, body}'
```

`reviews[]` carries each review's `body`, `author.login`, and `state`; the two `gh api` calls add the
inline (line) comments and the issue-level comments. Collect every open comment into one list. For an
inline comment, use `original_line` to locate it when `line` is `null` (outdated or multi-line comments).
These REST payloads don't carry thread-resolution state — that lives in GraphQL only
(`pullRequest.reviewThreads { isResolved }`) — so skip threads already resolved or answered, or query
`reviewThreads` to filter them, rather than re-addressing settled comments.

From the PR body, extract the linked issue (`Closes #N`) and read it for intent:

```bash
gh issue view <N> --json title,body,labels,milestone
```

Record the viewer login once — you compare it to comment authors at the end:

```bash
gh api user --jq .login
```

## 2. Load only the conventions the PR touches

Map the PR's `labels` (and changed `files`) to the stack-convention skill for the area the PR touches,
using the same routing as `/start-issue`, and load only that. A base harness ships no stack-convention
skills; stack packs add them. Where none is installed, verify against the repo's own conventions. Then
read **only** the files/areas the comments actually reference — not the tree wholesale.

## 3. Verify each comment's claim

For every comment, decide **valid** or **invalid** *before* touching code, and cite what decides it:

- **Valid** — the comment names a real violation of a repo convention (or a plain correctness/security
  bug). Cite the convention or the concrete defect.
- **Invalid** — the comment contradicts the repo's conventions or is a false positive. Cite the
  convention that makes it wrong.
- **Out of scope** — the comment is a fair point but lies outside what this PR's linked issue covers;
  fixing it here would be scope creep. Keep it for step 4 rather than folding it into this PR.

## 4. Decide each comment with the user

- **Valid →** present **multiple ways to fix it**, each with its advantages and disadvantages, and let
  the user choose (use `AskUserQuestion`).
- **Invalid →** offer to **refute** it: draft a short, evidence-cited rebuttal (the convention that
  contradicts the comment) for the summary reply. No code change.
- **Out of scope →** it belongs in its own issue, not this PR. First check whether it is **already
  tracked** — enumerate the open backlog and look for a match:
  ```bash
  gh issue list --state open --limit 100 --json number,title,labels,milestone,updatedAt
  ```
  Confirm a candidate against its body **and comments** (scope is often refined or added in the comments
  after an issue is opened) with `gh issue view <N> --json title,body,comments`. Then:
  - **Already tracked →** don't re-file. Offer to post a short comment on that issue linking this PR
    (`gh issue comment <N>`), so the finding lands where the work is already planned; record it in the
    reply as tracked in #N.
  - **Not tracked →** offer to **file it as a new issue** (use `AskUserQuestion`): hand the comment to
    `/create-issue`, which labels it the repo's way, so it becomes its own plan of record instead of
    bloating this PR.
  - If the user declines either, record it as acknowledged-but-deferred in the reply. Don't change code
    for it here.

Settle every comment before writing any code.

## 5. Apply the chosen fixes on the PR's own branch

Fixes update the existing PR, so work on **its** branch — never a new one:

```bash
git switch <headRefName>
git pull --ff-only
```

If the branch is behind `main`, merge `main` in (do not rebase) per
`.claude/conventions/git-hygiene.md`. Then make the edits. `stack-lint.cjs` lints touched files on the
way through — fix what it flags. Run the checks that apply to the diff (the commands in `/raise-pr`).

Commit atomically with short, imperative messages that name the comment being addressed; stage
selectively (`git add -p`, never `git add -A`); never `--no-verify`. Push to update the PR:

```bash
git push
```

## 6. Post one summary reply

Write the reply body to a file first (a `#` at the start of a body line can trip command-string guards),
then post one comment:

```text
Write  reply-body.md   <- the per-comment resolution summary
```
```bash
gh pr comment <PR> --body-file reply-body.md
```

List each comment's outcome: **Fixed** (+ the commit sha), **Refuted** (+ the one-line reason and the
convention cited), **Filed as #N** (out of scope, newly tracked), or **Tracked in #N** (out of scope,
already in the backlog — linked there). Keep it short and plainly worded.

**Self-review framing:** if every comment you acted on has `author.login` equal to the viewer login from
step 1, the review was your own — open the reply by acknowledging that ("Addressing findings from my own
review of this PR: …"). Otherwise address the reviewer directly. Then remove the local `reply-body.md`.
