---
name: pr-review
description: Reviews an open pull request locally on any platform (Windows/macOS/Linux). Reads the PR with the `gh` CLI, reviews the diff against the issue, the PR description, the commit messages and the repo conventions, then posts a single summary review that cites each finding by file:line with a concrete fix. Invoke with the PR number, e.g. "/pr-review 81". For the automated CI review server, see the `pr-review-ci` skill instead.
---

# PR review (local)

Review an open PR from your own machine and post one summary verdict. **The methodology — what to
check, how to review, and how to decide the verdict — lives in
`.claude/conventions/review-conventions.md`; read it.** This skill only covers the local I/O: how you
read the PR and how you post.

**Precondition:** `gh` must be installed and authenticated (`gh auth status`). Every command below is
plain `gh …` / `node …`, so this skill is identical under PowerShell and bash. There is no locked
permission profile and no injected environment — you talk to GitHub directly.

## 1. Gather context (read narrowly)

Take the PR number from how you were invoked (`/pr-review 81`, or a pasted PR URL). Substitute the
literal number for `<PR>`:

```bash
gh pr view <PR> --json number,title,body,headRefName,baseRefName,headRefOid,labels,commits,files
gh pr diff <PR>
```
Read the PR's **existing discussion** so you don't re-raise settled points (see the conventions file,
"Account for prior discussion"). One GraphQL query returns all three PR surfaces — conversation
comments, review bodies (any state), and inline review threads with their `isResolved` flag:
```bash
gh api graphql -f owner='<owner>' -f name='<repo>' -F pr=<PR> -f query='
query($owner: String!, $name: String!, $pr: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $pr) {
      comments(first: 100) { nodes { author { login } createdAt body } }
      reviews(first: 100) { nodes { author { login } state submittedAt body } }
      reviewThreads(first: 100) {
        nodes {
          isResolved
          isOutdated
          comments(first: 100) { nodes { author { login } path line originalLine body } }
        }
      }
    }
  }
}'
```
`gh api graphql` does **not** fill the `{owner}`/`{repo}` placeholders (those work only on REST paths),
so pass them explicitly — read them once with `gh repo view --json owner,name` and substitute the
literal `owner.login` and `name` into the command (don't use `$(…)` command substitution — it isn't
cross-platform).
From the PR body, extract the linked issue (`Closes #N`) and read it — and any other issue the PR
references. Include `comments`, which carry decisions reached on the tracking issue:
```bash
gh issue view <N> --json title,body,labels,milestone,comments
```
Then read **only** the files the issue/PR reference — not the tree wholesale.

To read a changed file in full (for the definitions a changed line depends on), fetch it at the PR head
without checking the branch out. This returns raw content and works on every platform (no `base64`
shell step) — use `headRefOid` from step 1 as `<sha>`:
```bash
gh api -H "Accept: application/vnd.github.raw" "repos/{owner}/{repo}/contents/<path>?ref=<sha>"
```

## 2. Review

Follow `.claude/conventions/review-conventions.md`: check intent alignment (§1), review the code (§2) —
delegating to any `senior-*` agent the harness provides — then filter and frame the findings before
posting (§2.5). Give each agent the relevant diff hunks, the issue summary, and any docs you read; the
agents can also fetch any file they need with the same `gh api … raw` command via Bash.

Before posting, cross-reference the surviving findings against the open backlog (§2.7) so you **link**
anything already tracked rather than re-raise it. Pull the open issues and PRs:
```bash
gh issue list --state open --limit 100 --json number,title,labels,milestone,updatedAt
gh pr list    --state open --limit 50  --json number,title,headRefName
```
When a finding looks like it matches an open issue, confirm against the issue's body **and comments**
(scope is often added there after it's opened) before linking it: `gh issue view <N> --json
title,body,comments`.

## 3. Post the review

Build the single summary body to the template at `.claude/conventions/review-template.md`, then post it.
Write the body to a file first — `post-review.cjs` reads the body from a file, never from a command
argument:

```text
Write  review-body.md   <- the full summary
```
```bash
node .claude/review/post-review.cjs request-changes <PR> --body-file review-body.md   # any blocking findings on HEAD
node .claude/review/post-review.cjs comment          <PR> --body-file review-body.md   # no blocking findings
```

`review-body.md` (repo root) is the wrapper's default body path when `REVIEW_BODY_FILE` is unset, and
it is gitignored. The `post-review.cjs` wrapper is the one piece of the CI harness reused locally: it
enforces that the bot **never approves** (it accepts only `request-changes` and `comment`) and prints
the resulting review state back to you. Decide the verdict by whether any blocking finding remains on
HEAD — see the conventions file. That single verdict is the only thing you post.

Then clean up the local body file — only once a review pinned to the PR's current HEAD is confirmed
on GitHub:

```bash
node .claude/review/cleanup-review.cjs <PR>
```
It refuses to delete `review-body.md` until that review exists, so a failed post leaves the body in
place for a retry.
