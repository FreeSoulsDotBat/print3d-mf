import { useState } from 'react';
import { MODEL_SELECTED_EVENT, type ModelSelectedDetail } from './events.ts';
import { CATEGORIES, filterModels, type CategoryFilter } from './filter.ts';
import { MATERIAL_LABELS, MODELS, type Model } from './models.ts';
import './Catalog.css';

const FILTERS: readonly CategoryFilter[] = ['All', ...CATEGORIES];

/**
 * Announces a selection to whoever is listening (today: the quote remote).
 * The catalog does not know who listens. Contract: specs/001-3d-print-quote/contracts/events.md
 */
function announceSelection(model: Model) {
  const detail: ModelSelectedDetail = {
    modelId: model.id,
    modelName: model.name,
    weightGrams: model.weightGrams,
    printHours: model.printHours,
    suggestedMaterial: model.suggestedMaterial,
  };
  window.dispatchEvent(new CustomEvent<ModelSelectedDetail>(MODEL_SELECTED_EVENT, { detail }));
}

/**
 * Exposed module `print3d_catalog/Catalog`.
 * Contract: specs/001-3d-print-quote/contracts/exposed-modules.md
 */
export default function Catalog() {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const visibleModels = filterModels(MODELS, filter);

  return (
    <div className="p3d-catalog">
      <div className="p3d-catalog-header">
        <h2>Model catalog</h2>
        <p>Ready-to-print models. Select one to get an instant quote.</p>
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
            <button
              type="button"
              className="p3d-catalog-card"
              aria-pressed={selectedModelId === model.id}
              onClick={() => {
                setSelectedModelId(model.id);
                announceSelection(model);
              }}
            >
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

      {/* Which version of this remote is live (US4, FR-016). Injected at build time. */}
      <p className="p3d-catalog-version">catalog v{__APP_VERSION__}</p>
    </div>
  );
}
