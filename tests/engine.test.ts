import { performance } from 'node:perf_hooks';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { dataset } from '../src/data/dataset';
import { asComposition, asMix } from '../src/data/observations';
import { newScenario, type Overrides } from '../src/data/scenario';
import { ages, categories, pathways, type AgeShares } from '../src/data/schema';
import { canExport, effectiveInputs, simulate, simulateRegion, techValues, validate } from '../src/engine';
import { profileForScenario, segmentInputs } from '../src/engine/aggregate';
import { biogasPower, methaneGenerated, methanePower, wtePower } from '../src/engine/energy';
import { ageCalibratedRates, generation } from '../src/engine/generation';
import { combine, normalize, record, sum } from '../src/engine/math';
import { adjustAge, distributePopulation } from '../src/engine/population';
import { treatmentFlows } from '../src/engine/treatment';

const scenario = (region = 'world', overrides: Overrides = {}) => ({
  ...newScenario(region, 'test', 'Engine regression', '2026-12-19T00:00:00.000Z'), overrides,
});
const ageShares = { child: 0.2, adult: 0.6, elder: 0.2 };
const factors: AgeShares = { child: 0.7, adult: 1, elder: 0.85 };
const tech = techValues({}, 'base');
const sample = asComposition({ paper: 0.20, plastic: 0.10, food: 0.50, glass: 0.10, metal: 0.10 });

describe('population and generation', () => {
  it('preserves locked shares and normalizes all editable share vectors', () => {
    const value = fc.double({ min: 0, max: 1, noNaN: true });
    fc.assert(fc.property(value, value, value, value, fc.constantFrom(...ages), (a, b, c, next, target) => {
      const shares = normalize(ages, { child: a, adult: b, elder: c });
      const locked = [ages.find(age => age !== target)!];
      const actual = adjustAge(shares, target, next, locked);
      expect(Math.abs(sum(Object.values(actual)) - 1)).toBeLessThanOrEqual(1e-9);
      expect(actual[locked[0]]).toBe(shares[locked[0]]);
      for (const normalized of [normalize(categories, record(categories, key => key === 'food' ? a : b)), normalize(pathways, record(pathways, key => key === 'recycling' ? c : b))]) {
        expect(sum(Object.values(normalized))).toBeCloseTo(1, 9);
      }
    }));
    expect(adjustAge(ageShares, 'child', 0.8, ['child'])).toEqual(ageShares);
    expect(adjustAge(ageShares, 'child', 0.8, ['adult', 'elder'])).toEqual(ageShares);
    expect(adjustAge({ child: 1, adult: 0, elder: 0 }, 'child', 0.5)).toEqual({ child: 0.5, adult: 0.25, elder: 0.25 });
    expect(sum(Object.values(normalize(ages, { child: 0, adult: 0, elder: 0 })))).toBeCloseTo(1, 9);
    expect(distributePopulation(100, ageShares)).toEqual({ total: 100, byAge: { child: 20, adult: 60, elder: 20 } });
  });

  it('reproduces the calibration anchor exactly and preserves monotonicity', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 1e9 }), fc.double({ min: 0.1, max: 4.5, noNaN: true }), (p, base) => {
      const perCapita = ageCalibratedRates(base, ageShares, ageShares, factors);
      expect(generation(p, perCapita.average).day).toBe(p * base / 1000);
      expect(generation(p + 1, perCapita.average).day).toBeGreaterThan(generation(p, perCapita.average).day);
      expect(generation(p, base + 0.01).day).toBeGreaterThan(generation(p, base).day);
    }));
    expect(ageCalibratedRates(1, ageShares, { child: 0.2, adult: 0.5, elder: 0.3 }, factors).average).toBeLessThan(1);
    expect(generation(1000, 1)).toEqual({ day: 1, week: 7, month: 365 / 12, year: 365 });
  });
});

describe('treatment, energy and carbon', () => {
  it('conserves mass with recycling losses and separates uncollected waste', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (coverage) => {
      const mix = asMix({ recycling: 0.15, biological: 0.20, incineration: 0.30, sanitaryLandfill: 0.35 });
      const flows = treatmentFlows(1e6, sample, coverage, mix, { ...tech, uncollectedBurn: 0.10, bottomAshReuse: 0.75 });
      expect(flows.massBalance / 1e6).toBeCloseTo(1, 9);
      expect(sum(Object.values(flows.primary)) + flows.uncollected).toBeCloseTo(1e6, 6);
      expect(flows.uncollectedDump + flows.uncollectedBurn).toBeCloseTo(flows.uncollected, 6);
      expect(flows.rejectedToIncineration + flows.rejectedToLandfill).toBeCloseTo(flows.rejectedMass, 6);
      expect(flows.reusedBottomAsh + flows.landfilledBottomAsh).toBeCloseTo(flows.bottomAsh, 6);
    }));
    expect(validate(sample, asMix({ recycling: 0.7, biological: 0.3 }), 100)).toContainEqual({ code: 'recyclingLimit', severity: 'error' });
    expect(validate(sample, asMix({ biological: 0.9, recycling: 0.1 }), 100)).toContainEqual({ code: 'biologicalLimit', severity: 'error' });
    expect(canExport(validate(sample, asMix({ recycling: 1 }), 0))).toBe(true);
  });

  it('checks energy, GHG and explicitly separates substituted energy', () => {
    const result = simulate(scenario('china'), dataset);
    const { total: consumed, ...loads } = result.energy.consumedKWh;
    const { total: recovered, ...sources } = result.energy.recoveredKWh;
    const { total: emitted, ...emissions } = result.carbon.tCO2e;
    expect(consumed).toBeCloseTo(sum(Object.values(loads)), 5);
    expect(recovered).toBeCloseTo(sum(Object.values(sources)), 5);
    expect(emitted).toBeCloseTo(sum(Object.values(emissions)), 5);
    expect(result.energy.netKWh).toBeCloseTo(recovered - consumed, 5);
    expect(result.energy.wte.exported).toBeCloseTo(result.energy.wte.gross - result.energy.wte.selfUse, 5);
    const material = simulate(scenario('shanghai'), dataset);
    expect(material.energy.avoidedKWh).toBeGreaterThan(0);
    expect(material.carbon.avoidedByRecycling).toBeGreaterThan(0);
    expect(result.carbon.biogenicCO2).toBeGreaterThan(0);
  });

  it('uses independent hand-calculated energy and methane units', () => {
    const simplified = { ...tech, methaneDensity: 0.5, methaneLhv: 10, digestionYield: 100, digestionMethane: 0.6,
      digestionEfficiency: 0.35, dieselLiters: 4, dieselLhv: 36, dieselCo2: 2.65 };
    expect(methanePower(1, 0.35, simplified)).toBe(7000);
    expect(biogasPower(2, simplified)).toBe(420);
    const city = simulateRegion(dataset.shanghai, { population: 1000, wastePerCapita: 1, collectionCoverage: 1,
      tech: { dieselLiters: 4, dieselLhv: 36, dieselCo2: 2.65 } }, 'base');
    expect(city.totals.energy.consumedKWh.collection).toBe(40);
    expect(city.totals.carbon.tCO2e.collection).toBeCloseTo(0.0106, 10);
    expect(methaneGenerated(asComposition({ food: 1 }), 1, tech)).toBeCloseTo(0.05, 10);
    expect(methaneGenerated(asComposition({ plastic: 2, glass: 3, metal: 4 }), 1, tech)).toBe(0);
    const baseline = wtePower(asComposition({ plastic: 1 }), tech);
    expect(wtePower(asComposition({ glass: 0.5, plastic: 0.5 }), tech).perTonne).toBeLessThan(baseline.perTonne);
    expect(wtePower(asComposition({ metal: 1 }), tech).exported).toBe(0);
    expect(wtePower(asComposition({}), tech).perTonne).toBe(0);
  });

  it('exposes infrastructure, both GWP versions, digestion, and error severity', () => {
    const overrides: Overrides = { population: 18000, wastePerCapita: 1, collectionCoverage: 1, composition: sample,
      treatmentMix: asMix({ biological: 0.25, openBurning: 0.25, sanitaryLandfill: 0.25, incineration: 0.25 }),
      tech: { digestionShare: 0.5 }, gwpVersion: 'ar5' };
    const result = simulate(scenario('shanghai', overrides), dataset);
    expect(result.infrastructure.trucks).toBe(1);
    expect(result.infrastructure.wtePlants).toBe(1);
    expect(result.infrastructure.landfillAreaHaPerYear).toBeGreaterThan(0);
    expect(result.infrastructure.householdsPowered).toBeGreaterThan(0);
    expect(result.energy.recoveredKWh.biogas).toBeGreaterThan(0);
    expect(result.carbon.tCO2e.openBurning).toBeGreaterThan(0);
    expect(result.carbon.gwpVersion).toBe('ar5');
    expect(result.carbon.tCO2e.landfill).toBeGreaterThan(simulate(scenario('shanghai', { ...overrides, gwpVersion: 'ar6' }), dataset).carbon.tCO2e.landfill);
    expect(canExport(simulate(scenario('shanghai', { treatmentMix: asMix({ recycling: 1 }) }), dataset).warnings)).toBe(false);
  });
});

describe('aggregation and regressions', () => {
  it('matches the published gold anchors', () => {
    const within = (actual: number, expected: number, tolerance: number) => expect(Math.abs(actual / expected - 1)).toBeLessThanOrEqual(tolerance);
    within(simulate(scenario(), dataset).generation.year, 2.1e9, 0.15); // UNEP GWMO 2024 release
    within(simulate(scenario('world-2016'), dataset).generation.year, 2.01e9, 0.10); // World Bank WaW 2.0
    within(simulate(scenario('china-urban'), dataset).collected.year, 262542200, 0.15); // MOHURD 2025 Yearbook
    within(simulate(scenario('shanghai'), dataset).generation.day, 12636000 / 365, 0.20); // Shanghai MEE 2025
    within(simulate(scenario('beijing'), dataset).collected.day, 7897300 / 365, 0.20); // Beijing MEE 2025
    const wte = simulate(scenario('china'), dataset).energy.wte.perTonne;
    expect(wte).toBeGreaterThanOrEqual(250);
    expect(wte).toBeLessThanOrEqual(450);
  });

  it('applies segment overrides and all three cases', () => {
    const profile = dataset.world;
    const overrides: Overrides = { population: profile.population.value / 2, ageShares, wastePerCapita: 1, treatmentMix: asMix({ incineration: 1 }), collectionCoverage: 0.8 };
    const parts = segmentInputs(profile, dataset, overrides);
    expect(sum(parts.map(part => part.overrides.population!))).toBeCloseTo(overrides.population!, 5);
    expect(parts.every(part => part.overrides.wastePerCapitaScale === 1 / profile.wastePerCapita.value)).toBe(true);
    expect(parts[0].overrides.ageShares).toEqual(ageShares);
    const result = simulate(scenario('world', overrides), dataset);
    expect(result.collected.day / result.generation.day).toBeCloseTo(0.8, 9);
    expect(result.warnings).toContainEqual({ severity: 'warning', code: 'combined' });
    expect(result.infrastructure.householdsPowered).toBeUndefined();
    const config = scenario('world');
    const base = simulate(config, dataset);
    expect(base.range.low.generation.day).toBeLessThan(base.generation.day);
    expect(base.range.high.generation.day).toBeGreaterThan(base.generation.day);
    expect(simulate({ ...config, uncertaintyCase: 'low' }, dataset).generation.day).toBe(base.range.low.generation.day);
    expect(simulate({ ...config, uncertaintyCase: 'high' }, dataset).generation.day).toBe(base.range.high.generation.day);
    const old = simulate(scenario('china', { ageDefinition: 'china60' }), dataset);
    expect(old.population.byAge.elder).toBeGreaterThan(simulate(scenario('china'), dataset).population.byAge.elder);
  });

  it('supports custom references and returns actionable errors for missing profiles', () => {
    const city = { ...scenario('custom', { population: 301 }), customCity: { referenceId: 'LIC', name: 'Sample city' } };
    expect(effectiveInputs(city, dataset).profile.name.en).toBe('Sample city');
    expect(simulate(city, dataset).population.total).toBe(301);
    expect(effectiveInputs(scenario('china', { wastePerCapitaScale: 2, gwpVersion: 'ar5' }), dataset).baseRate).toBe(dataset.china.wastePerCapita.value * 2);
    expect(effectiveInputs(scenario('china', { ageDefinition: 'china60' }), dataset).ageShares.elder).toBe(dataset.china.ageShares60?.value.elder);
    expect(() => profileForScenario(dataset, 'missing')).toThrow('Unknown region');
    expect(() => segmentInputs({ ...dataset.world, segments: ['missing'] }, dataset, {})).toThrow('Unknown segment');
    expect(combine([{ n: undefined }, { n: 2 }], sum)).toEqual({ n: 2 });
  });

  it('models water-rich feed warnings and runs under the world time budget', () => {
    expect(simulate(scenario('shanghai', { composition: asComposition({ food: 1 }), treatmentMix: asMix({ incineration: 1 }) }), dataset).warnings.map(x => x.code)).toEqual(['chinaLhv', 'chinaNetKWh']);
    expect(simulate(scenario('USA', { composition: asComposition({ glass: 1 }), treatmentMix: asMix({ incineration: 1 }) }), dataset).warnings.map(x => x.code)).toContain('incomeLhv');
    const config = scenario();
    simulate(config, dataset);
    const start = performance.now();
    for (let i = 0; i < 20; i++) simulate(config, dataset);
    expect((performance.now() - start) / 20).toBeLessThan(20);
  });
});

