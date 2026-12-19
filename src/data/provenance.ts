import type { Dataset } from './catalog';
import type { DataPoint, RegionProfile } from './schema';
import type { Scenario } from './scenario';

export function profilePoints(profile: RegionProfile, data: Dataset) {
  const profiles = [profile, ...(profile.segments ?? []).map(id => data[id]).filter(Boolean)];
  return profiles.flatMap(item => Object.entries(item).flatMap(([name, value]) =>
    value && typeof value === 'object' && 'confidence' in value
      ? [{ name, profile: item.id, point: value as DataPoint<unknown> }]
      : [],
  ));
}

export function posterSources(profile: RegionProfile, data: Dataset, scenario: Scenario) {
  const entries = profilePoints(profile, data).filter(({ name, profile: id }) => {
    if (profile.segments && id === profile.id) return false;
    if (name === 'ageShares' || name === 'ageShares60') {
      const uses60 = scenario.overrides.ageDefinition === 'china60' && (data[id]?.ageShares60 || profile.ageShares60);
      return !scenario.overrides.ageShares && name === (uses60 ? 'ageShares60' : 'ageShares');
    }
    if (name === 'collectionAnchor' || name === 'wasteAnchor') return false;
    if (name === 'population') return !scenario.overrides.population || Boolean(profile.segments);
    if (name === 'wastePerCapita') return scenario.overrides.wastePerCapita === undefined || Boolean(profile.segments);
    return true;
  });
  const citations = [...new Set(entries.filter(({ name }) => ['population', 'wasteAnchor', 'collectionAnchor', 'wastePerCapita'].includes(name))
    .map(({ point }) => point.source.split(/[·/]/)[0].trim()))];
  return {
    title: citations.join(' / '),
    years: [...new Set(entries.map(({ point }) => point.year))].sort((a, b) => a - b).join(' / '),
    estimates: [...new Set(entries.filter(({ point }) => point.confidence === 'assumption').map(({ name }) => name))],
  };
}

