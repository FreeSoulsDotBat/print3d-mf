# Research: 3D Print Quote

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-12-10

Each entry records a technical decision, why it was made, and what was rejected.

## R1. Cross-app communication (catalog → quote)

- **Decision**: Browser `CustomEvent` dispatched on `window`, named
  `print3d:catalog:model-selected`, with a typed, serializable `detail` payload
  (see [contracts/events.md](./contracts/events.md)).
- **Rationale**: The catalog does not know the quote exists and vice versa; either can be
  deployed, rolled back or be missing without breaking the other (Constitution I, II, III).
  Works identically inside the host and in each remote's standalone page. Zero dependencies.
- **Alternatives considered**:
  - *Host owns state and passes props/callbacks to both remotes*: valid, but makes the host part
    of the business flow; every change to the selection payload would require a host release.
  - *Shared store (e.g. Zustand) via Module Federation `shared`*: creates hidden shared state and
    a shared dependency version to coordinate (violates Constitution IV).
  - *BroadcastChannel / postMessage*: built for cross-tab/cross-frame; unnecessary here.
- **Known limitation**: events are fire-and-forget; a listener that mounts after a selection
  misses it. Acceptable: the quote mounts long before a user can click a catalog card, and the
  user can simply click again.

## R2. Contract types across apps

- **Decision**: The contract document is the source of truth. Each app keeps its own small copy
  of the payload type, with a header comment linking to the contract file.
- **Rationale**: The payload is ~5 fields; a shared package would add a build-time dependency
  between apps for almost no gain (Constitution I allows deliberate duplication of trivial code).
- **Alternatives considered**: a `packages/contracts` workspace package (types only). Reasonable
  for larger teams; revisit when more than two apps consume the same contract.

## R3. Remote module typing in the host

- **Decision**: Disable Module Federation automatic type generation (`dts: false`) in all apps and
  declare remote modules by hand in `host/src/remotes.d.ts`, matching
  [contracts/exposed-modules.md](./contracts/exposed-modules.md).
- **Rationale**: Automatic DTS generation fails on Windows (`TYPE-001`: the plugin builds a `tsc`
  command with single-quoted paths, which Windows shells do not understand), producing noisy
  build errors. The exposed modules take no props, so the hand-written declarations are two
  lines each.
- **Alternatives considered**: keep DTS enabled and ignore the error (noise in every build and
  in the demo video); fix upstream (out of scope).

## R4. Showing each section's version

- **Decision**: Each app injects its own `package.json` `version` at build time through Rsbuild
  `source.define` as `__APP_VERSION__`, and each remote renders a badge `"<name> v<version>"`.
- **Rationale**: The version is owned by the app that ships it, needs no runtime lookup, and
  changes only when that app is rebuilt — which is exactly what the demo must prove (FR-016/017).
- **Alternatives considered**: importing `package.json` in components (bundles the whole file);
  reading Zephyr version metadata at runtime (couples UI to the platform; not needed).

## R5. Resilience when a remote fails

- **Decision**: Host loads each remote with `React.lazy(() => import('<remote>/<Module>'))`
  inside `<Suspense>` (loading state) and a small hand-written `ErrorBoundary` class component
  (failure state), one pair per section.
- **Rationale**: A failed remote entry rejects the dynamic import; the boundary catches it and
  renders a friendly message for that section only (FR-003, Constitution III). No library needed
  (Constitution V).
- **Alternatives considered**: `react-error-boundary` (extra dependency for ~20 lines of code);
  Module Federation runtime `errorLoadRemote` hook (useful for retries/fallback URLs, overkill here).
- **Finding during implementation (T014 checkpoint)**: with the default
  `shareStrategy: 'version-first'`, the host fetched **every** remote's manifest at startup to
  negotiate shared `react` versions; with both remotes offline the startup promise rejected
  (`RUNTIME-003`, "Uncaught (in promise)") and the whole page stayed blank: the error boundary
  never got a chance to render. Fix: `shareStrategy: 'loaded-first'` in the host, so a remote is
  contacted only when its section renders and its failure is caught by that section's boundary.

## R11. Zephyr only on production builds

- **Decision**: Register `withZephyr()` only when Rsbuild runs `build`
  (`defineConfig(({ command }) => ...)`); `rsbuild dev` stays fully local.
- **Rationale**: Found during the T014 checkpoint: with the plugin always on, every dev-server
  (re)build uploaded a new Zephyr version (`print3d-host...#10`, `#11`), polluting version history
  and consuming the deployment quota.
- **Alternatives considered**: an environment variable switch (extra convention to remember).

## R6. Unit testing business rules

- **Decision**: Node.js built-in test runner (`node --test`) running TypeScript test files
  directly via Node 24's native type stripping. Tested units: quote pricing + validation, and
  catalog filtering.
- **Rationale**: Zero new dependencies, fast, and sufficient for pure functions
  (Constitution V). Business code uses only erasable TypeScript syntax (no `enum`/namespaces).
- **Alternatives considered**: Vitest (pulls in Vite alongside Rsbuild), Rstest (newer, extra
  setup), Jest (heavy config for TS + ESM).

## R7. Money arithmetic

- **Decision**: Compute in integer cents and round each displayed line with `Math.round`; the
  total is the sum of the rounded lines. Format with `Intl.NumberFormat('en-US', { style:
  'currency', currency: 'USD' })`.
- **Rationale**: Avoids floating-point drift (e.g. `0.1 + 0.2`) and guarantees the spec edge case
  "total equals the sum of the displayed lines".

## R8. Styling

- **Decision**: Plain CSS file per app, every class prefixed (`p3d-host-`, `p3d-catalog-`,
  `p3d-quote-`). Each remote is self-contained (works standalone with its own colors); the host
  only styles the header and the two-column grid (stacking below 900px).
- **Rationale**: Prevents collisions when composed (Constitution IV) without CSS-in-JS or a UI kit.

## R9. Remote resolution: local vs deployed

- **Decision**: `rsbuild.config.ts` points remotes at `localhost` manifests for development. The
  host's `package.json` `zephyr:dependencies` maps each remote to its **`production`
  environment**: `print3d-catalog@production`, `print3d-quote@production`. Zephyr's
  `dependencyUrlMode` stays at its default, `selector` (set explicitly in `zephyr.config.ts` to
  document the intent).
- **Rationale**: Zephyr docs (remote-dependencies, declarative-configuration): in `selector`
  mode, tag/environment selectors are written into the host as the environment URL, and "if the
  selector later moves, the existing host can load the newly selected deployment". Releasing or
  rolling back a remote therefore becomes moving the remote's `production` environment to
  another version in the dashboard: no host rebuild (FR-017, SC-004).
- **Observed evidence**: with `print3d-quote@*`, the template host build wrote the immutable
  version URL (`Resolved remotes: print3d_quote → https://jonatan-fbossan-8-...`), i.e. the host
  stayed pinned to quote build #8. `*` is the wrong selector for independent releases.
- **Alternatives considered**:
  - `@*` / semver ranges: resolved once at host build time → every remote release needs a host
    rebuild.
  - `dependencyUrlMode: 'version'`: maximally reproducible host builds, but same coupling.
- **Prerequisite**: each remote needs a `production` environment (created in the Zephyr
  dashboard, version-based) **before** the host is built with these selectors.
- **Risk**: the docs describe the runtime resolution only at a high level; the first deploy MUST
  verify that moving the environment changes what the deployed host loads (quickstart step 5).

## R10. Release, promotion and rollback flow (demo)

- **Decision**: Version-based `production` environment per remote, managed in the Zephyr
  dashboard (DevOps → Environments):
  1. Build a remote → new immutable version with its own preview URL (review it in isolation).
  2. Promote: point the remote's `production` environment at that version.
  3. Reload the already-deployed host → it now loads the new remote version (badge changes).
  4. Rollback: use the dashboard Rollback (or re-point the environment) → host shows the previous
     version again.
- **Rationale**: Mirrors a real release process (preview → promote → rollback) and makes every
  step visible in the demo, without CI or extra tooling.
- **Alternatives considered**: tag-based environments fed by `ZE_ENV=production` builds (more
  automation, more setup); GitHub Actions with `ZE_CI_TOKEN` (good follow-up, not needed for v1).
