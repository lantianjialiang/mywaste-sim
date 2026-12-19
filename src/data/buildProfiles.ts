import { controls, units } from './constants';
import { asAgeShares, asComposition, asMix, cityInputs, incomeInputs, observations as obs, yearbook } from './observations';
import { categories, pathways, type Composition, type DataPoint, type RegionProfile, type TreatmentMix } from './schema';
import { assumption, point, unPopulation, wasteBankCatalog, wasteBankReport } from './sources';

type Row = Record<string, string>;
export const feeds = {
  countries: 'https://cdn.jsdelivr.net/gh/envirodatascience/final-project-trashpandas@main/WAW_country_level_data.csv',
  cities: 'https://cdn.jsdelivr.net/gh/envirodatascience/final-project-trashpandas@main/WAW_city_level_data.csv',
  demographic: 'https://ourworldindata.org/grapher/population-by-age-group-with-projections.csv',
};

function total(values: Record<string, number>) {
  return Object.values(values).reduce((sum, value) => sum + value, 0);
}
function normalized<T extends Record<string, number>>(values: T): T {
  const denominator = total(values);
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value / denominator])) as T;
}
function finite(row: Row | undefined, name: string) {
  const field = row?.[name];
  const numeric = field?.trim() ? Number(field) : NaN;
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}
function positive(row: Row | undefined, name: string) {
  const numeric = finite(row, name);
  return numeric && numeric > 0 ? numeric : undefined;
}
const basis = (year: number) => ({ source: 'UN DESA · WPP 2024, adapted by Our World in Data', url: unPopulation, year, confidence: 'derived' as const });
const waSource = (fig: string) => ({ source: 'World Bank What a Waste 2.0 · ' + fig, url: wasteBankReport, year: 2016, confidence: 'derived' as const });
const snapshot = {
  source: 'World Bank What a Waste country/city archived tables (mirror)',
  url: wasteBankCatalog, year: 2018, confidence: 'assumption' as const,
  note: 'Table value compared with published snapshot. Row observation year absent in export; year is the report reference edition, not an observation date.',
};
const citySource = (name: string, year: number, url: string) => ({ source: name, year, url, confidence: 'official' as const });
const fallback = <T>(value: DataPoint<T>, from: RegionProfile) => ({
  ...value, source: 'Proxy · ' + from.name.en + ' / ' + value.source,
  confidence: value.verifiedAt ? 'derived' as const : 'assumption' as const,
  note: [value.note, 'Underlying profile used for an unavailable local series.'].filter(Boolean).join(' '),
});
const range = (base: number): [number, number] => [0.85 * base, 1.15 * base];
const cap = (x: number) => Math.min(x, 1);
const daily = (tonnes: number, population: number) => tonnes * units.kilogramsPerTonne / (units.daysPerYear * population);
const unBase = 2023;

function profilesFromDemographic(rows: Row[]) {
  const lookup = new Map(rows.map(row => [row.Code + ':' + row.Year, row]));
  function demography(iso: string, year: number) {
    const row = lookup.get(iso + ':' + year);
    const value = Number(row?.Total || row?.['Total (Projected)']);
    const child = Number(row?.['Under-15s'] || row?.['Under-15s (Projected)']);
    const elder = Number(row?.['Ages 65+'] || row?.['Ages 65+ (Projected)']);
    if (![value, child, elder].every(Number.isFinite) || !value) return;
    return {
      population: point(value, 'people', basis(year)),
      ageShares: point(asAgeShares(child / value, elder / value), 'fraction', basis(year)),
    };
  }
  function series(iso: string) {
    const years = Array.from({ length: controls.forecastEnd - unBase + 1 }, (_, n) => n + unBase);
    return Object.fromEntries(years.flatMap(year => {
      const data = demography(iso, year);
      return data ? [[year, data.population]] : [];
    }));
  }
  return { demography, series };
}

function readComposition(row: Row | undefined) {
  const fields: Partial<Record<keyof Composition, string>> = {
    food: 'food_organic_waste', garden: 'yard_garden_green_waste', paper: 'paper_cardboard',
    plastic: 'plastic', glass: 'glass', metal: 'metal', wood: 'wood', rubberLeather: 'rubber_leather', other: 'other',
  };
  const values = asComposition({});
  for (const key of categories) {
    const field = fields[key];
    if (field) values[key] = finite(row, 'composition_' + field + '_percent') ?? 0;
  }
  const observed = total(values);
  if (observed >= 85 && observed <= 110) {
    values.other += Math.max(0, units.percent - observed);
    return point(normalized(values), 'fraction wet MSW', snapshot);
  }
}

function phaseMix(reported: TreatmentMix, coverage: number, composition: Composition, generationBasis: boolean) {
  const mix = normalized(reported);
  if (generationBasis && coverage > 0) {
    const unmanaged = 1 - coverage;
    mix.openDump = Math.max(0, mix.openDump - unmanaged);
  }
  const phase = normalized(mix);
  const recycledMax = composition.paper + composition.plastic + composition.glass + composition.metal + composition.textile;
  const biologicalMax = composition.food + composition.garden;
  const constrainedRecycling = Math.min(phase.recycling, recycledMax);
  const constrainedBiological = Math.min(phase.biological, biologicalMax);
  const delta = phase.recycling - constrainedRecycling + phase.biological - constrainedBiological;
  const primary = phase.incineration >= phase.controlledDump && phase.incineration > 0 ? 'incineration' : 'controlledDump';
  return { ...phase, recycling: constrainedRecycling, biological: constrainedBiological, [primary]: phase[primary] + delta };
}

function readMix(row: Row | undefined) {
  const number = (path: string) => finite(row, 'waste_treatment_' + path + '_percent') ?? 0;
  const result = asMix({
    recycling: number('recycling'),
    biological: number('anaerobic_digestion') + number('compost'),
    incineration: number('incineration') + number('advanced_thermal_treatment'),
    sanitaryLandfill: number('sanitary_landfill_landfill_gas_system'),
    controlledDump: number('controlled_landfill') + number('landfill_unspecified'),
    openDump: number('open_dump') + number('waterways_marine'),
  });
  return total(result) >= 50 ? result : undefined;
}

export function buildProfiles(countriesInput: Row[], citiesInput: Row[], populationInput: Row[]) {
  const { demography, series } = profilesFromDemographic(populationInput);
  const demographic = (iso: string, year: number) => {
    const info = demography(iso, year);
    if (!info) throw new Error('Missing population series: ' + iso + ' for ' + year);
    return info;
  };
  const world = demographic('OWID_WRL', unBase);
  const worldHistory = demographic('OWID_WRL', 2016);
  const income = incomeInputs.flatMap(input => {
    const create = (year: number, totalTonnes: number, worldPopulation: number, id: string) => {
      const info = demographic(input.un, year);
      const incomeTotal = incomeInputs.reduce((sum, item) => sum + demographic(item.un, year).population.value, 0);
      const sourceTotal = incomeInputs.reduce((sum, item) => sum + item.t2016Million, 0);
      const population = info.population.value * worldPopulation / incomeTotal;
      const tonnes = totalTonnes * input.t2016Million / sourceTotal;
      const composition = normalized(input.composition);
      return {
        id, name: { zh: input.name[0], en: input.name[1] }, level: 'segment' as const, incomeId: input.id,
        ...info,
        population: point(population, 'people', { ...basis(year), note: 'Income groups scaled proportionately to WPP World (territory/residual reconciliation).' }),
        wastePerCapita: point(daily(tonnes, population), 'kg/person/day', {
          ...waSource('Fig. 2.2'),
          year,
          note: 'Waste allocated by historical income-group share. Aggregate calibrated to the published world total for the selected edition.',
        }, range(daily(tonnes, population))),
        composition: point(composition, 'fraction', { ...waSource('Fig. 2.9'), note: 'Food includes green waste. Rounded published shares normalised.' }),
        collectionCoverage: point(input.share, 'fraction of waste', waSource('Fig. 2.10')),
        treatmentMix: point(phaseMix(input.reportedMix, input.share, composition, true), 'fraction of collected waste', {
          ...waSource('Fig. 2.13'),
          note: 'Uncollected waste deducted from open dumps before normalising; unknown landfill classified conservatively.',
        }),
        projections: series(input.un),
      };
    };
    return [create(unBase, obs.world2023.value, world.population.value, input.id),
      create(2016, obs.world2016.value, worldHistory.population.value, input.id + '-2016')];
  });

  function combined(parts: RegionProfile[], id: string, name: RegionProfile['name'], level: 'china' | 'world', info: Pick<RegionProfile, 'population' | 'ageShares'>, anchor?: DataPoint): RegionProfile {
    const generated = parts.map(part => part.population.value * part.wastePerCapita.value);
    const generatedTotal = generated.reduce((a, b) => a + b, 0);
    const collected = parts.map((part, i) => generated[i] * part.collectionCoverage.value);
    const collectedTotal = collected.reduce((a, b) => a + b, 0);
    const audit = { ...basis(info.population.year), source: 'WasteSim · Weighted from constituent segments', note: 'Review linked segment-specific sources and data years.' };
    const composition = Object.fromEntries(categories.map(key => [key, parts.reduce((sum, part, i) => sum + part.composition.value[key] * generated[i], 0) / generatedTotal])) as Composition;
    const treatment = Object.fromEntries(pathways.map(key => [key, parts.reduce((sum, part, i) => sum + part.treatmentMix.value[key] * collected[i], 0) / collectedTotal])) as TreatmentMix;
    return { id, name, level, ...info, segments: parts.map(part => part.id), wasteAnchor: anchor,
      wastePerCapita: point(generatedTotal / info.population.value, 'kg/person/day', audit),
      composition: point(composition, 'fraction of generation', audit),
      collectionCoverage: point(collectedTotal / generatedTotal, 'fraction of generation', audit),
      treatmentMix: point(treatment, 'fraction of collected waste', audit),
    };
  }

  const chinaComposition = readComposition(countriesInput.find(row => row.iso3c === 'CHN'))
    ?? point(normalized(incomeInputs[2].composition), 'fraction', waSource('Fig. 2.9'));
  const chinaUrbanCoverage = assumption(0.98, 'fraction', [0.93, 1], 'City collection was measured; denominator is adjusted using an explicit coverage assumption.');
  const chinaUrbanBase = daily(obs.chinaCollection.value / chinaUrbanCoverage.value, obs.chinaUrban.value);
  const urban: RegionProfile = {
    id: 'china-urban', name: { zh: '中国城镇', en: 'Urban China' }, level: 'segment', countryId: 'CHN',
    population: obs.chinaUrban, ageShares: obs.chinaAge, ageShares60: obs.chinaAge60, composition: chinaComposition,
    wastePerCapita: point(chinaUrbanBase, 'kg/person/day', { ...yearbook, confidence: 'assumption', note: 'Collection mass anchor ÷ urban population and assumed mass coverage.' }, range(chinaUrbanBase)),
    collectionCoverage: chinaUrbanCoverage, collectionAnchor: obs.chinaCollection, householdElectricity: obs.chinaHousehold,
    treatmentMix: point(normalized(asMix({ incineration: obs.chinaBurned.value, sanitaryLandfill: obs.chinaLandfilled.value, biological: obs.chinaOtherTreatment.value })), 'fraction of collected waste', {
      ...yearbook, confidence: 'assumption', note: 'Other treatment mapped to biological proxy. Actual composition of other methods is unavailable.',
    }),
  };
  const rural: RegionProfile = {
    ...urban,
    id: 'china-rural', name: { zh: '中国农村', en: 'Rural China' }, population: obs.chinaRural,
    wastePerCapita: obs.ruralRate, collectionAnchor: undefined,
    collectionCoverage: assumption(0.8, 'fraction of generated waste', [0.45, 0.95], 'National village service coverage is not an independently measured waste mass rate.'),
    treatmentMix: point(asMix({ controlledDump: 0.35, incineration: 0.5, biological: 0.10, recycling: 0.05 }), 'fraction of collected waste', { source: 'WasteSim · Rural China collection scenario', year: 2025, confidence: 'assumption', note: 'No comparable national rural-only mass split; policy and infrastructure vary.' }),
  };
  const china = {
    ...combined([urban, rural], 'china', { zh: '全中国', en: 'China' }, 'china', { population: obs.chinaPopulation, ageShares: obs.chinaAge }),
    ageShares60: obs.chinaAge60, householdElectricity: obs.chinaHousehold, projections: series('CHN'),
  };
  const worlds = [
    { ...combined(income.filter(item => !item.id.endsWith('-2016')), 'world', { zh: '全世界', en: 'World' }, 'world', world, obs.world2023), projections: series('OWID_WRL') },
    combined(income.filter(item => item.id.endsWith('-2016')), 'world-2016', { zh: '世界 · 2016', en: 'World · 2016' }, 'world', worldHistory, obs.world2016),
  ];
  const zhNames = new Intl.DisplayNames('zh-CN', { type: 'region' });
  const countryData = countriesInput.flatMap((row): RegionProfile[] => {
    const iso = row.iso3c;
    const info = demography(iso, unBase);
    if (!info) return [];
    const proxy = income.find(item => item.id === row.income_id);
    if (!proxy) return [];
    const rawPopulation = positive(row, 'population_population_number_of_people');
    const tonnes = positive(row, 'total_msw_total_msw_generated_tons_year');
    const base = rawPopulation && tonnes ? daily(tonnes, rawPopulation) : undefined;
    const composition = readComposition(row) ?? fallback(proxy.composition, proxy);
    const reportedCoverage = positive(row, 'waste_collection_coverage_total_percent_of_waste');
    const coverage = reportedCoverage
      ? point(cap(reportedCoverage / units.percent), 'fraction of waste', snapshot)
      : fallback(proxy.collectionCoverage, proxy);
    const mix = readMix(row);
    const fallbackMix = fallback(proxy.treatmentMix, proxy);
    const translatedName = row.iso2 ? zhNames.of(row.iso2) : undefined;
    return [{
      id: iso, level: 'country', name: { zh: translatedName ?? (row.country_name || iso), en: row.country_name || iso }, incomeId: proxy.id,
      ...info, composition,
      wastePerCapita: base ? point(base, 'kg/person/day', snapshot, range(base)) : fallback(proxy.wastePerCapita, proxy),
      collectionCoverage: coverage,
      treatmentMix: mix ? point(phaseMix(mix, coverage.value, composition.value, true), 'fraction of collected waste', snapshot)
        : { ...fallbackMix, value: phaseMix(fallbackMix.value, coverage.value, composition.value, false) },
      projections: series(iso),
      ...(iso === 'CHN' ? { ageShares60: obs.chinaAge60, householdElectricity: obs.chinaHousehold } : {}),
    }];
  });
  const cities = cityInputs.map((input): RegionProfile => {
    const parent = countryData.find(item => item.id === input.iso);
    if (!parent) throw new Error('Missing parent profile for ' + input.id);
    const proxy = input.iso === 'CHN' ? urban : parent;
    const row = citiesInput.find(item => item.iso3c === input.iso && item.city_name === input.match);
    const localPopulation = positive(row, 'population_population_number_of_people');
    const population = input.population
      ? point(input.population[0], 'people', citySource(input.en + ' · population bulletin', input.population[1], input.population[2]))
      : localPopulation ? point(localPopulation, 'people', snapshot) : fallback(parent.population, parent);

    const localTonnes = positive(row, 'total_msw_total_msw_generated_tons_year');
    const observed = input.waste ? point(input.waste[0], 't/year ' + input.waste[3], citySource(input.en + ' · city waste bulletin', input.waste[1], input.waste[2])) : undefined;
    const hasCollectedAnchor = input.waste?.[3] === 'collected';
    const localCoverage = positive(row, 'waste_collection_coverage_total_percent_of_waste_percent_of_waste');
    const collectionCoverage = hasCollectedAnchor
      ? assumption(0.98, 'fraction', [0.93, 1], 'Collection mass anchor requires an assumed city coverage.')
      : localCoverage ? point(cap(localCoverage / units.percent), 'fraction of waste', snapshot) : fallback(proxy.collectionCoverage, proxy);
    const base = input.rate?.[0] ?? (observed
      ? daily(observed.value / (hasCollectedAnchor ? collectionCoverage.value : 1), population.value)
      : localTonnes && localPopulation ? daily(localTonnes, localPopulation) : undefined);
    const wastePerCapita = base
      ? point(base, 'kg/person/day', input.rate
        ? { ...citySource(input.en + ' · city government waste rate', input.rate[1], input.rate[2]), confidence: 'derived' }
        : observed ? { ...observed, confidence: hasCollectedAnchor ? 'assumption' : 'derived', note: 'City waste anchor divided by city population and adjusted for coverage for collected-only data.' } : snapshot, range(base))
      : fallback(proxy.wastePerCapita, proxy);
    const composition = readComposition(row) ?? fallback(proxy.composition, proxy);
    const measuredMix = input.waste?.[4];
    const rawMix = measuredMix ? asMix(measuredMix) : input.proxyMix ? asMix(input.proxyMix) : readMix(row);
    const fallbackMix = fallback(proxy.treatmentMix, proxy);
    const treatmentMix = rawMix
      ? point(phaseMix(rawMix, collectionCoverage.value, composition.value, !input.proxyMix && !measuredMix), 'fraction of collected waste',
        measuredMix && observed ? { ...observed, confidence: 'derived', note: 'Normalised to model bounds and available fractions.' } : input.proxyMix
          ? { source: input.en + ' · facility capacity / published diversion proxy', url: observed?.url ?? input.rate?.[2], year: observed?.year ?? input.rate?.[1] ?? unBase, confidence: 'assumption', note: 'Capacity or diversion split used as scenario proxy.' }
          : snapshot)
      : { ...fallbackMix, value: phaseMix(fallbackMix.value, collectionCoverage.value, composition.value, false) };
    return { id: input.id, level: 'city', name: { zh: input.zh, en: input.en }, countryId: parent.id, incomeId: parent.incomeId,
      population, ageShares: fallback(parent.ageShares, parent), ageShares60: parent.ageShares60, projections: series(input.iso),
      wastePerCapita, composition, collectionCoverage, treatmentMix, householdElectricity: parent.householdElectricity,
      wasteAnchor: observed && !hasCollectedAnchor ? observed : undefined,
      collectionAnchor: observed && hasCollectedAnchor ? observed : undefined,
    };
  });
  return { regions: [...income, urban, rural], countries: countryData, cities, china: [china], world: worlds };
}

