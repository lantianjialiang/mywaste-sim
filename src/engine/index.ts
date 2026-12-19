import { ageDefaults, units } from '../data/constants';
import type { Dataset } from '../data/dataset';
import type { Overrides, Scenario, TechValues, UncertaintyCase } from '../data/scenario';
import { ages, type RegionProfile } from '../data/schema';
import { techDefaults, techKeys, wteChecks } from '../data/techDefaults';
import { profileForScenario } from './aggregate';
import { carbon } from './carbon';
import { compositionMass } from './composition';
import { forecastSegments } from './forecast';
import { energy } from './energy';
import { ageCalibratedRates, generation } from './generation';
import { infrastructure } from './infrastructure';
import { combine, estimate, record, sum } from './math';
import { distributePopulation } from './population';
import { treatmentFlows } from './treatment';
import { validate, type Warning } from './validate';

export { canExport, validate } from './validate';

export function techValues(overrides: Overrides, choice: UncertaintyCase): TechValues {
  return record(techKeys, key => overrides.tech?.[key] ?? estimate(techDefaults[key], choice));
}

export function simulateRegion(profile: RegionProfile, overrides: Overrides, choice: UncertaintyCase) {
  const baseline = (overrides.ageDefinition === 'china60' ? profile.ageShares60 : undefined)?.value ?? profile.ageShares.value;
  const agesForScenario = overrides.ageShares ?? baseline;
  const population = distributePopulation(overrides.population ?? estimate(profile.population, choice), agesForScenario);
  const factor = overrides.ageFactors ?? record(ages, age => estimate(ageDefaults[age], choice));
  const baseRate = (overrides.wastePerCapita ?? estimate(profile.wastePerCapita, choice)) * (overrides.wastePerCapitaScale ?? 1);
  const perCapita = ageCalibratedRates(baseRate, baseline, agesForScenario, factor);
  const amounts = generation(population.total, perCapita.average);
  const composition = overrides.composition ?? profile.composition.value;
  const mix = overrides.treatmentMix ?? profile.treatmentMix.value;
  const tech = techValues(overrides, choice);
  const flows = treatmentFlows(amounts.day, composition, overrides.collectionCoverage ?? estimate(profile.collectionCoverage, choice), mix, tech);
  const warnings = validate(composition, mix, flows.collected);
  const power = energy(flows, tech);
  const isChina = profile.countryId === 'CHN' || profile.id === 'CHN';
  const heatRange = isChina ? wteChecks.chinaLhv : profile.incomeId === 'HIC' ? wteChecks.highIncomeLhv : undefined;
  if (heatRange && flows.feedMass.incineration && (power.wte.lhv < heatRange[0] || power.wte.lhv > heatRange[1])) {
    warnings.push({ severity: 'warning', code: isChina ? 'chinaLhv' : 'incomeLhv' });
  }
  if (isChina && flows.feedMass.incineration && (power.wte.perTonne < wteChecks.chinaNetKWh[0] || power.wte.perTonne > wteChecks.chinaNetKWh[1])) {
    warnings.push({ severity: 'warning', code: 'chinaNetKWh' });
  }
  return {
    totals: {
      population,
      generation: amounts,
      collected: { day: flows.collected, year: flows.collected * units.daysPerYear },
      composition: compositionMass(amounts.day, composition),
      treatment: flows.primary,
      treatmentFeed: flows.feedMass,
      uncollectedMismanaged: flows.uncollected,
      unmanaged: { dump: flows.uncollectedDump, burn: flows.uncollectedBurn },
      residues: { bottomAsh: flows.bottomAsh, flyAsh: flows.flyAsh, bottomAshReused: flows.reusedBottomAsh,
        bottomAshLandfilled: flows.landfilledBottomAsh, sortRejects: flows.rejectedMass,
        rejectsToIncineration: flows.rejectedToIncineration, rejectsToLandfill: flows.rejectedToLandfill },
      energy: { ...power, wte: { gross: power.wte.gross, selfUse: power.wte.selfUse, exported: power.wte.exported } },
      carbon: carbon(flows, power, tech, overrides.gwpVersion ?? 'ar6'),
      infrastructure: infrastructure(flows, power, tech, profile.householdElectricity?.value),
      massBalance: flows.massBalance,
    },
    lhv: power.wte.lhv, perCapita, baseRate, warnings,
  };
}

function one(scenario: Scenario, dataset: Dataset, profile: RegionProfile, choice: UncertaintyCase) {
  const inputs = forecastSegments(profile, dataset, scenario.overrides, scenario.horizonYear, choice);
  const results = inputs.map(input => simulateRegion(input.profile, input.overrides, choice));
  const aggregate = results.length === 1 ? results[0].totals : combine(results.map(result => result.totals), sum);
  const age = record(ages, key => {
    const denominator = aggregate.population.byAge[key];
    return denominator ? sum(results.map(result => result.perCapita[key] * result.totals.population.byAge[key])) / denominator : 0;
  });
  const perCapita = results.length === 1 ? results[0].perCapita : {
    ...age, average: aggregate.generation.day * units.kilogramsPerTonne / aggregate.population.total,
  };
  const incinerated = aggregate.treatmentFeed.incineration;
  const warnings: Warning[] = results.flatMap((result, index) =>
    result.warnings.map(warning => ({ ...warning, region: profile.segments ? inputs[index].profile.id : undefined })),
  );
  if (profile.segments && (scenario.overrides.treatmentMix || scenario.overrides.ageShares)) {
    warnings.push({ severity: 'warning', code: 'combined' });
  }
  return {
    ...aggregate, perCapita, warnings,
    energy: { ...aggregate.energy, wte: { ...aggregate.energy.wte,
      perTonne: incinerated ? aggregate.energy.wte.exported / incinerated : 0,
      lhv: incinerated ? sum(results.map(result => result.lhv * result.totals.treatmentFeed.incineration)) / incinerated : 0,
    } },
  };
}

export function simulate(scenario: Scenario, dataset: Dataset) {
  const profile = profileForScenario(dataset, scenario.regionId, scenario.customCity);
  const result = one(scenario, dataset, profile, scenario.uncertaintyCase);
  const low = scenario.uncertaintyCase === 'low' ? result : one(scenario, dataset, profile, 'low');
  const high = scenario.uncertaintyCase === 'high' ? result : one(scenario, dataset, profile, 'high');
  return { ...result, range: { low, high } };
}
export type SimResult = ReturnType<typeof simulate>;

export function effectiveInputs(scenario: Scenario, dataset: Dataset) {
  const profile = profileForScenario(dataset, scenario.regionId, scenario.customCity);
  const overrides = scenario.overrides;
  return {
    profile,
    population: overrides.population ?? profile.population.value,
    ageShares: overrides.ageShares ?? (overrides.ageDefinition === 'china60' ? profile.ageShares60?.value : undefined) ?? profile.ageShares.value,
    ageFactors: overrides.ageFactors ?? record(ages, key => ageDefaults[key].value),
    baseRate: (overrides.wastePerCapita ?? profile.wastePerCapita.value) * (overrides.wastePerCapitaScale ?? 1),
    composition: overrides.composition ?? profile.composition.value,
    treatmentMix: overrides.treatmentMix ?? profile.treatmentMix.value,
    coverage: overrides.collectionCoverage ?? profile.collectionCoverage.value,
  };
}

