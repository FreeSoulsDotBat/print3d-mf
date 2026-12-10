---

description: "Task list for 001-3d-print-quote"
---

# Tasks: 3D Print Quote

**Input**: Design documents from `/specs/001-3d-print-quote/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required by Constitution Principle V for business rules only (quote pricing/validation,
selection parsing, catalog filtering). UI is verified manually through quickstart.md.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested
independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story from spec.md (US1–US4)
- Paths are relative to the repository root (`host/`, `quote/`, `catalog/` per plan.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the catalog app and align workspace scripts and Zephyr config.

- [X] T001 Create `catalog/` app mirroring `quote/`: `catalog/package.json` (name `print3d-catalog`, version `1.0.0`), `catalog/tsconfig.json`, `catalog/.gitignore`, `catalog/src/index.ts`, `catalog/src/bootstrap.tsx`
- [X] T002 Add `catalog` to `pnpm-workspace.yaml` and rewrite root `package.json` scripts: `dev` (3 apps in parallel), `build` (`build:catalog && build:quote && build:host`), `build:catalog`, `build:quote`, `build:host`, `typecheck` (`pnpm -r typecheck`), `test` (`pnpm -r --if-present test`)
- [X] T003 [P] Add `typecheck` (`tsc --noEmit`) script to `host/package.json`, `quote/package.json`, `catalog/package.json`; add `test` (`node --test`) script to `quote/package.json` and `catalog/package.json`; allow `.ts` import extensions in `quote/tsconfig.json` and `catalog/tsconfig.json` for native type stripping (R6)
- [X] T004 [P] Set `dependencyUrlMode: 'selector'` in `zephyr.config.ts` with a comment linking research R9
- [X] T005 Run `pnpm install` so the workspace links `print3d-catalog`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Module Federation wiring, contracts in code, and the resilient host shell.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T006 [P] Update `quote/rsbuild.config.ts`: expose `./Quote` → `./src/Quote.tsx` (replace `./button`), `dts: false`, `source.define.__APP_VERSION__` from `package.json`; delete `quote/src/Button.tsx`
- [X] T007 [P] Create `catalog/rsbuild.config.ts`: MF name `print3d_catalog`, `filename: 'remoteEntry.js'`, expose `./Catalog` → `./src/Catalog.tsx`, shared `react`/`react-dom`, `dts: false`, `__APP_VERSION__` define, `withZephyr()`, port 3002, `output.assetPrefix: 'auto'`
- [X] T008 [P] Update `host/rsbuild.config.ts`: add remote `print3d_catalog@http://localhost:3002/mf-manifest.json`, `dts: false`
- [X] T009 [P] Update `host/package.json` `zephyr:dependencies`: `print3d_catalog` → `print3d-catalog@production`, `print3d_quote` → `print3d-quote@production` (R9)
- [X] T010 [P] Create `host/src/remotes.d.ts` with module declarations from `contracts/exposed-modules.md`
- [X] T011 [P] Create `quote/src/env.d.ts` and `catalog/src/env.d.ts` declaring `__APP_VERSION__`
- [X] T012 [P] Create contract copies `catalog/src/events.ts` and `quote/src/events.ts` (`ModelSelectedDetail`, `MODEL_SELECTED_EVENT`) per `contracts/events.md`
- [X] T013 Create `host/src/ErrorBoundary.tsx` (class component with fallback prop) and `host/src/RemoteSection.tsx` (title + `Suspense` loading state + `ErrorBoundary` unavailable message) (R5)
- [X] T014 Rewrite `host/src/App.tsx` and `host/src/App.css`: header "TruthsForge Print Lab", two-column grid (stacked below 900px), each column a `RemoteSection` with `React.lazy(() => import('print3d_catalog/Catalog'))` / `import('print3d_quote/Quote')`; `p3d-host-` class prefix

**Checkpoint**: `pnpm dev` shows the header and two sections; sections whose remote has no
component yet show the unavailable message instead of breaking the page.

---

## Phase 3: User Story 1 - Get a price for a custom part (Priority: P1) 🎯 MVP

**Goal**: A working, validated price calculator with breakdown.

**Independent Test**: `pnpm --filter=print3d-quote dev` → 100 g / 5 h / PLA / qty 1 = $20.00;
qty 3 = $50.00; invalid inputs show range messages and hide the total.

### Tests for User Story 1

- [X] T015 [US1] Write `quote/src/pricing.test.ts`: reference breakdowns from data-model.md (qty 1 → 2000 cents, qty 3 → 5000), material switch, rounding of fractional cents, validation boundaries (0, negative, 5000/5000.1 g, 200/200.1 h, quantity 0/1/100/101/1.5); confirm it fails before T016

### Implementation for User Story 1

- [X] T016 [US1] Implement `quote/src/pricing.ts`: `MATERIALS`, `MACHINE_RATE_PER_HOUR`, `SETUP_FEE`, `validateQuoteInput()`, `calculateQuote()` (integer cents), `formatUsd()`; make T015 pass
- [X] T017 [US1] Implement `quote/src/Quote.tsx`: controlled inputs (weight, print time, material select, quantity), live recalculation, per-field range messages, breakdown table (material, machine, quantity, setup, total), subject "Custom part"
- [X] T018 [P] [US1] Create `quote/src/Quote.css` with `p3d-quote-` prefixed classes
- [X] T019 [US1] Replace `quote/src/App.tsx` with a standalone page rendering `<Quote />`

**Checkpoint**: US1 independently testable; `pnpm --filter=print3d-quote test` passes.

---

## Phase 4: User Story 2 - Browse the model catalog (Priority: P2)

**Goal**: 6 model cards with a category filter.

**Independent Test**: `pnpm --filter=print3d-catalog dev` → 6 cards with all fields; filter
narrows by category; "All" restores.

### Tests for User Story 2

- [X] T020 [P] [US2] Write `catalog/src/filter.test.ts`: `'All'` returns 6; each category returns only its models; every category has ≥ 1 model

### Implementation for User Story 2

- [X] T021 [P] [US2] Create `catalog/src/models.ts` with `Category`, `Model` types and the 6 seed models from data-model.md
- [X] T022 [US2] Implement `catalog/src/filter.ts` (`CATEGORIES`, `filterModels()`); make T020 pass
- [X] T023 [US2] Implement `catalog/src/Catalog.tsx`: filter buttons (All + categories) and cards (icon, name, category, weight, print time, suggested material)
- [X] T024 [P] [US2] Create `catalog/src/Catalog.css` with `p3d-catalog-` prefixed classes
- [X] T025 [US2] Create `catalog/src/App.tsx` standalone page rendering `<Catalog />`

**Checkpoint**: US1 and US2 both work standalone and inside the host (`pnpm dev`).

---

## Phase 5: User Story 3 - Quote a catalog model in one click (Priority: P3)

**Goal**: Selecting a model pre-fills the quote through the event contract.

**Independent Test**: `pnpm dev` → click "Desk Organizer" → quote shows 120 g, 6 h, PLA, subject
"Desk Organizer", total $23.00; editing weight switches subject to "Custom part".

### Tests for User Story 3

- [ ] T026 [US3] Add tests to `quote/src/pricing.test.ts` for `applySelection()`: valid payload fills weight/hours/material/modelName and keeps quantity; unknown material keeps current material; invalid payload (missing fields, non-positive numbers) is ignored

### Implementation for User Story 3

- [ ] T027 [US3] Implement `applySelection()` in `quote/src/pricing.ts`; make T026 pass
- [ ] T028 [US3] In `catalog/src/Catalog.tsx`: track `selectedModelId`, highlight the selected card, dispatch `MODEL_SELECTED_EVENT` with `ModelSelectedDetail` on click
- [ ] T029 [US3] In `quote/src/Quote.tsx`: subscribe to `MODEL_SELECTED_EVENT` (cleanup on unmount), apply via `applySelection()`, show model name as subject; editing weight/time/material resets subject to "Custom part"
- [ ] T030 [US3] Add a "Simulate catalog selection" button to `quote/src/App.tsx` (standalone page only) that dispatches a sample payload

**Checkpoint**: Full customer journey works locally across both remotes.

---

## Phase 6: User Story 4 - Reliable page with visible section versions (Priority: P4)

**Goal**: Version badges per remote; verified graceful degradation.

**Independent Test**: Badges `catalog v1.0.0` / `quote v1.0.0` visible; stopping one remote's dev
server leaves the page usable with a friendly message in that section.

- [ ] T031 [P] [US4] Add version badge (`catalog v{__APP_VERSION__}`) to `catalog/src/Catalog.tsx`
- [ ] T032 [P] [US4] Add version badge (`quote v{__APP_VERSION__}`) to `quote/src/Quote.tsx`
- [ ] T033 [US4] Verify resilience per quickstart §3.4 (stop quote dev server, reload host) and loading state; adjust `host/src/RemoteSection.tsx` copy if needed

**Checkpoint**: All four user stories pass their independent tests locally.

---

## Phase 7: Polish, Deploy & Cross-Cutting Concerns

- [ ] T034 Run quality gates: `pnpm typecheck` and `pnpm test` (fix any failure)
- [ ] T035 [P] Rewrite `README.md`: purpose, architecture diagram (host + 2 remotes + event), apps/ports table, run locally, test, deploy order, release/promotion/rollback flow, link to `specs/001-3d-print-quote/` and the constitution
- [ ] T036 Deploy remotes: `pnpm build:catalog && pnpm build:quote`; record version URLs
- [ ] T037 Manual (Zephyr dashboard): create version-based `production` environment for `print3d-catalog` and `print3d-quote` pointing at the versions from T036
- [ ] T038 Deploy host: `pnpm build:host`; confirm `Resolved remotes` shows environment URLs (quickstart §4); verify the deployed page end to end
- [ ] T039 Verify independent release + rollback (quickstart §5) and record the result in `research.md` R9 (confirmed or fallback)
- [ ] T040 Commit and push (`feat: implement 3D print quote micro-frontends (spec 001)`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories → **Polish & Deploy (Phase 7)**
- **US1 (quote)** and **US2 (catalog)** are independent of each other (different apps) and can be
  built in parallel after Phase 2.
- **US3** depends on US1 and US2 (it connects them).
- **US4** depends on US1 and US2 (badges live in their components); resilience check needs Phase 2.

### Within Each User Story

- Tests are written first and must fail before implementation (T015 → T016, T020 → T022,
  T026 → T027).
- Pure logic before components; components before standalone pages.

### Parallel Opportunities

- Phase 1: T003 ∥ T004
- Phase 2: T006 ∥ T007 ∥ T008 ∥ T009 ∥ T010 ∥ T011 ∥ T012
- After Phase 2: the whole US1 track (quote/) ∥ the whole US2 track (catalog/)
- US4: T031 ∥ T032

## Parallel Example: US1 ∥ US2

```text
Track A (quote/):   T015 → T016 → T017 (+T018) → T019
Track B (catalog/): T020 + T021 → T022 → T023 (+T024) → T025
```

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 + Phase 2
2. Phase 3 (US1) → validate standalone quote → it is already a useful product

### Incremental Delivery

1. + US2 → catalog showcase works on its own and in the host
2. + US3 → one-click quoting across micro-frontends
3. + US4 → versions visible, resilience verified
4. Phase 7 → deploy, promote, demonstrate rollback

### Follow-up (separate spec)

- `002-add-tpu-material`: add TPU to the quote, release quote `v1.1.0` via the `production`
  environment promotion, without touching host or catalog.
