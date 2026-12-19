import { units } from './constants';
import { type AgeShares, type Composition, type TreatmentMix } from './schema';
import { china2024, chinaCensus, chinaLatest, point, wasteBankReport, wasteOutlook } from './sources';

export const asAgeShares = (child: number, elder: number): AgeShares => ({ child, adult: 1 - child - elder, elder });
export const asComposition = (values: Partial<Composition>): Composition => ({
  food: 0, garden: 0, paper: 0, plastic: 0, glass: 0, metal: 0, textile: 0, wood: 0, rubberLeather: 0, nappies: 0, other: 0, ...values,
});
export const asMix = (values: Partial<TreatmentMix>): TreatmentMix => ({
  recycling: 0, biological: 0, incineration: 0, sanitaryLandfill: 0, controlledDump: 0, openDump: 0, openBurning: 0, ...values,
});

const report = (figure: string, year = 2016) => ({ source: 'World Bank What a Waste 2.0 · ' + figure, url: wasteBankReport, year, confidence: 'official' as const });
const unep = (year: number) => ({ source: 'UNEP/ISWA Global Waste Management Outlook 2024', url: wasteOutlook, year, confidence: 'official' as const });
const nbs2024 = { source: '国家统计局 2024 年统计公报 表 1', url: china2024, year: 2024, confidence: 'official' } as const;
const nbs = { source: '国家统计局 2025 年统计公报 表 1', url: chinaLatest, year: 2025, confidence: 'official' } as const;
const census = { source: '国家统计局 七普公报（第五号）', url: chinaCensus, year: 2020, confidence: 'official' } as const;
const sampling = { source: '国家统计局 2025 年全国 1% 人口抽样调查主要数据公报', url: 'https://www.stats.gov.cn/sj/zxfbhjd/202605/t20260522_1963788.html', year: 2025, confidence: 'official' } as const;
export const yearbook = {
  source: '住建部 2025 年城市建设统计年鉴 表 10-1 · 行业统计转录',
  url: 'https://scl.hbzhan.com/news/202394.html',
  year: 2025,
  confidence: 'derived',
  note: '来源为年鉴表格转录，住建部目录见 DATA_AUDIT.md。面积、人口及垃圾统计覆盖范围有差异。',
} as const;

export const observations = {
  world2016: point(2.01e9, 't/year generated', report('Ch. 2')),
  worldRate2016: point(0.74, 'kg/person/day', report('Ch. 2'), [0.11, 4.54]),
  world2050WB: point(3.40e9, 't/year generated', report('Ch. 2 business as usual', 2050)),
  world2023: point(2.1e9, 't/year generated', { ...unep(2023), note: 'UNEP landing page uses 2023; report model figure uses 2020 baseline.' }),
  world2050UN: point(3.8e9, 't/year generated', unep(2050)),
  noCollection: point(2.7e9, 'people', { ...unep(2024), note: 'Report publication year; underlying evidence mixes years.' }),
  worldComposition: point(asComposition({ food: 0.44, paper: 0.17, plastic: 0.12, glass: 0.05, metal: 0.04, wood: 0.02, rubberLeather: 0.02, other: 0.14 }), 'fraction of wet MSW', { ...report('Fig. 2.8'), confidence: 'derived', note: 'Food includes green waste. Components without separate figures remain in other.' }),
  worldTreatment: point({ incineration: 0.11, biological: 0.055, controlledLandfill: 0.04, unspecifiedLandfill: 0.25, sanitaryLandfill: 0.077, openDump: 0.33, recycling: 0.135 }, 'fraction of reported MSW treatment', report('Fig. 2.12; residual <1% other')),
  chinaCensus60: point(asAgeShares(0.1795, 0.1870), 'fraction', census),
  chinaCensus65: point(asAgeShares(0.1795, 0.1350), 'fraction', { ...census, confidence: 'derived' }),
  chinaPopulation2024: point(140828 * units.tenThousand, 'people', nbs2024),
  chinaOfficial2024: point({ elder60: 0.220, elder65: 0.156, urban: 0.670 }, 'fraction', nbs2024),
  chinaPopulation: point(140489 * units.tenThousand, 'people', nbs),
  chinaUrban: point(95380 * units.tenThousand, 'people', nbs),
  chinaRural: point(45109 * units.tenThousand, 'people', nbs),
  chinaAge: point(asAgeShares(0.1525, 0.1587), 'fraction', { ...sampling, confidence: 'derived' }),
  chinaAge60: point({ child: 0.1525, adult: 0.6189, elder: 0.2286 }, 'fraction', sampling),
  chinaCollection: point(26254.22 * units.tenThousand, 't/year collected', yearbook),
  chinaHandled: point(26251.93 * units.tenThousand, 't/year treated', yearbook),
  chinaBurned: point(22653.50 * units.tenThousand, 't/year incinerated', yearbook),
  chinaLandfilled: point(884.77 * units.tenThousand, 't/year landfill', yearbook),
  chinaOtherTreatment: point(2713.66 * units.tenThousand, 't/year other treatment', yearbook),
  chinaHousehold: point(15880 * units.hundredMillion / (51465 * units.tenThousand), 'kWh/household/year', {
    source: '国家能源局 2025 年居民生活用电 ÷ 国家统计局 2025 年 1% 调查家庭户数', url: 'https://www.nea.gov.cn/20260121/715f79826488476a9162da7c8bd77c80/c.html', year: 2025, confidence: 'derived',
    note: '家庭户的代理年用电等价，使用抽样调查公报家庭户数。',
  }),
  ruralRate: point(0.8, 'kg/person/day', { source: 'World Bank · China rural domestic waste generation estimate', url: 'https://openknowledge.worldbank.org/bitstreams/0f2590e4-0fdb-5f6f-997a-0d736e6cfaaf/download#page=13', year: 2017, confidence: 'derived', note: 'Applied to 2025 rural population; field study estimates vary by inclusion of ash and organic reuse.' }, [0.6, 1.07]),
  wteSample: point(316.03, 'kWh net/t', { source: '2025 行业深度研究报告 · 9 家上市公司样本（2024 年中）', url: 'https://www.vzkoo.com/read/2025052895d25e5b7e6dd583c483e3c6.html', year: 2024, confidence: 'derived' }),
};

export const incomeInputs = [
  { id: 'LIC', un: 'OWID_LIC', name: ['低收入', 'Low income'], t2016Million: 93, share: 0.39, reportedMix: asMix({ openDump: 0.93, controlledDump: 0.03, recycling: 0.037, biological: 0.003 }), composition: asComposition({ food: 0.56, paper: 0.07, plastic: 0.064, glass: 0.01, metal: 0.02, other: 0.27 }) },
  { id: 'LMC', un: 'OWID_LMC', name: ['中低收入', 'Lower middle income'], t2016Million: 586, share: 0.51, reportedMix: asMix({ openDump: 0.66, controlledDump: 0.18, recycling: 0.10, biological: 0.06 }), composition: asComposition({ food: 0.53, paper: 0.12, plastic: 0.11, glass: 0.03, metal: 0.02, other: 0.17, wood: 0.01 }) },
  { id: 'UMC', un: 'OWID_UMC', name: ['中高收入', 'Upper middle income'], t2016Million: 655, share: 0.82, reportedMix: asMix({ openDump: 0.30, controlledDump: 0.54, recycling: 0.10, incineration: 0.04, biological: 0.02 }), composition: asComposition({ food: 0.54, paper: 0.15, plastic: 0.11, glass: 0.04, metal: 0.02, other: 0.12, wood: 0.01, rubberLeather: 0.01 }) },
  { id: 'HIC', un: 'OWID_HIC', name: ['高收入', 'High income'], t2016Million: 683, share: 0.96, reportedMix: asMix({ openDump: 0.02, controlledDump: 0.39, biological: 0.06, recycling: 0.29, incineration: 0.22 }), composition: asComposition({ food: 0.32, paper: 0.25, plastic: 0.13, glass: 0.05, metal: 0.06, other: 0.11, wood: 0.04, rubberLeather: 0.04 }) },
] as const;

type CityInput = {
  id: string; zh: string; en: string; iso: string; match?: string;
  population?: [number, number, string]; waste?: [number, number, string, 'generated' | 'collected', Partial<TreatmentMix>?];
  rate?: [number, number, string]; proxyMix?: Partial<TreatmentMix>;
};

export const cityInputs: readonly CityInput[] = [
  { id: 'beijing', zh: '北京', en: 'Beijing', iso: 'CHN', match: 'Beijing', population: [21_800_000, 2025, 'https://www.beijing.gov.cn/renwen/bjgk/202607/t20260710_4756991.html'], waste: [7897300, 2025, 'https://sthjj.beijing.gov.cn/bjhrb/index/xxgk69/sthjlyzwg/1718880/1718881/1718883/744024734/index.html', 'collected'], proxyMix: { incineration: 23750, biological: 8195 } },
  { id: 'shanghai', zh: '上海', en: 'Shanghai', iso: 'CHN', population: [24854100, 2025, 'https://tjj.sh.gov.cn/tjgb/20260330/e0772941e8e041eaaad2df850b44ef98.html'], waste: [12636000, 2025, 'https://sthj.sh.gov.cn/hbzhywpt1103/hbzhywpt1112/20260713/fec7ec6d9d5c445985b8eb5ccb9cbf21.html', 'generated', { recycling: 2940000, biological: 2532000, incineration: 19625 * units.daysPerYear }] },
  { id: 'guangzhou', zh: '广州', en: 'Guangzhou', iso: 'CHN', population: [19101000, 2025, 'https://www.zc.gov.cn/gzzctj/gkmlpt/content/10/10850/post_10850370.html'], waste: [8414900, 2025, 'https://sthjj.gz.gov.cn/gkmlpt/content/10/10825/post_10825667.html', 'generated'], proxyMix: { incineration: 83.5, biological: 16.5 } },
  { id: 'shenzhen', zh: '深圳', en: 'Shenzhen', iso: 'CHN', population: [17989600, 2024, 'https://www.sz.gov.cn/cn/xxgk/zfxxgj/zwdt/content/post_12806017.html'], waste: [9108000, 2024, 'https://www.sz.gov.cn/zfgb/2025/gb1376/content/post_12248803.html', 'collected', { biological: 2255000, incineration: 6853000 }] },
  { id: 'chengdu', zh: '成都', en: 'Chengdu', iso: 'CHN', population: [21403000, 2023, 'https://zh.wikipedia.org/wiki/%E6%88%90%E9%83%BD%E5%B8%82'], waste: [7601000, 2025, 'https://finance.sina.cn/2026-04-15/detail-inhupeis3814625.d.html?vt=4', 'collected'] },
  { id: 'chongqing', zh: '重庆', en: 'Chongqing', iso: 'CHN', population: [31904700, 2024, 'https://www.cq.gov.cn/zwgk/zfxxgkml/sjfb_120853/tjgb/202505/t20250523_14650426.html'], waste: [9221300, 2024, 'https://sthjj.cq.gov.cn/hjzl_249/hjzkgb/202506/P020250604325711653596.pdf#page=13', 'collected'], proxyMix: { incineration: 6938000, biological: 1598500, sanitaryLandfill: 684800 } },
  { id: 'hangzhou', zh: '杭州', en: 'Hangzhou', iso: 'CHN', population: [12624000, 2024, 'https://www.hzzx.gov.cn/cshz/content/2025-03/12/content_8892195.htm'], rate: [0.99, 2024, 'https://thinktank.cnfin.com/zjgc-lb/detail/20260528/4418467_1.html'], proxyMix: { recycling: 0.4058, incineration: 0.5942 } },
  { id: 'wuhan', zh: '武汉', en: 'Wuhan', iso: 'CHN', population: [13809100, 2024, 'https://tjj.wuhan.gov.cn/tjfw/tjgb/202503/t20250327_2558447.shtml'], waste: [4907700, 2024, 'https://hbj.wuhan.gov.cn/fbjd_19/xxgkml/zwgk/wrfz/gtfwwrfz/202507/t20250710_2618231.html', 'generated'] },
  { id: 'xian', zh: '西安', en: 'Xi’an', iso: 'CHN', population: [13167600, 2024, 'https://www.xa.gov.cn/web_files/xian/file/2025/04/15/202504150918368381892.pdf#page=2'], waste: [4267700, 2024, 'https://xaepb.xa.gov.cn/xwzx/tzgg/1928283018069917698.html', 'generated'] },
  { id: 'yaan', zh: '雅安', en: 'Ya’an', iso: 'CHN', population: [1430000, 2025, 'https://cbgc.scol.com.cn/news/6525937'], waste: [1150 * units.daysPerYear, 2025, 'https://cbgc.scol.com.cn/news/6525937', 'generated'] },
  { id: 'tokyo', zh: '东京', en: 'Tokyo', iso: 'JPN', population: [14273000, 2025, 'https://www.english.metro.tokyo.lg.jp/w/000-101-007591'] },
  { id: 'new-york', zh: '纽约', en: 'New York City', iso: 'USA', population: [8478072, 2024, 'https://www.nyc.gov/assets/planning/downloads/pdf/our-work/reports/new-york-city-population-estimates-and-trends_may-2025.pdf#page=25'] },
  { id: 'london', zh: '伦敦', en: 'London', iso: 'GBR', match: 'London' },
  { id: 'singapore', zh: '新加坡', en: 'Singapore', iso: 'SGP', population: [6036900, 2024, 'https://www.moh.gov.sg/others/resources-and-statistics/population-and-vital-statistics/'] },
  { id: 'mumbai', zh: '孟买', en: 'Greater Mumbai', iso: 'IND', match: 'Greater Mumbai' },
  { id: 'lagos', zh: '拉各斯', en: 'Lagos', iso: 'NGA', match: 'Lagos' },
  { id: 'sao-paulo', zh: '圣保罗', en: 'São Paulo', iso: 'BRA', match: 'Sao Paulo' },
  { id: 'jakarta', zh: '雅加达', en: 'Jakarta', iso: 'IDN', match: 'Jakarta' },
] as const;

