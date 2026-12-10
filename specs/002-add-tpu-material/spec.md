# Feature Specification: Add TPU Material

**Feature Branch**: `002-add-tpu-material`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Customers ask for flexible parts (phone cases, gaskets, bumpers).
Add TPU, a flexible material, to the quote calculator at $40/kg. Release it as a new version of
the quote section only, without changing the page shell or the catalog."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Quote a flexible part in TPU (Priority: P1)

A customer who needs a flexible part selects TPU in the quote calculator and sees the price
calculated with the TPU price per kilogram.

**Why this priority**: It is the whole feature: a new sellable material.

**Independent Test**: Open the quote section, choose TPU, enter 100 g / 5 h / qty 1 and check the
breakdown.

**Acceptance Scenarios**:

1. **Given** the quote calculator, **When** the customer opens the material list, **Then** TPU is
   offered with its price ($40.00/kg) after PLA, PETG and Resin.
2. **Given** 100 g, 5 h, quantity 1, **When** the customer selects TPU, **Then** the breakdown
   shows material $4.00, machine $12.50, setup $5.00 and a total of $21.50.
3. **Given** the new quote version is released, **When** the page is reloaded, **Then** the quote
   section shows version 1.1.0 while the page shell and the catalog are unchanged.

### Edge Cases

- A catalog model that suggests TPU (not in the current catalog) → TPU is now applied as the
  material. Older quote versions still keep the current material (contract listener rules).
- Rolling the quote back to 1.0.0 → TPU disappears from the list; nothing else on the page
  changes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The quote calculator MUST offer TPU at $40.00 per kilogram, listed after Resin.
- **FR-002**: Pricing rules (machine rate, setup fee, rounding, validation) MUST stay unchanged.
- **FR-003**: The release MUST change only the quote section; the page shell and the catalog MUST
  NOT be rebuilt or redeployed.
- **FR-004**: The quote section MUST display version 1.1.0.

### Key Entities

- **Material**: gains a fourth entry, TPU ($40.00/kg). No other entity changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A TPU quote for 100 g / 5 h / qty 1 shows exactly $21.50.
- **SC-002**: The new quote version reaches the live page with zero changes to the page shell or
  the catalog, and can be rolled back the same way.

## Assumptions

- $40/kg is a demo price for a typical TPU 95A filament.
- No catalog changes: catalog models keep their current suggested materials.
