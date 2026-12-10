# Data Model: 3D Print Quote

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-10

All data is static and in-memory. Each entity is owned by exactly one app.

## Catalog app (owner of models)

### Category

`'Home' | 'Tools' | 'Gadgets'`

### Model

| Field               | Type       | Rules                                        |
|---------------------|------------|----------------------------------------------|
| `id`                | `string`   | Unique, kebab-case                           |
| `name`              | `string`   | Non-empty, shown on the card                 |
| `category`          | `Category` |                                              |
| `icon`              | `string`   | A single emoji                               |
| `weightGrams`       | `number`   | > 0 and ≤ 5000                               |
| `printHours`        | `number`   | > 0 and ≤ 200                                |
| `suggestedMaterial` | `string`   | Material id understood by the quote (`pla`, `petg`, `resin`) |

### Seed data (6 models, 3 categories)

| id             | name            | category | icon | weightGrams | printHours | suggestedMaterial |
|----------------|-----------------|----------|------|-------------|------------|-------------------|
| `desk-organizer` | Desk Organizer | Home    | 🗂️   | 120         | 6          | `pla`             |
| `plant-pot`    | Plant Pot       | Home     | 🪴   | 85          | 4          | `petg`            |
| `cable-clips`  | Cable Clip Set  | Tools    | 🔌   | 15          | 1          | `pla`             |
| `wall-hook`    | Heavy-Duty Wall Hook | Tools | 🪝 | 40         | 2          | `petg`            |
| `phone-stand`  | Phone Stand     | Gadgets  | 📱   | 60          | 3          | `pla`             |
| `mini-figurine`| Mini Figurine   | Gadgets  | 🗿   | 25          | 5          | `resin`           |

### Filter state

`'All' | Category` — default `'All'`. `filterModels(models, filter)` returns all models for `'All'`,
otherwise the models whose `category` equals the filter.

### Selection state

`selectedModelId: string | null` — set on card click; the selected card is visually highlighted.
Selecting emits `print3d:catalog:model-selected` (see [contracts/events.md](./contracts/events.md)).

## Quote app (owner of pricing)

### Material

| Field          | Type     | Value                                    |
|----------------|----------|------------------------------------------|
| `id`           | `string` | `pla` \| `petg` \| `resin`               |
| `name`         | `string` | `PLA` \| `PETG` \| `Resin`               |
| `pricePerKgCents` | `number` | `2500` \| `3000` \| `4500`            |

### Pricing constants

| Name                     | Value (cents) |
|--------------------------|---------------|
| `MACHINE_RATE_PER_HOUR`  | 250           |
| `SETUP_FEE`              | 500           |

### QuoteInput

| Field         | Type             | Validation                                      |
|---------------|------------------|-------------------------------------------------|
| `weightGrams` | `number`         | > 0 and ≤ 5000 (decimals allowed)               |
| `printHours`  | `number`         | > 0 and ≤ 200 (decimals allowed)                |
| `materialId`  | `string`         | One of the known material ids                   |
| `quantity`    | `number`         | Integer, 1–100                                  |
| `modelName`   | `string \| null` | Set from a catalog selection; cleared when weight, print time or material is edited |

### ValidationResult

`{ valid: true } | { valid: false; errors: Partial<Record<'weightGrams' | 'printHours' | 'quantity', string>> }`

Error messages state the valid range, e.g. `"Weight must be greater than 0 and at most 5,000 g."`

### QuoteBreakdown (all integer cents)

| Field               | Formula                                                     |
|---------------------|-------------------------------------------------------------|
| `materialPerUnit`   | `round(weightGrams / 1000 × pricePerKgCents)`               |
| `machinePerUnit`    | `round(printHours × MACHINE_RATE_PER_HOUR)`                 |
| `quantity`          | input quantity                                              |
| `subtotal`          | `(materialPerUnit + machinePerUnit) × quantity`             |
| `setupFee`          | `SETUP_FEE` (once per quote)                                |
| `total`             | `subtotal + setupFee`                                       |

Reference values (from spec acceptance scenarios):

| Input                          | material | machine | subtotal | setup | total   |
|--------------------------------|----------|---------|----------|-------|---------|
| 100 g, 5 h, PLA, qty 1         | 250      | 1250    | 1500     | 500   | 2000    |
| 100 g, 5 h, PLA, qty 3         | 250      | 1250    | 4500     | 500   | 5000    |

### State transitions (quote subject)

```text
            selection event                 edit weight/time/material
  [Custom part] ───────────────► [From model: <name>] ───────────────► [Custom part]
                                        │  ▲
                                        └──┘ another selection event (replaces values, keeps quantity)
```

Editing `quantity` does not change the subject.
