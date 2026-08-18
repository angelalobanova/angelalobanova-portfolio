# Development Standard — Angela Lobanova Portfolio

These rules are **permanent and binding for every task** in this repository.
They were set by Angela on 2026-07-30 and outrank convenience, defaults and
personal preference. When a request and these rules appear to conflict, stop and
ask rather than guess.

The bar: **an award-winning digital experience, not a template.**

---

## 1. Design

- Minimal, premium and timeless.
- **Black is the primary background.**
- The interface must never compete with the artwork.
- Every animation should feel elegant and intentional.
- Avoid visual noise.
- Large whitespace.
- Strong typography.
- High-end digital agency quality.

## 2. Code

- Always write production-ready code.
- Never place everything inside one component.
- Keep components small and reusable.
- Prefer composition over duplication.
- Strong typing everywhere.
- Clean folder organization.
- Keep animations isolated when possible.
- Optimize for performance.

## 3. Animation

- Every animation must run at **60 FPS**.
- Use GPU-friendly transforms.
- Prefer `transform` and `opacity` over layout changes.
- Avoid unnecessary re-renders.
- Keep transitions smooth and cinematic.
- **Motion should feel expensive, never playful.**

## 4. Portfolio Context

This website represents **Angela Lobanova**.

- It is **not** a company website. It is a **personal portfolio**.
- **The projects are the heroes.**
- The interface exists only to showcase the work.

Planned pages:

| Page                      | Status      |
| ------------------------- | ----------- |
| Home                      | not started |
| About                     | not started |
| Fullscreen Project Viewer | not started |

---

## Applying the standard

Concrete engineering consequences of the rules above. This section is guidance
for _how_ to comply; sections 1–4 are the authority on _what_ to comply with.

### Design

- Use the semantic colour aliases in `src/styles/theme.css` (`bg-surface`,
  `text-content`, `text-content-muted`). Never hard-code a hex or `oklch()`
  value in a component.
- Whitespace comes from the `--spacing-section*` and `--spacing-gutter` tokens,
  not from ad-hoc margins.
- "Interface must never compete with the artwork" ⇒ chrome stays quiet by
  default: no persistent borders, badges, shadows or decorative flourishes
  around project media. When in doubt, remove it.
- No new colour, type step or easing curve without adding it to `theme.css`
  first. A one-off value in a component is a bug.

### Code

- One component per folder with a barrel `index.ts`; co-locate its sub-parts.
- A component that renders **and** orchestrates animation **and** fetches or
  derives data is three components.
- No `any`, no non-null `!` assertions, no unchecked casts. `strict` plus
  `noUncheckedIndexedAccess` are on — satisfy them honestly.
- Content and copy live in `src/data/`, typed against `src/types/`.
- Animation logic belongs in `src/animations/` or a dedicated hook in
  `src/hooks/` — not inline in a presentational component.
- `npm run validate` must pass before any task is called done.

### Animation

- Animate **only** `transform` and `opacity`. Never animate `width`, `height`,
  `top`, `left`, `margin` or anything else that triggers layout.
- Drive per-frame values through refs and imperative GSAP calls. Never put
  animation state in `useState` — that re-renders on every frame.
- Every GSAP timeline, ScrollTrigger, observer and Lenis instance must be
  cleaned up on unmount. Leaked timelines are the usual cause of jank.
- Use `will-change` / the `gpu` utility only for the duration of a transition,
  then release it. Permanently promoted layers cost memory and can _reduce_ FPS.
- Reach for the shared motion vocabulary in `src/styles/theme.ts` (easings,
  durations, stagger) so the whole site moves as one system. "Expensive, never
  playful" ⇒ favour long, decelerating curves (`outExpo`, `outQuart`); no bounce,
  no elastic, no overshoot.
- Honour `prefers-reduced-motion` in JS-driven motion via the
  `usePrefersReducedMotion` hook. CSS transitions are already neutralised in
  `src/styles/base.css`.
- Verify smoothness by actually running it, not by assuming.

### Scope

Implement exactly what was asked. Do not build ahead into the next page or
section, and do not modify finished work unless asked. Surface conflicts and
open questions instead of resolving them silently.

---

## Resolved decisions

**Russian typography is applied at render time.** `utils/typeset()` binds short
prepositions and conjunctions to the following word, keeps numbers with their
units and stops an em dash starting a line. It runs inside `ProjectHeader`, so
it covers every description that exists and every one added later — do **not**
bake non-breaking spaces into the copy in `data/showcase.ts`. Widows, orphans
and line balance are handled by `text-wrap: pretty` on the block; CSS can look
ahead across a paragraph, a string cannot.

**Background is true black.** `--color-ink-950` is `#000000` (confirmed
2026-07-30). It is not a tinted near-black: the intro film and project media sit
directly on it, and any lift shows as a halo around full-bleed video. Do not
tint it.
