import { MODELS, type Category, type Model } from './models.ts';

export type CategoryFilter = 'All' | Category;

/** Categories offered by the filter: derived from the data, so none can be empty. */
export const CATEGORIES: readonly Category[] = [...new Set(MODELS.map((model) => model.category))];

/** Pure filter used by the catalog UI (spec US2, FR-006). */
export function filterModels(models: readonly Model[], filter: CategoryFilter): readonly Model[] {
  return filter === 'All' ? models : models.filter((model) => model.category === filter);
}
