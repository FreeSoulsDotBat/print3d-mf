---

description: "Task list for 002-add-tpu-material"
---

# Tasks: Add TPU Material

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

**Tests**: Required for business rules (Constitution V).

## Phase 1: User Story 1 - Quote a flexible part in TPU (Priority: P1)

**Independent Test**: quote standalone → TPU, 100 g / 5 h / qty 1 → $21.50; badge `quote v1.1.0`.

### Tests (write first, must fail)

- [X] T001 [US1] In `quote/src/pricing.test.ts`: expect `MATERIALS` to include `['tpu', 'TPU', 4000]` after Resin; add "TPU 100 g / 5 h / qty 1 → total 2150"; change the unknown-material listener example from `tpu` to `nylon`; add "a TPU suggestion is applied"

### Implementation

- [X] T002 [US1] Add TPU to `MATERIALS` in `quote/src/pricing.ts`; make T001 pass
- [X] T003 [US1] Bump `quote/package.json` version to `1.1.0`
- [X] T004 Run quality gates: `pnpm typecheck` and `pnpm test`

## Phase 2: Release (manual, recorded in the demo video)

- [ ] T005 `pnpm build:quote` only; open the preview URL (TPU + `quote v1.1.0`)
- [ ] T006 Confirm the host production URL still shows `quote v1.0.0`
- [ ] T007 Promote: move `print3d-quote` `production` environment to the new version; reload host → `quote v1.1.0`
- [ ] T008 Roll back to `1.0.0`, verify, then promote `1.1.0` again
- [ ] T009 Record the result in `specs/001-3d-print-quote/research.md` (R9 confirmed or fallback) and commit

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 (strictly sequential).
