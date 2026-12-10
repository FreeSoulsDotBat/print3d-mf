/**
 * Catalog data, owned by the catalog app (Constitution V).
 * Seed data: specs/001-3d-print-quote/data-model.md
 */

export type Category = 'Home' | 'Tools' | 'Gadgets';

export type Model = {
  id: string;
  name: string;
  category: Category;
  /** A single emoji used as the card icon. */
  icon: string;
  weightGrams: number;
  printHours: number;
  /** Material id understood by the quote app: "pla" | "petg" | "resin". */
  suggestedMaterial: string;
};

export const MODELS: readonly Model[] = [
  {
    id: 'desk-organizer',
    name: 'Desk Organizer',
    category: 'Home',
    icon: '🗂️',
    weightGrams: 120,
    printHours: 6,
    suggestedMaterial: 'pla',
  },
  {
    id: 'plant-pot',
    name: 'Plant Pot',
    category: 'Home',
    icon: '🪴',
    weightGrams: 85,
    printHours: 4,
    suggestedMaterial: 'petg',
  },
  {
    id: 'cable-clips',
    name: 'Cable Clip Set',
    category: 'Tools',
    icon: '🔌',
    weightGrams: 15,
    printHours: 1,
    suggestedMaterial: 'pla',
  },
  {
    id: 'wall-hook',
    name: 'Heavy-Duty Wall Hook',
    category: 'Tools',
    icon: '🪝',
    weightGrams: 40,
    printHours: 2,
    suggestedMaterial: 'petg',
  },
  {
    id: 'phone-stand',
    name: 'Phone Stand',
    category: 'Gadgets',
    icon: '📱',
    weightGrams: 60,
    printHours: 3,
    suggestedMaterial: 'pla',
  },
  {
    id: 'mini-figurine',
    name: 'Mini Figurine',
    category: 'Gadgets',
    icon: '🗿',
    weightGrams: 25,
    printHours: 5,
    suggestedMaterial: 'resin',
  },
];

/** Display names for material ids (the quote app owns prices; the catalog only labels). */
export const MATERIAL_LABELS: Record<string, string> = {
  pla: 'PLA',
  petg: 'PETG',
  resin: 'Resin',
};
