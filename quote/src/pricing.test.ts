// Unit tests for the quote's business rules (Constitution V).
// Run: pnpm --filter=print3d-quote test   (Node's built-in runner, native TypeScript stripping)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuote,
  formatUsd,
  MATERIALS,
  validateQuoteInput,
  type QuoteInput,
} from './pricing.ts';

const base: QuoteInput = { weightGrams: 100, printHours: 5, materialId: 'pla', quantity: 1 };

describe('calculateQuote', () => {
  // Reference values: spec.md (US1 scenarios 1-2) and data-model.md.
  it('prices 100 g / 5 h / PLA / qty 1 at $20.00', () => {
    assert.deepEqual(calculateQuote(base), {
      materialPerUnit: 250,
      machinePerUnit: 1250,
      quantity: 1,
      subtotal: 1500,
      setupFee: 500,
      total: 2000,
    });
  });

  it('multiplies per-unit costs by quantity and charges setup once', () => {
    const quote = calculateQuote({ ...base, quantity: 3 });
    assert.equal(quote.subtotal, 4500);
    assert.equal(quote.total, 5000);
  });

  it('uses the selected material price', () => {
    assert.equal(calculateQuote({ ...base, materialId: 'petg' }).materialPerUnit, 300);
    assert.equal(calculateQuote({ ...base, materialId: 'resin' }).materialPerUnit, 450);
  });

  it('rounds each line to whole cents and the total equals the sum of the lines', () => {
    // 33.3 g × $25/kg = 83.25 ¢ → 83 ¢ ; 0.333 h × $2.50 = 83.25 ¢ → 83 ¢
    const quote = calculateQuote({ ...base, weightGrams: 33.3, printHours: 0.333 });
    assert.equal(quote.materialPerUnit, 83);
    assert.equal(quote.machinePerUnit, 83);
    assert.equal(quote.total, quote.subtotal + quote.setupFee);
  });

  it('throws for an unknown material', () => {
    assert.throws(() => calculateQuote({ ...base, materialId: 'unobtainium' }));
  });
});

describe('validateQuoteInput', () => {
  it('accepts valid input, including decimals', () => {
    assert.deepEqual(validateQuoteInput(base), { valid: true });
    assert.deepEqual(validateQuoteInput({ ...base, weightGrams: 12.5, printHours: 0.75 }), {
      valid: true,
    });
  });

  it('accepts the upper boundaries', () => {
    const input = { ...base, weightGrams: 5000, printHours: 200, quantity: 100 };
    assert.deepEqual(validateQuoteInput(input), { valid: true });
  });

  const invalid: Array<[string, Partial<QuoteInput>, keyof QuoteInput]> = [
    ['zero weight', { weightGrams: 0 }, 'weightGrams'],
    ['negative weight', { weightGrams: -1 }, 'weightGrams'],
    ['weight above 5,000 g', { weightGrams: 5000.1 }, 'weightGrams'],
    ['empty weight (NaN)', { weightGrams: Number.NaN }, 'weightGrams'],
    ['zero print time', { printHours: 0 }, 'printHours'],
    ['print time above 200 h', { printHours: 200.1 }, 'printHours'],
    ['quantity 0', { quantity: 0 }, 'quantity'],
    ['quantity 101', { quantity: 101 }, 'quantity'],
    ['fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['unknown material', { materialId: 'unobtainium' }, 'materialId'],
  ];

  for (const [label, patch, field] of invalid) {
    it(`rejects ${label} with a message for "${field}"`, () => {
      const result = validateQuoteInput({ ...base, ...patch });
      assert.equal(result.valid, false);
      assert.ok(!result.valid && typeof result.errors[field] === 'string');
    });
  }
});

describe('catalog data', () => {
  it('offers exactly PLA, PETG and Resin at the spec prices', () => {
    assert.deepEqual(
      MATERIALS.map((m) => [m.id, m.name, m.pricePerKgCents]),
      [
        ['pla', 'PLA', 2500],
        ['petg', 'PETG', 3000],
        ['resin', 'Resin', 4500],
      ],
    );
  });
});

describe('formatUsd', () => {
  it('formats cents as US dollars with two decimals', () => {
    assert.equal(formatUsd(2000), '$20.00');
    assert.equal(formatUsd(83), '$0.83');
    assert.equal(formatUsd(123456), '$1,234.56');
  });
});
