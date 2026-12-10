# TruthsForge Print Lab

A 3D printing quote page built as **Module Federation micro-frontends** and deployed with
**Zephyr Cloud**. One host shell composes two remotes that are built, versioned, deployed,
promoted and rolled back **independently**.

- **Catalog** remote: 6 ready-to-print models with a category filter.
- **Quote** remote: live price calculator (material + machine time + setup fee) with breakdown.
- **Host**: page shell that loads both remotes at runtime and survives either one being offline.

**Live demo:** https://production-print3d-host-print3d-mf-truthsforge-ze.zephyrcloud.app/

> Built with Spec-Driven Development (GitHub Spec Kit) and Claude Code. The specification,
> technical decisions and task list live in [`specs/001-3d-print-quote/`](specs/001-3d-print-quote/),
> governed by the project [constitution](.specify/memory/constitution.md).

## Architecture

```text
                         ┌──────────────────────── host (print3d_host) :3000 ────────────────────────┐
                         │  header · two-column layout · Suspense + ErrorBoundary per remote          │
                         │                                                                             │
   Zephyr resolves  ───► │  ┌─ catalog (print3d_catalog) :3002 ─┐      ┌─ quote (print3d_quote) :3001 ─┐ │
   print3d-*@production  │  │ exposes ./Catalog                 │      │ exposes ./Quote                │ │
                         │  │ owns models + filter              │      │ owns materials + pricing       │ │
                         │  └──────────────┬────────────────────┘      └───────────────▲────────────────┘ │
                         │                 │  window CustomEvent                        │                  │
                         │                 └── print3d:catalog:model-selected ──────────┘                  │
                         └─────────────────────────────────────────────────────────────────────────────┘
```

| App     | Folder     | Package           | MF name           | Exposes     | Dev port |
|---------|------------|-------------------|-------------------|-------------|----------|
| Host    | `host/`    | `print3d-host`    | `print3d_host`    | —           | 3000     |
| Quote   | `quote/`   | `print3d-quote`   | `print3d_quote`   | `./Quote`   | 3001     |
| Catalog | `catalog/` | `print3d-catalog` | `print3d_catalog` | `./Catalog` | 3002     |

**Full technical write-up: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** (runtime loading,
resilience, cross-app contract, Zephyr resolution/environments, issues found, trade-offs).

Key design decisions (full reasoning in [research.md](specs/001-3d-print-quote/research.md)):

- **Contracts, not imports.** Remotes never import each other. They integrate only through
  [exposed modules](specs/001-3d-print-quote/contracts/exposed-modules.md) and a versioned
  [browser event](specs/001-3d-print-quote/contracts/events.md). The quote treats event payloads
  as untrusted input and stays compatible with newer catalogs (e.g. unknown materials).
- **Resilient shell.** Each remote is lazy-loaded behind its own `Suspense` + error boundary, and
  the host uses `shareStrategy: 'loaded-first'`, so an offline remote never blanks the page.
- **Shared runtime discipline.** Only `react` / `react-dom` are shared, as singletons. CSS is
  prefixed per app (`p3d-host-`, `p3d-catalog-`, `p3d-quote-`).
- **Releases without rebuilding the host.** The host resolves each remote through its Zephyr
  **`production` environment** (`zephyr:dependencies` → `print3d-quote@production`), so promoting
  or rolling back a remote is a pointer move in Zephyr.
- **Visible versions.** Each remote shows a badge with its own `package.json` version.

## Run locally

Requirements: Node.js 24+, pnpm 11+.

```bash
pnpm install
pnpm dev          # host :3000, quote :3001, catalog :3002 (opens the browser)
```

Each remote also runs on its own for isolated development:

```bash
pnpm --filter=print3d-catalog dev   # http://localhost:3002
pnpm --filter=print3d-quote dev     # http://localhost:3001 (has a "Simulate catalog selection" button)
```

Zephyr is only active on `build`; dev servers stay local.

## Quality gates

```bash
pnpm typecheck    # tsc --noEmit in every app
pnpm test         # node --test: pricing, validation, event payload parsing, catalog filter
```

## Deploy with Zephyr Cloud

Every `rsbuild build` uploads the app to Zephyr's edge and creates an immutable version with its
own URL. Apps deploy to the `truthsforge` organization (set in [`zephyr.config.ts`](zephyr.config.ts)).

**First deploy (one time):**

1. Deploy the remotes: `pnpm build:catalog && pnpm build:quote`.
2. In the Zephyr dashboard, for `print3d-catalog` and `print3d-quote`:
   *DevOps → Environments* → create a version-based environment named **`production`** pointing
   at the version just deployed.
3. Deploy the host: `pnpm build:host`. The build log shows
   `Resolved remotes: print3d_catalog → …production…` (environment URLs, not version URLs).
4. Create a `production` environment for `print3d-host` too. Remotes need one because the host
   references them by selector; the host needs one for a **stable public URL** (each build has its
   own version URL) and for its own promotion/rollback:
   `https://production-print3d-host-print3d-mf-truthsforge-ze.zephyrcloud.app/`.

**Everyday:** `pnpm build` (catalog → quote → host).

## Release, promotion and rollback

Example: ship a new version of the quote without touching the host or the catalog.

1. Change the quote, bump `quote/package.json` version, run `pnpm build:quote`.
2. Review the new version on its own preview URL (printed by the build).
3. Promote: Zephyr dashboard → `print3d-quote` → Environments → `production` → new version.
4. Reload the **same** host URL: the quote badge shows the new version. The host was not rebuilt.
5. Roll back: point `production` back (or use *Rollback*) and reload.

## Project structure

```text
.
├── host/  quote/  catalog/          # one Rsbuild + Module Federation app each
├── zephyr.config.ts                 # Zephyr org + remote URL mode (selector)
├── specs/001-3d-print-quote/        # spec, plan, research, data model, contracts, tasks
├── .specify/memory/constitution.md  # non-negotiable project principles
└── .claude/skills/speckit-*         # Spec Kit workflow used with Claude Code
```

## Tech stack

React 19 · TypeScript (strict) · Rsbuild 1.7 · Module Federation 2 (`@module-federation/rsbuild-plugin`)
· Zephyr Cloud (`zephyr-rsbuild-plugin`) · pnpm workspaces · Node.js test runner
