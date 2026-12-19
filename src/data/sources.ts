import type { DataPoint } from './schema';

export const verifiedAt = '2026-12-19';
export const wasteBankReport = 'https://openknowledge.worldbank.org/bitstream/handle/10986/30317/9781464813290.pdf';
export const wasteBankCatalog = 'https://datacatalog.worldbank.org/search/dataset/0039597/what-a-waste-global-database';
export const wasteOutlook = 'https://www.unep.org/en/publications/report/global-waste-management-outlook-2024';
export const unPopulation = 'https://population.un.org/wpp/';
export const chinaCensus = 'https://www.stats.gov.cn/sj/zxfb/202302/t20230203_1901085.html?xxgkhide=1';
export const china2024 = 'https://www.stats.gov.cn/sj/zxfb/202502/t20250228_1958817.html';
export const chinaLatest = 'https://www.stats.gov.cn/sj/zxfbhjd/202602/t20260228_1962662.html';
export const ipccWaste = 'https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol5.html';
export const ipccChapter = (chapter: string) => `https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/5_Volume5/V5_${chapter}.pdf`;
export const ar6 = 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-7/';
export const ar5 = 'https://www.ipcc.ch/site/assets/uploads/2018/02/WG1AR5_Chapter08_FINAL.pdf#page=74';
export const warm = 'https://www.epa.gov/system/files/documents/2024-01/warm_management_practices_v16_dec.pdf';

interface Source {
  source: string;
  year: number;
  url?: string;
  confidence: DataPoint['confidence'];
  note?: string;
}

export function point<T>(value: T, unit: string, source: Source, range?: [number, number]): DataPoint<T> {
  const { year, confidence, source: citation, url, note } = source;
  return { value, unit, year, confidence, source: citation, url, note, verifiedAt: confidence === 'assumption' ? null : verifiedAt, ...(range ? { range } : {}) };
}

export function assumption(value: number, unit: string, range: [number, number], note: string, source = 'WasteSim · PRD 模型设定 / Model assumption'): DataPoint {
  return point(value, unit, { source, year: 2026, confidence: 'assumption', note }, range);
}

