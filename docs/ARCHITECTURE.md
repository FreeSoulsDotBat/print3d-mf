# Architecture — TruthsForge Print Lab

This document explains **how the application is organized, how it works at runtime, how it is
deployed with Zephyr Cloud, and why each decision was made**. Detailed decision records with
alternatives live in [`specs/001-3d-print-quote/research.md`](../specs/001-3d-print-quote/research.md)
(referenced below as R1–R11); the non-negotiable rules are in the
[constitution](../.specify/memory/constitution.md).

---

## 1. Goals and constraints

| Goal | How it shaped the design |
|------|--------------------------|
| Demonstrate **Module Federation + Zephyr** with Zephyr's default cloud | One host + two remotes; every app has `withZephyr()`; no custom infrastructure |
| Each micro-frontend must be **independently deployable and releasable** | Separate builds, environment-based remote resolution, no cross-app imports |
| A real (if small) product, not a "hello world" | Catalog + quote calculator with real business rules and a cross-app flow |
| Production-minded | Resilience to a remote being down, versioned contracts, tests, visible versions |
| Keep it simple | No backend, no extra runtime libraries, static data |

## 2. System overview

```mermaid
flowchart LR
  user([Customer browser])
  subgraph Zephyr Cloud edge
    hostEnv["host · production env"]
    catEnv["catalog · production env"]
    quoteEnv["quote · production env"]
  end
  user --> hostEnv
  hostEnv -- "remoteEntry.js (runtime)" --> catEnv
  hostEnv -- "remoteEntry.js (runtime)" --> quoteEnv
  catEnv -. "window event<br/>print3d:catalog:model-selected" .-> quoteEnv
```

| App | Responsibility | Owns | Exposes | Talks to |
|-----|----------------|------|---------|----------|
| **host** (`print3d_host`) | Page shell: header, layout, loading/error states | Nothing of the business | — | Loads both remotes |
| **catalog** (`print3d_catalog`) | Browse and filter models, announce a selection | Models, categories | `./Catalog` | Emits `model-selected` |
| **quote** (`print3d_quote`) | Price calculation, validation, breakdown | Materials, prices, pricing rules | `./Quote` | Listens to `model-selected` |

**Domain ownership is strict**: the catalog knows models but not prices; the quote knows prices
but not models; the host knows neither. Each remote could be owned by a different team.

## 3. Repository structure

```text
print3d-mf/
├── host/  catalog/  quote/     # three complete Rsbuild apps (own package.json, config, dev server)
├── package.json                # orchestration scripts only (dev, build, typecheck, test)
├── pnpm-workspace.yaml         # workspace + supply-chain policies
├── zephyr.config.ts            # Zephyr org + remote URL mode, shared by all apps
├── specs/                      # Spec-Driven Development artifacts (spec, plan, research, contracts, tasks)
└── .specify/memory/constitution.md
```

**Why a monorepo with no shared packages?** One repository is convenient for a reviewer and keeps
tooling consistent, but nothing in it couples the apps at build time: each app builds and deploys
alone (`pnpm --filter=<app> build`). The only things the apps share are **contracts written as
documents** (`specs/*/contracts/`); each app keeps its own tiny copy of the event type (R2). A
`packages/contracts` types package is the natural next step once more teams consume the same
contract.

## 4. Module Federation setup

Each app uses `@module-federation/rsbuild-plugin` (Module Federation 2 on Rspack).

| Setting | Host | Remotes | Why |
|---------|------|---------|-----|
| `name` | `print3d_host` | `print3d_catalog` / `print3d_quote` | Runtime identifier (must be a valid JS identifier) |
| `exposes` | — | `./Catalog` / `./Quote` | The **public API** of each remote; documented in [contracts/exposed-modules.md](../specs/001-3d-print-quote/contracts/exposed-modules.md) |
| `remotes` | `localhost:3002/3001` manifests | — | Dev only; Zephyr rewrites them on deploy (§7) |
| `shared` | `react`, `react-dom` as `singleton` | same | Two Reacts on one page break hooks; nothing else is shared to avoid version coordination (Constitution IV) |
| `shareStrategy` | `loaded-first` | — | Resilience (§6) |
| `dts` | `false` | `false` | Auto type generation fails on Windows; remote types declared by hand in `host/src/remotes.d.ts` (R3) |
| `output.assetPrefix` | — | `auto` | Remote chunks load relative to wherever the remote is served (localhost or edge) |

**Async boundary.** Every app's entry is `index.ts → import('./bootstrap')`. The dynamic import
gives the Module Federation runtime a moment to initialize the shared scope (decide which `react`
instance to use) **before** any app code imports React.

## 5. What happens at runtime

```mermaid
sequenceDiagram
  participant B as Browser
  participant H as Host (production env)
  participant MF as MF runtime (in host)
  participant Q as Quote remote (production env)
  B->>H: GET index.html + host JS
  H->>H: index.ts → import('./bootstrap') (shared scope init)
  H->>B: render header + layout
  Note over H: <RemoteSection> = Suspense + ErrorBoundary
  H->>MF: React.lazy → import('print3d_quote/Quote')
  MF->>Q: GET remoteEntry.js (URL written by Zephyr at build)
  Q-->>MF: container (exposes ./Quote)
  MF->>Q: GET chunk for ./Quote (+ its CSS)
  MF-->>H: Quote component (uses host's React singleton)
  H->>B: render Quote (Suspense resolves)
```

The catalog follows the same path in parallel. While a remote loads, its section shows a loading
state; if it fails, only that section shows an "unavailable" message.

## 6. Resilience

Goal: **one remote down must never take the page down** (Constitution III, spec FR-003).

1. **Per-section isolation** — `host/src/RemoteSection.tsx` wraps each remote in `Suspense`
   (loading) and a small `ErrorBoundary` class component (failure) (R5).
2. **`shareStrategy: 'loaded-first'`** — found during testing: with the default `version-first`,
   the host fetched **every** remote's manifest at startup to negotiate the best `react` version.
   With a remote offline that promise rejected before React rendered anything, and the page stayed
   **blank** — the error boundary never got a chance. `loaded-first` uses the React already
   loaded and contacts a remote only when its section renders, so the failure lands inside the
   boundary. Verified with one and with both remotes offline.
3. **Fire-and-forget events** — if the quote is down, the catalog's event simply has no listener;
   nothing throws.

## 7. Cross-app communication

The catalog → quote flow ("click a model, the quote pre-fills") uses a **browser `CustomEvent`**
(R1), defined in [contracts/events.md](../specs/001-3d-print-quote/contracts/events.md):

```ts
window.dispatchEvent(new CustomEvent('print3d:catalog:model-selected', {
  detail: { modelId, modelName, weightGrams, printHours, suggestedMaterial },
}));
```

| Option | Verdict |
|--------|---------|
| **Window `CustomEvent` (chosen)** | Zero coupling: emitter doesn't know listeners; works in the host and in each remote's standalone page; no dependency |
| Host holds state, passes props/callbacks | Puts the host in the business flow: every payload change needs a host release |
| Shared store (e.g. Zustand) via `shared` | Hidden global state + a shared dependency version to coordinate |

Contract rules that make independent releases safe:

- **Namespaced, versioned names** (`print3d:<domain>:<action>`); a breaking change ships as a new
  name (`...model-selected.v2`) while the old one keeps being emitted.
- **The listener treats the payload as untrusted input** — `applySelection(detail: unknown)`
  validates every field, because the emitter is another app possibly on another version.
- **Forward compatibility** — if a newer catalog suggests a material the quote doesn't sell yet,
  the quote applies weight/time and keeps the current material instead of breaking. (Spec 002
  exercised this: `tpu` went from "unknown" to "known" with no catalog change.)

## 8. Deployment with Zephyr Cloud

### 8.1 What a build does

`withZephyr()` is registered **only on `rsbuild build`** (R11 — with it always on, every dev-server
rebuild was uploading a new version). On build, the plugin:

1. Identifies the app as `appName.project.org` →
   `print3d-quote.print3d-mf.truthsforge` (`package.json` name · Git repo · `zephyr.config.ts` org).
2. Fingerprints every output file and uploads **only new/changed files** (e.g. `11/19 assets
   uploaded`: shared chunks such as React were already on the edge).
3. Creates an **immutable version** with its own preview URL, linked to the Git commit and author
   (version label e.g. `1.0.0-master.jonatan_fbossan.14`).
4. For the host: **resolves its remotes** from `zephyr:dependencies` and writes their URLs into the
   build (`Resolved remotes: print3d_quote → https://production-print3d-quote-...`).

### 8.2 Resolving remotes: why `@production` and not `@*`

```jsonc
// host/package.json
"zephyr:dependencies": {
  "print3d_catalog": "print3d-catalog@production",
  "print3d_quote": "print3d-quote@production"
}
```

| Selector | What is written into the host | Consequence |
|----------|-------------------------------|-------------|
| `print3d-quote@*` (template default) | The **immutable URL of the latest version at host build time** (observed: `jonatan-fbossan-8-...`) | Host is **pinned**; every remote release needs a host rebuild |
| `print3d-quote@production` (chosen) | The **environment URL** (`production-print3d-quote-...`) | The environment is a pointer; moving it changes what the existing host loads — **no host rebuild** |

This uses Zephyr's default `dependencyUrlMode: 'selector'` (made explicit in `zephyr.config.ts`)
(R9). Source code never contains a deployed URL; local development keeps `localhost`.

### 8.3 Environments, promotion and rollback

Every app has a **version-based `production` environment**:

- **Remotes** need one because the host references them by selector.
- **Host** has one for a **stable public URL** (each build gets a new version URL) and its own
  promotion/rollback: https://production-print3d-host-print3d-mf-truthsforge-ze.zephyrcloud.app/

Release flow (R10), demonstrated with spec 002 (TPU, quote `v1.1.0`):

```mermaid
flowchart LR
  A["pnpm build:quote"] --> B["new immutable version<br/>+ preview URL"]
  B --> C{review OK?}
  C -- yes --> D["move quote 'production'<br/>→ new version"]
  D --> E["existing host loads quote v1.1.0<br/>(no host rebuild)"]
  E -. "problem?" .-> F["rollback: move 'production'<br/>back to v1.0.0"]
```

**Deploy ≠ release**: building uploads a version anyone can preview; only moving the environment
pointer exposes it to customers.

### 8.4 Visible versions

Each remote renders a badge from its own `package.json` version, injected at build time through
Rsbuild `source.define` (`__APP_VERSION__`) (R4). Seeing `quote v1.1.0` next to `catalog v1.0.0`
on the same host build is the visual proof of independent releases.

## 9. Code organization inside a remote

```text
quote/src/
├── index.ts / bootstrap.tsx   # async boundary + standalone mount
├── App.tsx                    # standalone page (+ "Simulate catalog selection" to test the contract alone)
├── Quote.tsx                  # exposed UI: state, inputs, rendering only
├── pricing.ts                 # pure business rules: materials, validation, pricing, applySelection
├── pricing.test.ts            # node:test unit tests
├── events.ts                  # local copy of the event contract
└── Quote.css                  # styles prefixed p3d-quote-
```

- **Business rules are pure functions**, separate from React, so they are trivially testable.
- **Money in integer cents**, each line rounded, total = sum of displayed lines (R7) — no
  floating-point drift (`0.1 + 0.2 !== 0.3`).
- **CSS is prefixed per app** (`p3d-host-`, `p3d-catalog-`, `p3d-quote-`) to avoid collisions once
  composed (R8).
- **Every remote runs standalone** (`pnpm --filter=print3d-quote dev`) so a team can develop and
  review it without the host.

## 10. Quality and process

- **Spec-Driven Development** with GitHub Spec Kit: constitution → spec → plan (with a
  Constitution Check gate) → tasks → implementation. Specs were committed **before** code.
- **TDD for business rules**: tests written first and seen failing (`pricing`, `applySelection`,
  `filter`); 31 + 7 tests with Node's built-in runner (no extra test framework).
- **Gates**: `pnpm typecheck` (TypeScript strict in every app) and `pnpm test`.
- **Supply chain**: pnpm workspace policies from the template (`minimumReleaseAge`, trust policy,
  no exotic sub-dependencies); install scripts denied by default (`core-js` explicitly denied).

## 11. Issues found and how they were solved

| Symptom | Root cause | Fix |
|---------|-----------|-----|
| Blank page when a remote was offline | `version-first` share negotiation contacted all remotes at startup | `shareStrategy: 'loaded-first'` |
| Host pinned to quote build #8 | `@*` resolves once to an immutable version URL | `@production` environment selectors |
| A Zephyr version on every dev rebuild | `withZephyr()` active in `rsbuild dev` | Register it only on `build` |
| `TYPE-001` errors on every build | MF DTS plugin builds a `tsc` command with single-quoted Windows paths | `dts: false` + hand-written `remotes.d.ts` |
| `ZE10019` on first deploys | Builds without a Git `origin`; later a transient API error (diagnosed with `DEBUG=zephyr:*`) | Add the GitHub remote; retry |
| `pnpm install` failed | pnpm 11 treats pending install scripts as errors (`core-js`) | `allowBuilds: { core-js: false }` |

## 12. Trade-offs and what I would add for production

| Area | Current (demo) | Production next step |
|------|----------------|----------------------|
| CI/CD | Local builds | GitHub Actions with `ZE_CI_TOKEN`; build only the app whose folder changed |
| Environments | `production` only | `staging` + `production`, tag-based environments fed by CI, protected `production` |
| Testing | Unit tests for rules | Playwright E2E against preview URLs before promotion; contract tests for events |
| Contracts | Copies + docs | Shared types package or schema (e.g. Zod) validated at runtime |
| Resilience | Boundary + message | MF runtime plugin (`errorLoadRemote`) for retry / fallback URL; error reporting from the boundary |
| Styling | Prefixed classes | CSS Modules or Shadow DOM for hard isolation; shared design tokens |
| Performance | Lazy remotes | Preload remote entries, version policy for shared React |
| Security | Default headers | CSP allow-listing the Zephyr edge, CORS allow-list instead of `*` |
