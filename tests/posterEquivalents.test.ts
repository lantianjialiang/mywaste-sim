import { expect, test } from 'vitest';
import { posterEquivalents } from '../src/engine/posterEquivalents';

test('compares total waste by weight and separates collection from incinerator staff', () => {
  const results = posterEquivalents(1.05, 3, 333_000 / 365);
  expect(results.hamburgers).toBeCloseTo(10_000, 8);
  expect(results.collectionShifts).toBe(6);
  expect(results.incinerationStaff).toBeCloseTo(70, 8);
  expect(posterEquivalents(1.05, 0, 0)).toEqual({ ...results, collectionShifts: 0, incinerationStaff: 0 });
});
