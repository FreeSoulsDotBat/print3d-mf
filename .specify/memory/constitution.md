<!--
Sync Impact Report
- Version change: (template) → 1.0.0
- Modified principles: n/a (initial ratification)
- Added principles:
  I. Independent Deployability (NON-NEGOTIABLE)
  II. Contract-First Integration
  III. Resilient Composition
  IV. Shared Runtime Discipline
  V. Simplicity & Demo Scope
- Added sections: Technology & Deployment Constraints; Development Workflow & Quality Gates
- Removed sections: none
- Templates requiring updates: none (plan/spec/tasks templates read this file at runtime)
- Deferred TODOs: none
-->

# print3d-mf Constitution

A 3D printing quote experience built as Module Federation micro-frontends
(one host, independent remotes) in a single pnpm monorepo, deployed with Zephyr Cloud.

## Core Principles

### I. Independent Deployability (NON-NEGOTIABLE)

- Every app (`host`, `catalog`, `quote`) MUST build and deploy on its own with
  `pnpm --filter=<app> build`, producing its own Zephyr version.
- A change confined to a remote MUST NOT require rebuilding or redeploying the host or any
  other remote.
- Apps MUST NOT share source code through relative imports across app folders
  (e.g. `../catalog/src/...`). Code needed by more than one app is either duplicated
  deliberately (if trivial) or exposed through a contract (Principle II).

Rationale: independent release cadence is the reason micro-frontends exist; if deploys are
coupled, the architecture only adds cost.

### II. Contract-First Integration

- Apps integrate ONLY through documented contracts, stored in `specs/<feature>/contracts/`:
  1. **Exposed modules** (Module Federation `exposes`): name, props, and behavior.
  2. **Browser events** (`CustomEvent` on `window`): name, payload shape, and emitter/listener.
- Event names MUST be namespaced `print3d:<domain>:<action>` (e.g. `print3d:catalog:model-selected`)
  and payloads MUST be plain serializable objects with a TypeScript type in the contract.
- Remotes MUST NOT import modules from other remotes. Remote-to-remote communication happens
  only through events; the host composes, it does not relay business logic.
- A breaking change to a contract MUST ship as a new exposed module or event name
  (e.g. `./QuoteV2`, `...:model-selected.v2`) and the old one MUST keep working until every
  consumer has migrated.

Rationale: contracts are the only thing teams owning different remotes share; making them
explicit and versioned is what keeps independent deploys safe.

### III. Resilient Composition

- The host MUST render every remote inside an error boundary and a loading fallback
  (`React.Suspense`). A failing or unreachable remote MUST degrade to a visible, friendly
  message for that section only; the rest of the page MUST keep working.
- Every remote MUST also run standalone (`pnpm --filter=<app> dev`) with a minimal page that
  renders its exposed module, so it can be developed and demoed in isolation.

Rationale: in production any remote can be mid-deploy, rolled back, or down; the shell must
never go blank because of one of them.

### IV. Shared Runtime Discipline

- `react` and `react-dom` MUST be shared as singletons across all apps.
- No other dependency may be added to `shared` without a justification recorded in the
  feature's `plan.md`.
- No global mutable state across apps: no `window.*` globals and no shared stores. The browser
  event bus from Principle II is the only cross-app channel.
- CSS MUST be scoped per app with a class prefix (`p3d-host-`, `p3d-catalog-`, `p3d-quote-`) to
  avoid style collisions when composed in the host.

Rationale: two copies of React break hooks at runtime, and hidden shared state recreates the
coupling that Principle I forbids.

### V. Simplicity & Demo Scope

- No backend, database, or authentication. Data is static, typed, and lives in the app that
  owns it (catalog owns models; quote owns pricing rules).
- No state-management, UI-kit, or routing libraries unless a spec requirement cannot be met
  without them, and the need is recorded in `plan.md`.
- Business rules (e.g. price calculation) MUST live in pure functions, separate from React
  components, and MUST be covered by automated unit tests.
- YAGNI: build only what the active spec requires.

Rationale: this project demonstrates Module Federation and Zephyr; every extra moving part
dilutes that and adds risk to the delivery.

## Technology & Deployment Constraints

- **Stack**: React 19, TypeScript (`strict`), Rsbuild with `@module-federation/rsbuild-plugin`,
  pnpm workspaces. Node.js 24.
- **Deployment**: Zephyr Cloud default cloud integration via `zephyr-rsbuild-plugin`
  (`withZephyr()`) in every app. Organization `truthsforge` is set once in the root
  `zephyr.config.ts`; project identity comes from the Git remote.
- **Remote resolution**: local development points remotes at `localhost`; deployed builds MUST
  resolve remotes through `zephyr:dependencies` in the consuming app's `package.json`.
  No deployed URL may be hardcoded in source or config.
- **Build order**: remotes build before the host (`pnpm build` at the root enforces this), so
  the host resolves the freshly deployed remote versions.
- **Naming**:

  | App     | Folder     | Package name      | MF name           | Dev port |
  |---------|------------|-------------------|-------------------|----------|
  | Host    | `host/`    | `print3d-host`    | `print3d_host`    | 3000     |
  | Quote   | `quote/`   | `print3d-quote`   | `print3d_quote`   | 3001     |
  | Catalog | `catalog/` | `print3d-catalog` | `print3d_catalog` | 3002     |

  Exposed modules use PascalCase paths (`./Catalog`, `./Quote`).

## Development Workflow & Quality Gates

- Work follows Spec-Driven Development with Spec Kit: `constitution` → `specify` →
  (`clarify`) → `plan` → `tasks` → `implement`. Specs live in `specs/<NNN-feature>/`.
- Every `plan.md` MUST pass a Constitution Check against Principles I–V before implementation;
  any deviation MUST be listed under Complexity Tracking with a justification.
- Quality gates before a change is considered done:
  1. `pnpm typecheck` passes for all apps.
  2. `pnpm test` passes (unit tests for business rules).
  3. `pnpm build` succeeds and deploys every app to Zephyr.
  4. Manual check: the deployed host URL renders all remotes and the cross-app flow works.
- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`).

## Governance

- This constitution supersedes other practices in this repository. Specs, plans, tasks, and
  code reviews MUST verify compliance with it.
- Amendments are made through a commit that updates this file, includes a Sync Impact Report,
  and bumps the version: MAJOR for removed or redefined principles, MINOR for new principles or
  sections, PATCH for clarifications.
- Complexity beyond these principles MUST be justified in the relevant `plan.md`.

**Version**: 1.0.0 | **Ratified**: 2026-12-10 | **Last Amended**: 2026-12-10
