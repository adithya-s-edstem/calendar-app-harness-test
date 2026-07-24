---
name: react-conventions
description: Conventions for the React + TypeScript app in frontend/ of the Calendar App repository. Covers the quality gates (TypeScript strict, ESLint, Prettier, Vitest), component/state architecture, and accessibility. Load for any `frontend`-labelled issue or work under frontend/.
---

# React conventions (`frontend/`)

The React + TypeScript app under `frontend/` follows these conventions. This skill is the single
source of truth for the stack's rules — the thin router in `CLAUDE.md` points here, and the
`senior-react-engineer` reviewer applies it. Load it on demand for frontend work; do not inline it
into `CLAUDE.md`.

## Quality gates (enforced in CI + stack-lint)

| Tool | Setting |
|---|---|
| TypeScript | `strict: true`; no `any` without justification |
| ESLint | `eslint:recommended` + `@typescript-eslint` + `react-hooks`; CI fails on error |
| Prettier | the formatter of record; `--check` in CI |
| Vitest + Testing Library | unit/component tests; meaningful coverage on logic |

Run locally before a PR (mirrors CI):
```bash
cd frontend && npm run lint && npm run prettier-check && npm run typecheck && npm test
```

> **Package manager.** The gates are the same on every manager — only the runner prefix differs
> (`npm run …` / `pnpm run …` / `yarn …`). Use the one `frontend/` is set up for and commit its
> lockfile (`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock`); the tool commands are unchanged.

## Architecture & design

- **Fail loud on bad data.** If the API diverges from what the client expects (wrong field name, wrong
  shape, missing data), validate at the boundary and fail fast — never add field renames, normalizers,
  adapter layers, `??` fallbacks, or `any`-casts to absorb an upstream bug. Fix it at the source.
- **Component design (SOLID/DRY):** small, single-responsibility components; presentational vs.
  container separation; co-locate component + test. Lift state only as far as needed; prefer a
  server-state library (e.g. TanStack Query) over hand-rolled fetch effects; avoid prop drilling and
  unnecessary global state.
- **Hooks discipline:** follow the rules of hooks; memoize deliberately, not reflexively; clean up
  effects; keep derived state out of effects.
- **Accessibility & i18n:** semantic, keyboard-navigable, labelled controls; externalise user-facing
  strings rather than hardcoding them.
- **Secrets:** never bundle API keys/secrets into the client; the secrets hook will block them.

## Definition of done

`lint` + `typecheck` + `test` green; TypeScript strict with no unjustified `any`; components are
accessible; no upstream defect masked client-side.
