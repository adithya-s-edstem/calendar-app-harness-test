---
name: python-conventions
description: Conventions for the Python code in backend/ of the Calendar App repository. Covers the quality gates (Ruff lint + format, MyPy strict, Bandit, pytest coverage), module decomposition, typing/validation, and test style. Load for any `backend`-labelled issue or work under backend/.
---

# Python conventions (`backend/`)

The Python code under `backend/` follows these conventions. This skill is the single source of
truth for the stack's rules — the thin router in `CLAUDE.md` points here, and the
`senior-python-engineer` reviewer applies it. Load it on demand for backend work; do not inline it
into `CLAUDE.md`.

## Quality gates (enforced by CI; non-negotiable)

| Tool | Setting |
|---|---|
| Dependencies | managed via your package manager (uv / Poetry / pip); commit the lockfile |
| Ruff (lint) | `ruff check` clean — imports sorted, no unused/undefined names |
| Ruff (format) | `ruff format --check` clean — the formatter of record |
| MyPy | strict definitions — annotate everything; no stray `Any` without justification |
| Bandit | security lint over the source tree |
| pytest | tests green with a coverage gate |

> **Package manager.** These gates are package-manager-neutral. Run them through the
> manager `backend/` uses, and commit the lockfile:
>
> - **uv** — `uv sync`, then `uv run ruff check .` / `uv run mypy .` / `uv run pytest`. Commit `uv.lock`.
> - **Poetry** — `poetry install`, then `poetry run ruff check .` / `poetry run mypy .` / `poetry run pytest`. Commit `poetry.lock`.
> - **pip** — install into a venv (`pip install -e ".[dev]"`), then `ruff check .` / `mypy .` / `pytest` — the tools must be pinned as dev dependencies and on `PATH`. Pin and commit `requirements*.txt`.
>
> Whichever you use, the tool commands (`ruff check`, `ruff format --check`, `mypy`, `bandit`, `pytest`)
> are the same — only how they are installed and invoked differs, and CI runs the exact same gates.

Run all gates locally before a PR — the same commands CI runs, through your package manager (see the
list above), from `backend/`.

## Structure & design

- **Cohesive modules.** Group by domain with explicit boundaries; no cross-module reach-through
  into another module's internals. Keep functions small and single-responsibility.
- **Typing & validation.** Validate at the edges (Pydantic or equivalent) and keep strict typing
  throughout; do not reach for `Any` escape hatches to silence the type checker.
- **Fail loud.** When an input or upstream response violates its expected shape, validate at the
  boundary and fail fast — never add silent field renames, normalizers, adapter layers, or `??`-style
  fallbacks that mask a defect. Fix it at the source.
- **Secrets come from the environment** — never hardcoded (the secrets hook blocks them anyway).

## Tests

- pytest, Given/When/Then structure, names like `test_<outcome>_when_<condition>`.
- Cover the behaviour you changed and its failure paths explicitly, not just the happy path.
- Keep the coverage gate green; treat the tests as part of "done", not an afterthought.

## Definition of done

pytest green; `mypy` strict, `ruff check`, `ruff format --check`, and `bandit` all clean; the change
is covered by tests and conforms to the module boundaries above.
