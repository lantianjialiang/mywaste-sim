import { ar5, ar6, assumption, point } from './sources';

export const units = {
  kilogramsPerTonne: 1000, mjPerKWh: 3.6, daysPerWeek: 7, daysPerYear: 365, monthsPerYear: 12,
  squareMetersPerHectare: 10_000, gramsPerTonne: 1_000_000, million: 1_000_000, tenThousand: 10_000, hundredMillion: 100_000_000,
  percent: 100, co2ToCarbon: 44 / 12, methaneToCarbon: 16 / 12,
  mjPerMillionBtu: 1055.05585262, kilogramsPerShortTon: 907.18474,
};
const ipccAR6 = { source: 'IPCC AR6 WGI · Table 7.15', year: 2021, url: ar6, confidence: 'official' } as const;
const ipccAR5 = { source: 'IPCC AR5 WGI · Table 8.A.1 / 8.7, GWP100', year: 2013, url: ar5, confidence: 'official' } as const;
export const gwp = {
  ar6: { biogenicMethane: point(27, 'kg CO₂e/kg CH₄', ipccAR6), fossilMethane: point(29.8, 'kg CO₂e/kg CH₄', ipccAR6), nitrousOxide: point(273, 'kg CO₂e/kg N₂O', ipccAR6) },
  ar5: { biogenicMethane: point(28, 'kg CO₂e/kg CH₄', ipccAR5), fossilMethane: point(30, 'kg CO₂e/kg CH₄', ipccAR5), nitrousOxide: point(265, 'kg CO₂e/kg N₂O', ipccAR5) },
};
export const ageDefaults = {
  adult: assumption(1, 'relative', [1, 1], '成人归一化为参考组。'),
  child: assumption(0.7, 'relative', [0.5, 0.9], '暂无权威分龄统计。区间为敏感性设置。'),
  elder: assumption(0.85, 'relative', [0.7, 1], '暂无权威分龄统计。区间为敏感性设置。'),
};
export const controls = {
  populationMax: 20_000_000_000, wastePerCapita: { min: 0.10, max: 4.50, step: 0.01 },
  shareStep: 0.01, maxAgeFactor: 3, minAgeFactor: 0.01, ageFactorStep: 0.01,
  presets: { city: 'shanghai', country: 'CHN', china: 'china', world: 'world' },
  compareMax: 3, forecastStart: 2025, forecastEnd: 2050,
};

