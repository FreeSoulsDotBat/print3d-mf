# Implementation Plan: Add TPU Material

**Branch**: `002-add-tpu-material` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md)

## Summary

Add TPU ($40/kg) to the quote's `MATERIALS` and release the quote remote as **v1.1.0** on its
own. The release follows the promotion flow from
[001 research R10](../001-3d-print-quote/research.md): build only the quote → review its preview
URL → move the quote's Zephyr `production` environment to the new version → the already-deployed
host loads it with no rebuild → roll back by moving the environment back.

## Technical Context

Same stack as [001 plan](../001-3d-print-quote/plan.md). Touches one app: `quote/`.

## Constitution Check

| Principle | Check | Result |
|-----------|-------|--------|
| I. Independent Deployability | Only `quote/` changes and is deployed; host and catalog untouched | PASS |
| II. Contract-First Integration | Exposed module props and event payload unchanged → no new contract version needed. Listener rule "unknown material keeps current" now recognizes `tpu` | PASS |
| III. Resilient Composition | No change | PASS |
| IV. Shared Runtime Discipline | No change | PASS |
| V. Simplicity | One data entry + tests | PASS |

## Design

- `quote/src/pricing.ts`: append `{ id: 'tpu', name: 'TPU', pricePerKgCents: 4000 }` to `MATERIALS`.
- `quote/package.json`: version `1.0.0` → `1.1.0` (MINOR: new capability, backward compatible),
  which updates the version badge through `__APP_VERSION__`.
- Tests: the "unknown material" listener test used `tpu` as its unknown example; switch it to a
  material that still does not exist (`nylon`) so it keeps testing the compatibility rule.

## Release procedure (demo)

| Step | Action | Expected |
|------|--------|----------|
| 1 | `pnpm build:quote` | New quote version + preview URL with `quote v1.1.0` and TPU |
| 2 | Open host production URL | Still `quote v1.0.0`, no TPU |
| 3 | Dashboard → `print3d-quote` → Environments → `production` → new version | — |
| 4 | Reload host production URL | `quote v1.1.0`, TPU available; host build number unchanged |
| 5 | Roll back `production` to `1.0.0` | Reload → `quote v1.0.0`, no TPU |
| 6 | Promote 1.1.0 again | Final state |

## Complexity Tracking

None.
