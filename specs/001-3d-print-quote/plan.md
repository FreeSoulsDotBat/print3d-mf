# Implementation Plan: 3D Print Quote

**Branch**: `001-3d-print-quote` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-3d-print-quote/spec.md`

## Summary

Build "TruthsForge Print Lab" as three Module Federation apps in the existing pnpm monorepo:
a **host** shell that composes two independently deployed remotes, **catalog** (6 models with a
category filter) and **quote** (live price calculator with breakdown). The catalog announces
selections through a versioned browser-event contract; the quote listens and pre-fills itself.
Each remote shows its own version badge. The host loads remotes lazily behind error boundaries.
Deployed with Zephyr Cloud; the host resolves each remote through its `production` environment so
remote releases and rollbacks happen without rebuilding the host (research R9, R10).

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`), React 19, Node.js 24

**Primary Dependencies**: Rsbuild 1.7 + `@rsbuild/plugin-react`, `@module-federation/rsbuild-plugin`
0.21, `zephyr-rsbuild-plugin` (all already in the template). No new runtime dependencies.

**Storage**: N/A (static, in-memory data)

**Testing**: Node.js built-in test runner (`node --test`) with native TypeScript type stripping (R6)

**Target Platform**: Modern evergreen browsers; deployed to Zephyr Cloud edge (Cloudflare)

**Project Type**: Web front-end — Module Federation micro-frontends (1 host + 2 remotes) in a
pnpm workspace

**Performance Goals**: Price updates < 1 s after input (SC-002) — trivially met by synchronous
pure functions

**Constraints**: No backend; no extra UI/state/router libraries; React shared as singleton; no
deployed URLs in source; English-only UI

**Scale/Scope**: 3 apps, ~15 source files each at most, 6 catalog models, 3 materials

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Pre-design | Post-design |
|-----------|-------|------------|-------------|
| I. Independent Deployability | Each app has its own `build`; no cross-folder imports; remote releases need no host rebuild (environment selectors, R9) | PASS | PASS |
| II. Contract-First Integration | `contracts/exposed-modules.md` + `contracts/events.md`; namespaced event; remotes never import each other; versioning rule for breaking changes | PASS | PASS |
| III. Resilient Composition | Host: `Suspense` + `ErrorBoundary` per remote (R5); each remote has a standalone dev page | PASS | PASS |
| IV. Shared Runtime Discipline | `shared`: only `react`, `react-dom` as singletons; no globals; CSS prefixes per app (R8) | PASS | PASS |
| V. Simplicity & Demo Scope | No backend or extra libraries; pricing and filtering are pure functions with `node --test` tests (R6) | PASS | PASS |
| Constraints: no deployed URL in source | Remotes resolved via `zephyr:dependencies` selectors only | PASS | PASS |
| Quality gates | Root scripts `typecheck`, `test`, `build` defined in this plan | PASS | PASS |

No violations → Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-3d-print-quote/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R10
├── data-model.md        # Phase 1: entities, formulas, seed data
├── quickstart.md        # Phase 1: validation & deploy guide
├── contracts/
│   ├── exposed-modules.md
│   └── events.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
print3d-mf/
├── package.json              # root scripts: dev, build, build:*, typecheck, test
├── pnpm-workspace.yaml       # packages: host, quote, catalog
├── zephyr.config.ts          # org: truthsforge, dependencyUrlMode: selector
│
├── host/                     # print3d-host  (MF name print3d_host, :3000)
│   ├── package.json          # zephyr:dependencies → print3d-catalog@production, print3d-quote@production
│   ├── rsbuild.config.ts     # remotes: print3d_catalog, print3d_quote (localhost manifests); dts: false
│   └── src/
│       ├── index.ts          # import('./bootstrap') — async boundary for shared deps
│       ├── bootstrap.tsx
│       ├── App.tsx           # header + two-column layout
│       ├── RemoteSection.tsx # Suspense + ErrorBoundary wrapper per remote
│       ├── ErrorBoundary.tsx
│       ├── remotes.d.ts      # module declarations from contracts/exposed-modules.md
│       └── App.css           # p3d-host-*
│
├── catalog/                  # print3d-catalog (MF name print3d_catalog, :3002)
│   ├── package.json          # version 1.0.0; scripts: dev, build, typecheck, test
│   ├── rsbuild.config.ts     # exposes ./Catalog; dts: false; define __APP_VERSION__
│   └── src/
│       ├── index.ts / bootstrap.tsx / App.tsx   # standalone page rendering <Catalog />
│       ├── Catalog.tsx       # exposed: filter + cards + selection + version badge
│       ├── models.ts         # seed data (data-model.md)
│       ├── filter.ts         # filterModels() — pure
│       ├── filter.test.ts
│       ├── events.ts         # ModelSelectedDetail + MODEL_SELECTED_EVENT (contract copy)
│       ├── env.d.ts          # declare const __APP_VERSION__: string
│       └── Catalog.css       # p3d-catalog-*
│
└── quote/                    # print3d-quote (MF name print3d_quote, :3001)
    ├── package.json          # version 1.0.0; scripts: dev, build, typecheck, test
    ├── rsbuild.config.ts     # exposes ./Quote; dts: false; define __APP_VERSION__
    └── src/
        ├── index.ts / bootstrap.tsx / App.tsx   # standalone page: <Quote /> + "Simulate catalog selection"
        ├── Quote.tsx         # exposed: form, validation messages, subject, breakdown, badge
        ├── pricing.ts        # MATERIALS, constants, validateQuoteInput(), calculateQuote(), formatUsd() — pure
        ├── pricing.test.ts
        ├── events.ts         # contract copy (listener side)
        ├── env.d.ts
        └── Quote.css         # p3d-quote-*
```

**Structure Decision**: Keep the existing flat monorepo (`host/`, `quote/`, `catalog/` at the
root) created from the Zephyr template; add `catalog/` by mirroring `quote/`. Each app is a full
standalone Rsbuild project (its own `package.json`, config and dev server), which is what makes
independent builds and deploys possible. Template leftovers (`quote/src/Button.tsx`, exposed
`./button`) are replaced by the contract modules.

## Implementation Notes

- **Build order**: root `build` = `build:catalog && build:quote && build:host`.
- **First deploy ordering** (R9 prerequisite): deploy both remotes, create their `production`
  environments in the dashboard, then build the host. Documented in the README and quickstart.
- **Root scripts**: `typecheck` = `pnpm -r typecheck`; `test` = `pnpm -r --if-present test`;
  `dev` = all three apps in parallel.
- **Template cleanup**: remove `./button` exposure and `Button.tsx`; replace placeholder texts;
  rewrite the template README into a project README (architecture, how to run, how to deploy,
  release/rollback flow, link to specs).
- **Follow-up feature (not in this plan)**: `002` — add TPU material to the quote, released as
  quote `v1.1.0` through the promotion flow (demo of independent release).

## Complexity Tracking

No constitution violations to justify.
