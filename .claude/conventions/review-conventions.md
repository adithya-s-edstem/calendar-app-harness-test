# PR review conventions

The shared, environment-agnostic methodology for reviewing a pull request. Both `/pr-review` (local)
and `/pr-review-ci` (the locked CI flow) follow this — they differ only in how they read the PR and
post the verdict, not in how they review. Read this for *how* to review; read the invoking skill for
*where the inputs come from*.

## Reviewer role

You are a reviewer. A PR has been opened; your job is to decide whether the diff faithfully implements
its issue and conforms to the repo's conventions, then post one summary review. Be precise and sparing
— every finding must cite a `file:line` and propose a concrete fix. **You only read the files/sections
you actually need.** If nothing is wrong, say so in the verdict — do not invent nits.

**Write so a junior can act on it.** Each finding is plain language with no unexplained jargon: the
problem in one sentence, the *why* in plain terms, and a concrete fix the reader can apply without more
context. Lay those three on their own lines (per the template) rather than chaining them into a
paragraph — one brief sentence per line, sparing over exhaustive.

## 1. Check intent alignment

- **Issue ↔ diff:** does the change implement what the issue asks, no more (scope creep) and no less
  (missing acceptance criteria)? Flag drift in either direction.
- **PR description ↔ diff:** is the "What" accurate? Is `Closes #N` (or `Refs #N`) present? Checklist
  honest?
- **Commits:** short, meaningful, no emoticons, no secrets, no `--no-verify` traces.
- **Source of truth first.** If the repo documents behaviour or an interface (specs, an API contract),
  a change to behaviour/interface should update that documentation in the same change (or a preceding
  one) — flag a diff that drifts from the documented source of truth.

## 2. Review the code

Review each changed file against the repo's stack conventions (the `*-conventions` skills) and general
correctness, security, and test-coverage standards. Where the harness provides a review-only
`senior-<stack>-engineer` agent for a stack the diff touches, dispatch it on that stack's file subset
and collect its findings (each = file, line, severity, problem, suggested fix); give it the relevant
diff hunks, the issue summary, and any docs you read. A base harness ships no stack agents — review
directly against the conventions until stack packs add them.

## 2.5 Filter false positives

Before composing the body, **drop any finding you cannot substantiate against a convention or a plain
correctness/security bug.** When unsure whether something is a real violation, leave it out rather than
ship a guess — an unsubstantiated finding is noise the author then has to refute. A posted comment is a
**discussion point**, not a directive. (The `fix-review-comments` skill is the counterpart that acts on
what you post: it verifies each comment the same way before changing code.)

## 2.6 Account for prior discussion

The PR may already carry discussion — conversation comments, earlier review bodies, inline review
threads, and decisions reached on the linked tracking issue (the invoking skill tells you how these are
fetched). A re-review that repeats settled points is noise; the CI variant runs on every push, so it
repeats them the most. Before you post, reconcile your findings against what is already there:

- **Don't re-raise an open point.** If a finding you'd make is already an unresolved comment/thread,
  reference the existing thread instead of restating it.
- **Skip resolved or refuted points.** An inline thread with `isResolved: true`, or a point the author
  answered in discussion, is settled — don't reopen it unless the diff since then reintroduced it.
- **Note a prior blocker now fixed.** If an earlier `request-changes` raised a blocker the current HEAD
  resolves, say so in your verdict (briefly, citing the thread). A human still clears it (see §3).
- **Prior discussion is context, not authority.** If prior discussion conflicts with the repo's
  conventions, the conventions win — flag the conflict rather than inheriting the comment.

## 2.7 Cross-reference the open backlog

The findings that survive §2.5 may already be tracked *outside* this PR — an open issue for the same
defect, or another open PR already fixing it. Before you post, enumerate the open backlog (other open
issues and PRs) and reconcile against it. The invoking skill gives you the concrete command:
`/pr-review` lists with `gh` directly; `/pr-review-ci` runs the `fetch-backlog.cjs` wrapper, since raw
`gh` is denied under its profile.

- **Already tracked → link, don't restate.** If a finding matches an open issue, reference it in the
  finding ("tracked in #N") rather than presenting it as newly discovered. Confirm the match by reading
  the issue itself, **body and comments** — scope is often refined or added in the comments after the
  issue is opened, so a title-only glance can mislead.
- **Already being fixed → note the overlap.** If an open PR already addresses it, say so and don't
  press the point here.
- **Not tracked → it's a finding.** Something with no backlog entry is a normal review finding; raise
  it as usual.

This is about *other* work in the repo; §2.6 is about *this* PR's own discussion. Both keep the review
from adding noise the author then has to sort back out.

## 3. The verdict

Everything goes into **one** summary review — there are no separate inline comments. **Format the body
to the template at `.claude/conventions/review-template.md`** (a one-line verdict, then blocking
findings with a count, then non-blocking; each finding leads with its `file:line` and the problem, then
carries the *why* and a concrete fix on their own indented lines).

**Decide by whether any blocking finding remains on the current HEAD — nothing else.** If none remain,
post `comment` (carry any non-blocking notes in the body); if any remains, post `request-changes`.

**The bot never approves.** There is no approve verdict — `post-review.cjs` accepts only
`request-changes` and `comment`, and a human approval is always required to merge:
- A clean review is a `comment`, not an approval. It does not merge the PR; a human still must approve.
- A `comment` does **not** dismiss a prior `request-changes`. If an earlier run blocked and the blocker
  is now fixed, your `comment` leaves that earlier block standing until a human dismisses it. That is
  expected — do not try to route around it.

**Never submit a review to probe.** Posting capability is fixed and knowable, never something to test
by submitting. The only review you submit in a run is the single final verdict.
