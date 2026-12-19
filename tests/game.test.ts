import { expect, test } from 'vitest';
import { dataset } from '../src/data/dataset';
import { newScenario } from '../src/data/scenario';
import { simulate } from '../src/engine';
import { reached, score } from '../src/engine/game';
const make = (region: string) => newScenario(region, 'test', 'Test', '2026-12-19T00:00:00.000Z');

test('weighted scoring and challenge objectives', () => {
  const base = simulate(make('shanghai'), dataset);
  const value = score(base, base);
  expect(value.points).toBeCloseTo(100 * (0.3 * value.diversion + 0.25 * value.controlled + 0.25 * value.reduction + 0.2 * value.energy));
  expect(reached('shanghai', base, base)).toBe(true);
  expect(reached('shanghai', { ...base, energy: { ...base.energy, netKWh: -1 } }, base)).toBe(false);
  const city = simulate({ ...make('lagos'), overrides: { collectionCoverage: 0.9, tech: { uncollectedBurn: 0 } } }, dataset);
  expect(reached('collection', { ...city, treatmentFeed: { ...city.treatmentFeed, openBurning: 0 } }, city)).toBe(true);
  expect(reached('collection', { ...city, treatmentFeed: { ...city.treatmentFeed, openBurning: 1 } }, city)).toBe(false);
  const china = simulate(make('china'), dataset);
  expect(reached('carbon', { ...china, carbon: { ...china.carbon, tCO2e: { ...china.carbon.tCO2e, total: china.carbon.tCO2e.total * 0.79 } } }, china)).toBe(true);
});

test('2050 world forecast remains inside the published benchmark window', () => {
  const result = simulate({ ...make('world'), horizonYear: 2050 }, dataset);
  expect(result.generation.year).toBeGreaterThan(3.4e9 * 0.85);
  expect(result.generation.year).toBeLessThan(3.8e9 * 1.15);
  expect(result.population.total).toBeCloseTo(9.66e9, -7);
  expect(result.range.low.generation.year).toBeLessThan(result.generation.year);
  expect(result.range.high.generation.year).toBeGreaterThan(result.generation.year);
  expect(simulate({ ...make('shanghai'), horizonYear: 2050 }, dataset).population.total).toBeLessThan(dataset.shanghai.population.value);
});

