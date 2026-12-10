import { useMemo, useState, type ChangeEvent } from 'react';
import {
  calculateQuote,
  formatUsd,
  MACHINE_RATE_PER_HOUR,
  MATERIALS,
  validateQuoteInput,
  type QuoteInput,
} from './pricing.ts';
import './Quote.css';

/** Raw form values are kept as strings so the user can clear a field while typing. */
type FormValues = {
  weightGrams: string;
  printHours: string;
  materialId: string;
  quantity: string;
};

type Field = keyof FormValues;

const INITIAL_VALUES: FormValues = {
  weightGrams: '',
  printHours: '',
  materialId: MATERIALS[0].id,
  quantity: '1',
};

const toInput = (values: FormValues): QuoteInput => ({
  weightGrams: Number(values.weightGrams || Number.NaN),
  printHours: Number(values.printHours || Number.NaN),
  materialId: values.materialId,
  quantity: Number(values.quantity || Number.NaN),
});

/**
 * Exposed module `print3d_quote/Quote`.
 * Contract: specs/001-3d-print-quote/contracts/exposed-modules.md
 */
export default function Quote() {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});

  // Recalculated on every change: no "calculate" button (FR-012).
  const input = useMemo(() => toInput(values), [values]);
  const validation = useMemo(() => validateQuoteInput(input), [input]);
  const breakdown = validation.valid ? calculateQuote(input) : null;
  const material = MATERIALS.find((m) => m.id === values.materialId);

  const update = (field: Field) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setTouched((current) => ({ ...current, [field]: true }));
  };

  /** Show a field's error only after the customer has interacted with it. */
  const errorFor = (field: Field) =>
    !validation.valid && touched[field] ? validation.errors[field] : undefined;

  const numberField = (field: Field, label: string, unit: string, step: string, max: number) => {
    const error = errorFor(field);
    return (
      <label className="p3d-quote-field">
        <span className="p3d-quote-label">{label}</span>
        <span className="p3d-quote-input-wrap">
          <input
            className="p3d-quote-input"
            type="number"
            inputMode="decimal"
            min="0"
            max={max}
            step={step}
            placeholder="0"
            value={values[field]}
            onChange={update(field)}
            aria-invalid={Boolean(error)}
          />
          <span className="p3d-quote-unit">{unit}</span>
        </span>
        {error && <span className="p3d-quote-error">{error}</span>}
      </label>
    );
  };

  return (
    <div className="p3d-quote">
      <div className="p3d-quote-header">
        <h2>Instant quote</h2>
        <p className="p3d-quote-subject">
          Quote for: <strong>Custom part</strong>
        </p>
      </div>

      <div className="p3d-quote-form">
        {numberField('weightGrams', 'Weight', 'g', '0.1', 5000)}
        {numberField('printHours', 'Print time', 'h', '0.25', 200)}

        <label className="p3d-quote-field">
          <span className="p3d-quote-label">Material</span>
          <select className="p3d-quote-input" value={values.materialId} onChange={update('materialId')}>
            {MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {formatUsd(m.pricePerKgCents)}/kg
              </option>
            ))}
          </select>
        </label>

        {numberField('quantity', 'Quantity', 'pcs', '1', 100)}
      </div>

      {breakdown && material ? (
        <table className="p3d-quote-breakdown">
          <tbody>
            <tr>
              <th scope="row">
                Material <small>{material.name}, {input.weightGrams} g</small>
              </th>
              <td>{formatUsd(breakdown.materialPerUnit)} / unit</td>
            </tr>
            <tr>
              <th scope="row">
                Machine time{' '}
                <small>
                  {input.printHours} h × {formatUsd(MACHINE_RATE_PER_HOUR)}/h
                </small>
              </th>
              <td>{formatUsd(breakdown.machinePerUnit)} / unit</td>
            </tr>
            <tr>
              <th scope="row">Quantity</th>
              <td>× {breakdown.quantity}</td>
            </tr>
            <tr>
              <th scope="row">Subtotal</th>
              <td>{formatUsd(breakdown.subtotal)}</td>
            </tr>
            <tr>
              <th scope="row">
                Setup fee <small>once per order</small>
              </th>
              <td>{formatUsd(breakdown.setupFee)}</td>
            </tr>
            <tr className="p3d-quote-total">
              <th scope="row">Total</th>
              <td>{formatUsd(breakdown.total)}</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p className="p3d-quote-hint">
          Enter a valid weight, print time and quantity to see your price.
        </p>
      )}
    </div>
  );
}
