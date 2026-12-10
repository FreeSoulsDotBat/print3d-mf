/**
 * Cross-app event contract (copy owned by this app, see research R2).
 * Source of truth: specs/001-3d-print-quote/contracts/events.md
 */
export type ModelSelectedDetail = {
  modelId: string;
  modelName: string;
  weightGrams: number;
  printHours: number;
  suggestedMaterial: string;
};

export const MODEL_SELECTED_EVENT = 'print3d:catalog:model-selected';
