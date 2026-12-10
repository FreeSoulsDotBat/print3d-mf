// Unit tests for catalog filtering (Constitution V).
// Run: pnpm --filter=print3d-catalog test
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, filterModels } from './filter.ts';
import { MODELS } from './models.ts';

describe('filterModels', () => {
  it('returns all 6 models for "All"', () => {
    assert.equal(filterModels(MODELS, 'All').length, 6);
  });

  for (const category of ['Home', 'Tools', 'Gadgets'] as const) {
    it(`returns only ${category} models for "${category}"`, () => {
      const result = filterModels(MODELS, category);
      assert.ok(result.length > 0);
      assert.ok(result.every((model) => model.category === category));
    });
  }

  it('keeps the original order', () => {
    const ids = filterModels(MODELS, 'Home').map((model) => model.id);
    assert.deepEqual(ids, ['desk-organizer', 'plant-pot']);
  });
});

describe('CATEGORIES', () => {
  it('lists each category once, in catalog order', () => {
    assert.deepEqual(CATEGORIES, ['Home', 'Tools', 'Gadgets']);
  });

  it('only offers categories that have at least one model (no empty filter results)', () => {
    for (const category of CATEGORIES) {
      assert.ok(filterModels(MODELS, category).length >= 1, `${category} is empty`);
    }
  });
});
