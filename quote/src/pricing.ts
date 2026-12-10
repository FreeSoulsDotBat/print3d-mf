/**
 * Quote business rules: pure functions, no React (Constitution V).
 * Spec: specs/001-3d-print-quote/spec.md (FR-008 – FR-013)
 * Formulas: specs/001-3d-print-quote/data-model.md
 *
 * All money is handled in integer cents to avoid floating-point drift (research R7).
 */

export type Material = {
  id: string;
  name: string;
  pricePerKgCents: number;
};

export const MATERIALS: readonly Material[] = [
  { id: 'pla', name: 'PLA', pricePerKgCents: 2500 },
  { id: 'petg', name: 'PETG', pricePerKgCents: 3000 },
  { id: 'resin', name: 'Resin', pricePerKgCents: 4500 },
  // Flexible material, added in spec 002 (quote v1.1.0).
  { id: 'tpu', name: 'TPU', pricePerKgCents: 4000 },
];

/** Machine time, per hour, in cents ($2.50/h). */
export const MACHINE_RATE_PER_HOUR = 250;
/** Fixed setup fee charged once per quote, in cents ($5.00). */
export const SETUP_FEE = 500;

export const LIMITS = {
  maxWeightGrams: 5000,
  maxPrintHours: 200,
  minQuantity: 1,
  maxQuantity: 100,
} as const;

export type QuoteInput = {
  weightGrams: number;
  printHours: number;
  materialId: string;
  quantity: number;
};

export type QuoteErrors = Partial<Record<keyof QuoteInput, string>>;

export type ValidationResult = { valid: true } | { valid: false; errors: QuoteErrors };

export type QuoteBreakdown = {
  materialPerUnit: number;
  machinePerUnit: number;
  quantity: number;
  subtotal: number;
  setupFee: number;
  total: number;
};

export function findMaterial(materialId: string): Material | undefined {
  return MATERIALS.find((material) => material.id === materialId);
}

const isPositiveUpTo = (value: number, max: number) =>
  Number.isFinite(value) && value > 0 && value <= max;

/** Checks every field and returns one human-readable message per invalid field. */
export function validateQuoteInput(input: QuoteInput): ValidationResult {
  const errors: QuoteErrors = {};

  if (!isPositiveUpTo(input.weightGrams, LIMITS.maxWeightGrams)) {
    errors.weightGrams = 'Weight must be greater than 0 and at most 5,000 g.';
  }
  if (!isPositiveUpTo(input.printHours, LIMITS.maxPrintHours)) {
    errors.printHours = 'Print time must be greater than 0 and at most 200 h.';
  }
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < LIMITS.minQuantity ||
    input.quantity > LIMITS.maxQuantity
  ) {
    errors.quantity = 'Quantity must be a whole number from 1 to 100.';
  }
  if (!findMaterial(input.materialId)) {
    errors.materialId = 'Choose one of the available materials.';
  }

  return Object.keys(errors).length === 0 ? { valid: true } : { valid: false, errors };
}

/**
 * Price breakdown in cents. Each line is rounded to a whole cent and the total is the sum of
 * the rounded lines, so the displayed numbers always add up. Expects validated input.
 */
export function calculateQuote(input: QuoteInput): QuoteBreakdown {
  const material = findMaterial(input.materialId);
  if (!material) {
    throw new Error(`Unknown material "${input.materialId}"`);
  }

  const materialPerUnit = Math.round((input.weightGrams / 1000) * material.pricePerKgCents);
  const machinePerUnit = Math.round(input.printHours * MACHINE_RATE_PER_HOUR);
  const subtotal = (materialPerUnit + machinePerUnit) * input.quantity;

  return {
    materialPerUnit,
    machinePerUnit,
    quantity: input.quantity,
    subtotal,
    setupFee: SETUP_FEE,
    total: subtotal + SETUP_FEE,
  };
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** 2000 → "$20.00" */
export function formatUsd(cents: number): string {
  return usd.format(cents / 100);
}

/** Values the quote takes from a catalog selection. Quantity is intentionally absent. */
export type SelectionPatch = {
  weightGrams: number;
  printHours: number;
  materialId: string;
  modelName: string;
};

const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * Turns a `print3d:catalog:model-selected` payload into form values.
 * The payload comes from another app (possibly another version), so it is treated as
 * untrusted input. Rules: specs/001-3d-print-quote/contracts/events.md (Listener rules)
 * - Invalid payload → null (ignored).
 * - Unknown suggested material → keep the customer's current material.
 */
export function applySelection(detail: unknown, currentMaterialId: string): SelectionPatch | null {
  if (typeof detail !== 'object' || detail === null) return null;
  const { modelName, weightGrams, printHours, suggestedMaterial } = detail as Record<string, unknown>;

  if (typeof modelName !== 'string' || modelName.trim() === '') return null;
  if (!isPositiveNumber(weightGrams) || !isPositiveNumber(printHours)) return null;

  const materialId =
    typeof suggestedMaterial === 'string' && findMaterial(suggestedMaterial)
      ? suggestedMaterial
      : currentMaterialId;

  return { weightGrams, printHours, materialId, modelName };
}
