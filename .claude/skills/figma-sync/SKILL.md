---
name: figma-sync
description: Sync Calendar App's UI screens to their Figma designs — tokens-first order of work, screen-by-screen design-to-code onto the existing component tree, and the mandatory per-screen visual verification loop (Figma frame render vs live render, iterated to parity in both palettes). Load whenever UI work references a Figma design or a figma.com frame URL is shared.
---

# Figma design sync

Figma is the source of truth for **visuals only** — layout, spacing, type, color, and component
look. It never overrides behaviour: data shapes, business rules, and state stay where they live in
the codebase, and a design-sync PR carries no logic or state changes — only presentation.

## Prerequisites

- A **Figma MCP server must be connected** in this environment — this skill drives it (`get_metadata`,
  `get_variable_defs`, `get_design_context`, `get_screenshot`). If no Figma MCP tools are available,
  stop and get one connected first.
- Before calling the Figma MCP `get_design_context` tool, load the Figma plugin's
  `figma-design-to-code` skill (the plugin makes it mandatory).
- Load your surface's conventions skill alongside this one — all its quality gates and theming rules
  apply:
  - **React / TypeScript** → `react-conventions`

- Each screen needs its frame URL (in Figma: right-click the frame → Copy link to selection). If a
  needed frame link is missing, ask for it — don't guess from file-level context. A URL pointing at a
  *section* overflows the context window — `get_metadata` it, list its top-level frames, and target one
  frame node at a time.

## Order of work: tokens first, then screens

1. **Tokens.** Pull the Figma variables/styles (`get_variable_defs`) and reconcile them with the
   project's theme/token layer and type scale. Fix drift at the theme level first so each screen diff
   stays small. Light and dark palettes are updated together. Access tokens the way the surface does:
   - **React / TypeScript:** CSS custom properties / theme tokens

2. **Screens, one at a time.** For each frame: `get_design_context` + `get_screenshot`, then edit the
   existing screen file in place. Never replace a screen wholesale with generated Figma output — map the
   design onto the existing component tree and shared components, keeping components thin and state where
   it belongs.

## Conventions

- **No raw values from Figma in components.** Colors and text styles go through the theme's tokens. If
  the design uses a value the theme lacks, add the token to the theme first — never hardcode around a
  missing token.
- **Copy goes through the project's i18n/localization path.** Text shown in a frame lands in the
  project's message/localization source and is read from there, never hardcoded from the design.
- **Platform affordances beat pixel-cloning.** Match layout, spacing rhythm, type hierarchy, and color;
  keep the platform's native scroll physics, focus/press states, safe areas, and text scaling. Note each
  deliberate divergence in the PR.
- **Design drift is fixed at the source.** If a frame is behind the product (wrong labels, missing
  states the app has), raise it against the design — don't silently invent or silently follow it.
- **Reuse over regeneration.** A Figma component that corresponds to an existing shared component maps
  to that component; consider a Code Connect mapping when the correspondence will recur.
- **Icons come from the design context's exported SVG asset URLs**, committed to the project's asset
  path — never hand-drawn. `get_screenshot` renders at natural size only (it does not upscale), so it
  cannot produce retina-quality icon rasters. Exported glyphs carry baked design colors: fine for the
  designed palette, a noted divergence in the other one until its frames exist.
- **PR shape:** one PR per flow (theme, auth, a feature area…), never one mega-PR across all screens.
  The PR body links every frame it syncs.

## The close loop: visual verification (mandatory per screen)

A screen is not done when the diff compiles — it is done when the rendered screen matches the frame.

1. **Frame geometry first:** `get_metadata` on the frame node to read its logical size (e.g. 390×844).
   Match the live surface to it so the two images compare 1:1 — comparing across mismatched aspect
   ratios produces noise, not findings.
2. **Reference render:** `get_screenshot` on the frame node; save the export to the scratchpad.
3. **Live render:** drive the screen into the same state the frame shows, then capture it:
   - **Web surface:** capture the rendered page with the `chrome-devtools` skill (a screenshot tool
     call — no shell redirect, so it is byte-safe on every OS).

4. **Diff and fix:** read *both* images back into context in the same step and diff them **region by
   region** — layout, spacing rhythm, color, type hierarchy, iconography, missing states. Turn each
   divergence into a concrete fix, apply it, and re-capture.
5. **Iterate:** repeat the live-render → diff → fix → **re-capture** cycle until the only differences
   left are the noted deliberate divergences. Do not sign off a screen while any un-noted divergence
   remains.
6. **Both palettes:** repeat the capture with the theme toggled — one mode is the default, so the other
   mode's breakage stays invisible unless checked here.
7. **Record:** the PR body carries a per-screen checklist: frame link, frame size, surface used,
   verified in light + dark, deliberate divergences. Screenshots stay local; they are not committed.

Optional regression pin: once a screen is signed off, a snapshot/visual-regression test may pin its
layout. Such a test compares against the committed baseline, not Figma — regenerate baselines only as a
deliberate act when a new design revision is signed off.

## Definition of done

Tokens reconciled at the theme level; each synced screen passed the verification loop in both palettes;
copy in the project's i18n path; PR links its frames and lists divergences. Green on the surface's own
gates:
- **React / TypeScript:** run the `react-conventions` gates.

