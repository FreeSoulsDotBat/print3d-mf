# Quickstart & Validation: 3D Print Quote

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-10

Runnable checks that prove the feature works end to end. Implementation details live in
`tasks.md`; interfaces in [contracts/](./contracts/); data and formulas in
[data-model.md](./data-model.md).

## Prerequisites

- Node.js 24+, pnpm 11+, Git with `origin` pointing at the GitHub repository.
- A Zephyr Cloud account with access to the `truthsforge` organization (for deploys only).

```bash
pnpm install
```

## 1. Automated gates

```bash
pnpm typecheck   # tsc --noEmit in every app
pnpm test        # node --test: quote pricing/validation, catalog filter
```

Expected: both commands exit with code 0. The pricing tests include the reference values from
[data-model.md](./data-model.md#quotebreakdown-all-integer-cents).

## 2. Each remote standalone

```bash
pnpm --filter=print3d-catalog dev   # http://localhost:3002
pnpm --filter=print3d-quote dev     # http://localhost:3001
```

- Catalog: 6 cards; category filter narrows and "All" restores; badge `catalog v1.0.0`.
- Quote: 100 g / 5 h / PLA / qty 1 → total **$20.00**; qty 3 → **$50.00**; invalid values show
  range messages and hide the total; badge `quote v1.0.0`; the "Simulate catalog selection"
  button fills the form from a sample payload.

## 3. Composed page (local)

```bash
pnpm dev   # host :3000, quote :3001, catalog :3002
```

Open http://localhost:3000:

1. Header "TruthsForge Print Lab"; catalog left, quote right (stacked below 900px width).
2. Click "Desk Organizer" → quote shows 120 g, 6 h, PLA, subject "Desk Organizer", and the card
   is highlighted. Expected total for qty 1: $3.00 + $15.00 + $5.00 = **$23.00**.
3. Change weight → subject switches to "Custom part"; price follows.
4. **Resilience**: stop the quote dev server and reload → header and catalog still work; the quote
   area shows an unavailability message.

## 4. Deploy with Zephyr

First deploy (one time):

```bash
pnpm build:catalog && pnpm build:quote
```

In the Zephyr dashboard, for **each** remote (`print3d-catalog`, `print3d-quote`): DevOps →
Environments → create a version-based environment named `production` pointing at the version
just deployed. Then:

```bash
pnpm build:host
```

Expected in the host build log (environment URLs, not `jonatan-fbossan-<build>-...` version URLs):

```text
Resolved remotes:
  print3d_catalog → https://...production...print3d-catalog.../remoteEntry.js
  print3d_quote   → https://...production...print3d-quote.../remoteEntry.js
```

Create a version-based `production` environment for `print3d-host` as well, so the page has a
stable URL that survives host rebuilds:
https://production-print3d-host-print3d-mf-truthsforge-ze.zephyrcloud.app/

Open it and repeat checks 3.1–3.3.

## 5. Independent release, promotion and rollback (SC-004)

1. Bump `quote/package.json` version (e.g. 1.0.1) and run `pnpm build:quote` only.
2. Open the new quote version URL printed by the build: badge `quote v1.0.1` (preview).
3. Reload the **host production URL**: still `quote v1.0.0` (production not moved yet).
4. Dashboard → `print3d-quote` → Environments → `production` → point at the new version.
5. Reload the same host production URL: badge `quote v1.0.1`. **The host was not rebuilt.**
6. Roll back `production` to the previous version → reload → `quote v1.0.0`.

If step 5 does not change the badge, the selector-mode runtime resolution (research R9) is not
behaving as documented: record the finding and fall back to rebuilding the host
(`pnpm build:host`) after each promotion.
