import { units } from './constants';
import { assumption, ipccChapter, point } from './sources';

const ipcc = (chapter: string, table: string) => ({
  source: `IPCC 2006 Vol. 5 · ${table}`, year: 2006, url: ipccChapter(chapter), confidence: 'official' as const,
});
const landfill = ipcc('3_Ch3_SWDS', 'Ch. 3 Tables 3.1 and 3.2');
const bio = ipcc('4_Ch4_Bio_Treat', 'Ch. 4 Table 4.1');
const burning = ipcc('5_Ch5_IOB', 'Ch. 5 Tables 5.2–5.3 and Eq. 5.2');
const setting = (value: number, range: [number, number], note: string) => assumption(value, 'fraction', range, note);

export const techDefaults = {
  dieselLiters: assumption(4, 'L/t collected', [2, 6], 'Collection distance, route density and vehicle fleet vary.'),
  dieselLhv: point(128488 * units.mjPerMillionBtu / 1_000_000 / 3.785411784, 'MJ/L', { source: 'US DOE AFDC · low sulfur diesel LHV; US gallon conversion', year: 2025, url: 'https://afdc.energy.gov/fuels/equivalency-methodology', confidence: 'derived' }, [35, 37]),
  dieselCo2: point(2.628, 'kg CO₂/L', { source: 'UK DESNZ · DUKES 2024 Annex A, Diesel', year: 2024, url: 'https://assets.publishing.service.gov.uk/media/6846b54c5e9253957280613d/DUKES_2024_Annexes_A-J.pdf#page=12', confidence: 'official' }, [2.6, 2.7]),
  wteEfficiency: setting(0.25, [0.22, 0.28], 'Gross electrical efficiency scenario.'),
  wteSelfUse: setting(0.175, [0.15, 0.20], 'Parasitic demand deducted from gross generation.'),
  incinerationImportedKWh: assumption(0, 'kWh/t feed', [0, 10], 'External auxiliary electricity only, excludes internal self-use.'),
  sortingKWh: assumption(55, 'kWh/t sorted', [30, 80], 'PRD range retained as an explicit assumption.'),
  residueToIncineration: setting(0.5, [0, 1], 'Unknown split between incineration and sanitary landfill.'),
  bottomAsh: setting(0.225, [0.20, 0.25], 'Bottom ash wet-mass fraction of feed.'),
  flyAsh: setting(0.04, [0.03, 0.05], 'Fly ash wet-mass fraction of feed.'),
  bottomAshReuse: setting(0, [0, 1], 'Conservative landfill base for ash; end uses depend on market and regulatory acceptance.'),
  docf: point(0.5, 'fraction', landfill, [0.5, 0.5]),
  landfillMethaneShare: point(0.5, 'fraction', landfill, [0.5, 0.5]),
  sanitaryMcf: point(1, 'fraction', landfill, [1, 1]),
  controlledMcf: point(0.4, 'fraction', { ...landfill, confidence: 'derived', note: 'Shallow proxy; 0.8 is the IPCC deep unmanaged site case.' }, [0.4, 0.8]),
  dumpMcf: point(0.4, 'fraction', { ...landfill, confidence: 'derived', note: 'Shallow proxy; 0.6 is the uncategorised site default.' }, [0.4, 0.6]),
  gasCapture: setting(0.6, [0.3, 0.8], 'Applies to the sanitary path modelled with gas recovery.'),
  sanitaryOxidation: point(0.1, 'fraction', landfill, [0, 0.1]),
  landfillKWh: assumption(25, 'kWh/t disposed', [10, 60], 'Operating energy and equipment heat equivalent.'),
  methaneDensity: assumption(0.7168, 'kg/m³ CH₄', [0.7168, 0.7168], 'Reference standard cubic metre near 0 °C and 1 atm.'),
  methaneLhv: assumption(9.97, 'kWh/m³ CH₄', [9.97, 9.97], 'PRD reference for methane lower heating value at stated density.'),
  lfgEfficiency: setting(0.35, [0.30, 0.40], 'Landfill gas power conversion sensitivity.'),
  compostKWh: assumption(30, 'kWh/t feed', [20, 50], 'Modelled electricity only.'),
  compostMethane: point(4, 'kg CH₄/t wet', bio, [0.03, 8]),
  compostN2o: point(0.3, 'kg N₂O/t wet', bio, [0.06, 0.6]),
  digestionShare: setting(0, [0, 1], 'Default biological route is composting; user can change anaerobic share.'),
  digestionYield: assumption(100, 'm³ biogas/t wet', [80, 150], 'Illustrative wet food waste biogas yield.'),
  digestionMethane: setting(0.6, [0.5, 0.7], 'Methane volume fraction in digester gas.'),
  digestionEfficiency: setting(0.35, [0.30, 0.40], 'Electrical efficiency of biogas utilisation.'),
  digestionKWh: assumption(80, 'kWh/t wet', [50, 110], 'Process electricity includes auxiliary loads.'),
  digestionMethaneEscape: point(0.8, 'kg CH₄/t wet', bio, [0, 8]),
  openBurnMethane: point(6.5, 'kg CH₄/t wet', burning, [6.5, 6.5]),
  openBurnN2o: point(0.15, 'kg N₂O/t dry', burning, [0.15, 0.15]),
  openBurnOxidation: point(0.58, 'fraction', burning, [0.58, 0.58]),
  uncollectedBurn: setting(0, [0, 0.25], 'No comparable region-specific split; base is dumping and high includes open burning.'),
  truckCapacity: assumption(9, 't/trip', [6, 12], 'Illustrative refuse truck payload.'),
  truckTrips: assumption(2, 'trips/day', [1, 3], 'Illustrative local route cycle.'),
  landfillDensity: assumption(0.9, 't/m³', [0.7, 1.1], 'Illustrative compacted wet bulk density.'),
  landfillHeight: assumption(30, 'm', [20, 40], 'Illustrative average filling depth.'),
  wteCapacity: assumption(1000, 't/day per plant', [700, 1300], 'Illustrative design throughput.'),
  wteDays: assumption(330, 'days/year', [300, 350], 'Illustrative annual operating schedule.'),
};
export type TechKey = keyof typeof techDefaults;
export const techKeys = Object.keys(techDefaults) as TechKey[];
export const wteChecks = { chinaLhv: [5, 9], highIncomeLhv: [8, 11], chinaNetKWh: [250, 450] } as const;

