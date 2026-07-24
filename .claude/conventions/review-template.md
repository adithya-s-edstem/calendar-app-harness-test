# PR review body template

The body the review skills (`/pr-review` and `/pr-review-ci`) write before posting follows this shape.
It is one self-contained summary — there are no separate inline comments. Fill the sections in this
order and drop any that are empty.

Formatting: cite every finding by `file:line` so the reader can jump straight to it. Give each section
(Verdict, Blocking, Non-blocking) its own `##` heading — the body is posted with `--body-file`, so a
`#` at the start of a line is safe (the body never becomes part of a shell command string). Be precise
and sparing; if nothing is wrong, say so in the verdict and omit the finding sections. Do not invent
nits.

Keep it short and **junior-readable**: one sentence each for the problem, the *why*, and the fix — laid
out on their own lines (see the shape below), not chained into one paragraph. Plain language, no jargon a
newcomer couldn't follow, and a concrete code snippet over prose where it's clearer. Brief per line keeps
the whole body scannable.

---

## Verdict

<one line — **FAIL** if any blocking finding remains on HEAD, otherwise **PASS**>

## Blocking (<count>)

<correctness, security, regression, contract break>

- **`<file>:<line>`** — <the problem, one sentence>
  - **Why:** <plain-language reason, one line>
  - **Fix:** <concrete fix or snippet>

## Non-blocking (<count>)

<style, suggestions>

- **`<file>:<line>`** — <the suggestion, one sentence>
  - **Fix:** <concrete fix>
