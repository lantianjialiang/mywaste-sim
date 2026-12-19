import type { Dataset } from '../data/dataset';
import type { Overrides } from '../data/scenario';
import type { RegionProfile } from '../data/schema';

export function profileForScenario(dataset: Dataset, regionId: string, customCity?: { referenceId: string; name: string }): RegionProfile {
  const profile = dataset[customCity?.referenceId ?? regionId];
  if (!profile) throw new Error('Unknown region: ' + (customCity?.referenceId ?? regionId));
  if (!customCity) return profile;
  return { ...profile, id: regionId, name: { zh: customCity.name, en: customCity.name }, level: 'city', segments: undefined, collectionAnchor: undefined, wasteAnchor: undefined };
}

export function segmentInputs(profile: RegionProfile, dataset: Dataset, overrides: Overrides) {
  if (!profile.segments) return [{ profile, overrides }];
  const scale = overrides.population === undefined ? 1 : overrides.population / profile.population.value;
  const rateScale = (overrides.wastePerCapitaScale ?? 1) * (overrides.wastePerCapita === undefined ? 1 : overrides.wastePerCapita / profile.wastePerCapita.value);
  return profile.segments.map(id => {
    const segment = dataset[id];
    if (!segment) throw new Error('Unknown segment: ' + id);
    return { profile: segment, overrides: {
      ...overrides,
      population: segment.population.value * scale,
      wastePerCapita: undefined,
      wastePerCapitaScale: rateScale,
    } };
  });
}

