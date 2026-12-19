import { controls, units } from '../data/constants';

export const significantDigits = 3;

export function parsePopulation(raw: string) {
  const text = raw.normalize('NFKC').trim().toLowerCase().replace(/[\s,，]/g, '');
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)(?:万|亿|k|m|b)?$/.test(text)) return;
  const suffix = text.at(-1);
  const multipliers: Record<string, number> = { 万: units.tenThousand, 亿: units.hundredMillion, k: units.kilogramsPerTonne, m: units.million, b: units.million * units.kilogramsPerTonne };
  const multiplier = multipliers[suffix ?? ''] ?? 1;
  const number = Math.round(Number(multiplier === 1 ? text : text.slice(0, -1)) * multiplier);
  return number > 0 && number <= controls.populationMax ? number : undefined;
}

export function compact(number: number, lang: 'zh' | 'en', digits = significantDigits) {
  const magnitude = Math.abs(number);
  const tiers: [number, string][] = lang === 'zh'
    ? [[units.hundredMillion, '亿'], [units.tenThousand, '万']]
    : [[units.million * units.kilogramsPerTonne, 'B'], [units.million, 'M'], [units.kilogramsPerTonne, 'k']];
  const scale = tiers.find(([divisor]) => magnitude >= divisor);
  const format = new Intl.NumberFormat(lang, { maximumSignificantDigits: digits });
  return scale ? format.format(number / scale[0]) + (lang === 'zh' ? ' ' : '') + scale[1] : format.format(number);
}

export const percentage = (value: number, lang: 'zh' | 'en') =>
  new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 }).format(value);

