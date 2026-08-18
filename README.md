# Angela Lobanova — Portfolio

Premium portfolio site for AI Designer Angela Lobanova.

## Stack

| Concern       | Choice                                  |
| ------------- | --------------------------------------- |
| Framework     | React 19 + TypeScript (strict)          |
| Build         | Vite 8                                  |
| Styling       | Tailwind CSS v4 (CSS-first `@theme`)    |
| Routing       | React Router v8 (`createBrowserRouter`) |
| Animation     | GSAP + Framer Motion                    |
| Smooth scroll | Lenis                                   |
| Icons         | Lucide React                            |
| Quality       | ESLint (type-aware) + Prettier          |

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

## Scripts

| Script              | Purpose                                     |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Dev server with HMR                         |
| `npm run build`     | Typecheck, then production build to `dist/` |
| `npm run preview`   | Serve the production build locally          |
| `npm run typecheck` | `tsc` only                                  |
| `npm run lint`      | ESLint (`lint:fix` to autofix)              |
| `npm run format`    | Prettier write (`format:check` to verify)   |
| `npm run validate`  | Typecheck + lint + format check             |

Run `npm run validate` before every commit.

## Architecture

```
src/
├── assets/          images, videos, icons, fonts (self-hosted)
├── components/      one folder per component, barrel-exported
│   ├── Hero/
│   ├── Navigation/
│   ├── ProjectCarousel/
│   ├── ProjectViewer/
│   ├── About/
│   └── UI/          shared primitives
├── pages/           route-level components (default export, code-split)
├── layouts/         page shells (MainLayout)
├── routes/          paths.ts (URL constants) + router.tsx (route table)
├── hooks/           reusable stateful logic
├── animations/      GSAP timelines & Framer variants
├── data/            content and copy — never inline in components
├── styles/          index.css entry, theme.css tokens, base, utilities
├── types/           shared domain types
└── utils/           pure helpers
```

### Conventions

- **`@/` alias** maps to `src/`. Always prefer it to `../../..`.
- **Design tokens live in `src/styles/theme.css`.** Every colour, type step,
  spacing value, easing curve and z-index layer is a token, exposed as a
  Tailwind utility. Never hard-code a raw value in a component.
- **`src/styles/theme.ts`** mirrors the motion-related tokens for GSAP and
  Framer Motion, which cannot read Tailwind utilities. Keep the two in sync.
- **Prefer semantic colour aliases** (`bg-surface`, `text-content-muted`) over
  raw scale steps (`bg-ink-950`) so a palette change stays a one-line edit.
- **Pages default-export** so `React.lazy` can code-split them; everything else
  uses named exports.
- **Content belongs in `src/data/`,** typed against `src/types/`.
- **Routes are declared once** in `src/routes/paths.ts`.
- **Motion must respect `prefers-reduced-motion`** — CSS transitions are
  neutralised globally in `base.css`; JS-driven motion must branch on the
  `usePrefersReducedMotion` hook.

## Status

Foundation only. No UI, Hero section or animations have been built yet — GSAP,
Framer Motion and Lenis are installed but intentionally not wired up.
