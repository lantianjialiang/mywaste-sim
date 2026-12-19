import { controls } from '../data/constants';
import { growth } from '../data/forecast';
import type { Dataset } from '../data/catalog';
import type { Overrides, UncertaintyCase } from '../data/scenario';
import type { RegionProfile } from '../data/schema';
import { estimate } from './math';
import { segmentInputs } from './aggregate';

export function projectInputs(
  segment: RegionProfile, parent: RegionProfile, data: Dataset, overrides: Overrides, year: number | undefined, choice: UncertaintyCase,
): Overrides {
  if (!year) return overrides;
  const national = segment.countryId === 'CHN' ? data.china : data[segment.countryId ?? ''];
  const reference = segment.projections ? segment : parent.projections ? parent : national;
  const current = reference?.projections?.[year]?.value;
  const start = reference?.projections?.[segment.population.year]?.value
    ?? reference?.projections?.[controls.forecastStart]?.value;
  const multiplier = current && start ? current / start : 1;
  const group = segment.incomeId as keyof typeof growth | undefined;
  const config = group ? growth[group] : growth.UMC;
  const years = Math.max(0, year - segment.population.year);
  const annual = estimate(config.income, choice);
  const elasticity = estimate(config.elasticity, choice);
  return {
    ...overrides,
    population: (overrides.population ?? segment.population.value) * multiplier,
    wastePerCapitaScale: (overrides.wastePerCapitaScale ?? 1) * (1 + annual) ** (years * elasticity),
  };
}

export function forecastSegments(
  profile: RegionProfile, data: Dataset, overrides: Overrides, year: number | undefined, choice: UncertaintyCase,
) {
  const inputs = segmentInputs(profile, data, overrides).map(input => ({
    profile: input.profile, overrides: projectInputs(input.profile, profile, data, input.overrides, year, choice),
  }));
  if (!year || profile.level !== 'world' || !profile.segments) return inputs;
  const benchmark = data.world?.projections?.[year]?.value;
  if (!benchmark) return inputs;
  const total = inputs.reduce((sum, input) => sum + input.overrides.population!, 0);
  const scale = benchmark * (overrides.population ?? profile.population.value) / profile.population.value / total;
  return inputs.map(input => ({ ...input, overrides: { ...input.overrides, population: input.overrides.population! * scale } }));
}

