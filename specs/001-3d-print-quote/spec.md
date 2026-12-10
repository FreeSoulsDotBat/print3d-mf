# Feature Specification: 3D Print Quote

**Feature Branch**: `001-3d-print-quote`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "TruthsForge Print Lab: a single English-language page where a customer
browses a catalog of 3D-printable models and gets an instant price quote. The page shell shows the
catalog and the quote calculator side by side. The catalog lists 6 models (name, category, icon,
estimated weight in grams, print time in hours, suggested material) with a category filter.
Selecting a model pre-fills the quote calculator, which stays editable and also works fully
manually. Price = material cost (weight × material price per kg) + machine cost (hours × hourly
rate) per unit, times quantity, plus a fixed setup fee, shown as a line-by-line breakdown in USD.
Materials: PLA $25/kg, PETG $30/kg, Resin $45/kg; machine $2.50/h; setup $5. Catalog and quote are
released independently by different owners, and each section shows its own name and version."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get a price for a custom part (Priority: P1)

A customer who already knows their part's estimated weight and print time enters those values,
picks a material and a quantity, and immediately sees the total price with a breakdown of how it
was calculated.

**Why this priority**: The quote is the core business value: it is what turns a visitor into a
customer. It is useful on its own, even without a catalog.

**Independent Test**: Open the quote section on its own, enter weight, print time, material and
quantity, and verify the total and breakdown match the pricing rules.

**Acceptance Scenarios**:

1. **Given** the quote calculator is empty, **When** the customer enters 100 g, 5 h, PLA and
   quantity 1, **Then** the breakdown shows material $2.50, machine $12.50, setup $5.00 and a
   total of $20.00.
2. **Given** a valid quote is displayed, **When** the customer changes the quantity to 3, **Then**
   the total updates immediately to $50.00 (per-unit costs × 3, setup fee charged once).
3. **Given** a valid quote is displayed, **When** the customer switches the material from PLA to
   Resin, **Then** the material cost and the total update immediately.
4. **Given** the calculator, **When** the customer enters an invalid value (empty, zero, negative,
   or above the allowed maximum), **Then** a clear message explains the valid range and no total is
   shown until the input is valid.

---

### User Story 2 - Browse the model catalog (Priority: P2)

A customer without a design of their own browses ready-made models, sees each model's key
characteristics, and narrows the list by category.

**Why this priority**: The catalog helps customers who do not know weight or print time, which
lowers the barrier to requesting a quote. It depends on nothing else to be useful as a showcase.

**Independent Test**: Open the catalog section on its own and verify all models are listed with
their details and that the category filter narrows the list correctly.

**Acceptance Scenarios**:

1. **Given** the catalog is open, **When** no filter is applied, **Then** all 6 models are shown,
   each with name, category, icon, estimated weight (g), print time (h) and suggested material.
2. **Given** the catalog is open, **When** the customer selects a category, **Then** only models of
   that category are shown, and selecting "All" shows every model again.

---

### User Story 3 - Quote a catalog model in one click (Priority: P3)

A customer selects a model in the catalog and the quote calculator is filled in automatically
with that model's weight, print time and suggested material, so the price appears without typing.
The customer can still adjust any value.

**Why this priority**: It connects the two sections into one smooth journey, but each section
already delivers value without it.

**Independent Test**: With both sections on the page, select a model and verify the calculator
shows that model's values and the matching price; then edit a value and verify the price follows.

**Acceptance Scenarios**:

1. **Given** both sections are visible, **When** the customer selects a model, **Then** the
   calculator shows that model's weight, print time and suggested material, the model's name is
   shown as the quote's subject, and the price is calculated.
2. **Given** a model was selected, **When** the customer edits the weight, **Then** the price
   updates and the quote is no longer labeled with the model's name (it is now a custom part).
3. **Given** a model was selected, **When** the customer selects a different model, **Then** the
   calculator is replaced with the new model's values; the chosen quantity is kept.
4. **Given** a model is highlighted as selected in the catalog, **When** the customer looks at the
   catalog, **Then** the selected model is visually distinguished from the others.

---

### User Story 4 - Reliable page with visible section versions (Priority: P4)

The product team (and anyone reviewing a release) can see which version of each section is live,
and customers are never left with a broken page if one section is temporarily unavailable.

**Why this priority**: Catalog and quote are released independently; operators need to confirm
what is live, and an outage in one section must not take down the whole page.

**Independent Test**: Load the page and read each section's name and version; then make one
section unavailable and verify the rest of the page still works and shows a friendly message in
place of the missing section.

**Acceptance Scenarios**:

1. **Given** the page is loaded, **When** the customer looks at each section, **Then** each section
   displays its name and version (e.g. "quote v1.0.0").
2. **Given** a new version of one section is released, **When** the page is reloaded, **Then** that
   section shows the new version while the other section and the page shell are unchanged.
3. **Given** one section cannot be loaded, **When** the page opens, **Then** the header and the other
   section work normally and the missing section shows a short, friendly unavailability message.
4. **Given** a section is still loading, **When** the page opens, **Then** a loading indicator is shown
   in that section's area.

---

### Edge Cases

- Weight or print time entered with decimals (e.g. 12.5 g, 0.75 h) → accepted.
- Weight is 0, negative, empty or above 5,000 g → rejected with a range message.
- Print time is 0, negative, empty or above 200 h → rejected with a range message.
- Quantity is not a whole number, below 1 or above 100 → rejected with a range message.
- Category filter that matches no model → not possible with the fixed catalog; every category
  offered in the filter has at least one model.
- A model is selected while the quote section is unavailable → the catalog still works; nothing
  breaks and no error is shown in the catalog.
- Monetary amounts with fractions of a cent → each line is rounded to the nearest cent, and the
  total equals the sum of the displayed lines.
- Narrow screens (phone width) → the two sections stack vertically instead of side by side.

## Requirements *(mandatory)*

### Functional Requirements

**Page shell**

- **FR-001**: The page MUST show a header with the brand name "TruthsForge Print Lab".
- **FR-002**: The page MUST show the catalog and the quote calculator side by side on wide screens
  and stacked on narrow screens.
- **FR-003**: The page MUST keep working when one section fails to load, showing a friendly
  message in that section's place, and MUST show a loading indicator while a section loads.
- **FR-004**: All user-facing text MUST be in English.

**Catalog**

- **FR-005**: The catalog MUST list 6 models, each with name, category, icon, estimated weight in
  grams, estimated print time in hours and suggested material.
- **FR-006**: The catalog MUST offer a category filter including an "All" option.
- **FR-007**: When a model is selected, the catalog MUST announce the selection (model name,
  weight, print time and suggested material) so that other sections of the page can react to it,
  and MUST visually mark the selected model.

**Quote calculator**

- **FR-008**: The calculator MUST accept weight (g), print time (h), material and quantity.
- **FR-009**: The calculator MUST offer the materials PLA ($25/kg), PETG ($30/kg) and Resin
  ($45/kg).
- **FR-010**: The calculator MUST compute: material cost per unit = weight (kg) × material price
  per kg; machine cost per unit = print time (h) × $2.50; subtotal = (material + machine) ×
  quantity; total = subtotal + $5.00 setup fee charged once per quote.
- **FR-011**: The calculator MUST show a breakdown with material cost, machine cost, quantity,
  setup fee and total, in US dollars with two decimals.
- **FR-012**: The calculator MUST recalculate immediately whenever any input changes, with no
  "calculate" button.
- **FR-013**: The calculator MUST validate inputs within these ranges: weight > 0 and ≤ 5,000 g;
  print time > 0 and ≤ 200 h; quantity a whole number from 1 to 100. Invalid input MUST show a
  message stating the valid range, and no total is shown until all inputs are valid.
- **FR-014**: When a catalog selection is announced, the calculator MUST fill in weight, print
  time and material from it, keep the current quantity, and show the model name as the subject of
  the quote. Editing weight, print time or material afterwards MUST turn the quote into a custom
  part (no model name shown).
- **FR-015**: The calculator MUST be fully usable without any catalog selection.

**Independent release**

- **FR-016**: Each section (catalog, quote) MUST display its own name and current version.
- **FR-017**: A new version of the catalog or the quote MUST be releasable without republishing
  the page shell or the other section, and MUST appear on the page after a reload.
- **FR-018**: Each section MUST be viewable on its own, outside the page shell, for development
  and review.

### Key Entities

- **Model**: a ready-made 3D-printable item in the catalog. Attributes: identifier, name, category,
  icon, estimated weight (g), estimated print time (h), suggested material.
- **Category**: a grouping of models used by the filter (e.g. Home, Tools, Gadgets).
- **Material**: a printable material with a name and a price per kilogram (USD).
- **Quote input**: weight, print time, material, quantity, and optionally the model it came from.
- **Quote breakdown**: material cost, machine cost, quantity, setup fee and total, all in USD.
- **Model selection**: the announcement made by the catalog when a customer picks a model;
  carries the model's name, weight, print time and suggested material.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A customer can get a price for a catalog model in a single click, and for a custom
  part in under 30 seconds of input.
- **SC-002**: The displayed price updates in under 1 second after any input change.
- **SC-003**: 100% of the acceptance-scenario prices in this spec are reproduced exactly (to the
  cent) by the calculator.
- **SC-004**: A new version of one section can be released and seen live on the page without any
  change to, or release of, the page shell or the other section.
- **SC-005**: When one section is unavailable, the rest of the page remains fully usable in 100% of
  attempts.
- **SC-006**: A reviewer can identify the live version of each section in under 5 seconds by
  looking at the page.

## Assumptions

- The audience is the company's technical reviewers; the page is a realistic demo, not a
  production storefront.
- No accounts, checkout, payment, order submission or persistence: the quote is informational and
  resets on page reload.
- Prices are fixed demo values in USD; no taxes, shipping, discounts or currency conversion.
- The catalog has exactly 6 fixed models across 3 categories; no search, sorting or pagination.
- Icons are simple symbols (e.g. emoji); no photos or 3D previews.
- Weight and print time in the catalog are estimates supplied with each model.
- Adding the TPU material is intentionally out of scope here; it will be specified as a separate
  follow-up feature to demonstrate an independent release of the quote section.
