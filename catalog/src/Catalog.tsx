import { useState } from 'react';
import { CATEGORIES, filterModels, type CategoryFilter } from './filter.ts';
import { MATERIAL_LABELS, MODELS } from './models.ts';
import './Catalog.css';

const FILTERS: readonly CategoryFilter[] = ['All', ...CATEGORIES];

/**
 * Exposed module `print3d_catalog/Catalog`.
 * Contract: specs/001-3d-print-quote/contracts/exposed-modules.md
 */
export default function Catalog() {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const visibleModels = filterModels(MODELS, filter);

  return (
    <div className="p3d-catalog">
      <div className="p3d-catalog-header">
        <h2>Model catalog</h2>
        <p>Ready-to-print models with estimated weight and print time.</p>
      </div>

      <div className="p3d-catalog-filters" role="group" aria-label="Filter by category">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            className="p3d-catalog-filter"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
          >
            {option}
          </button>
        ))}
      </div>

      <ul className="p3d-catalog-grid">
        {visibleModels.map((model) => (
          <li key={model.id}>
            <button type="button" className="p3d-catalog-card">
              <span className="p3d-catalog-icon" aria-hidden="true">
                {model.icon}
              </span>
              <span className="p3d-catalog-name">{model.name}</span>
              <span className="p3d-catalog-category">{model.category}</span>
              <span className="p3d-catalog-specs">
                <span>{model.weightGrams} g</span>
                <span>{model.printHours} h</span>
                <span>{MATERIAL_LABELS[model.suggestedMaterial] ?? model.suggestedMaterial}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
