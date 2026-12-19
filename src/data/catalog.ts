import regions from './generated/regions.json' with { type: 'json' };
import cities from './generated/cities.json' with { type: 'json' };
import china from './generated/china.json' with { type: 'json' };
import world from './generated/world.json' with { type: 'json' };
import type { RegionProfile } from './schema';

export const starterCatalog = { regions, cities, china, world } as unknown as {
  regions: RegionProfile[]; cities: RegionProfile[]; china: RegionProfile[]; world: RegionProfile[];
};

export type Dataset = Readonly<Record<string, RegionProfile>>;
export const starterData: Dataset = Object.fromEntries(Object.values(starterCatalog).flat().map(profile => [profile.id, profile]));

export async function loadCountries(): Promise<RegionProfile[]> {
  const { default: data } = await import('./generated/countries.json', { with: { type: 'json' } });
  return data as unknown as RegionProfile[];
}

