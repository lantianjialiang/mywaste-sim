import { createContext, useCallback, useContext } from 'react';
export type Language = 'zh' | 'en';
export const Locale = createContext<Language>('zh');
export const copy = (lang: Language, zh: string, en: string) => lang === 'zh' ? zh : en;

export function useCopy() {
  const lang = useContext(Locale);
  const t = useCallback((zh: string, en: string) => copy(lang, zh, en), [lang]);
  return { lang, t };
}

export const labels = {
  child: ['儿童', 'Children'], adult: ['成人', 'Adults'], elder: ['老人', 'Older adults'],
  food: ['厨余', 'Food'], garden: ['园林绿化', 'Garden'], paper: ['纸与纸板', 'Paper'], plastic: ['塑料', 'Plastic'],
  glass: ['玻璃', 'Glass'], metal: ['金属', 'Metal'], textile: ['纺织物', 'Textiles'], wood: ['木材', 'Wood'],
  rubberLeather: ['橡胶和皮革', 'Rubber and leather'], nappies: ['尿布', 'Nappies'], other: ['其他', 'Other'],
  recycling: ['物质回收', 'Recycling'], biological: ['生物处理', 'Biological'],
  incineration: ['焚烧发电', 'Waste-to-energy'], sanitaryLandfill: ['卫生填埋', 'Sanitary landfill'],
  controlledDump: ['简易填埋', 'Controlled dump'], openDump: ['露天倾倒', 'Open dump'], openBurning: ['露天焚烧', 'Open burning'],
  city: ['城市', 'City'], country: ['国家', 'Country'], china: ['全中国', 'China'], world: ['全世界', 'World'],
  day: ['每日', 'Daily'], week: ['每周', 'Weekly'], month: ['每月', 'Monthly'], year: ['每年', 'Annually'],
  low: ['低', 'Low'], base: ['基准', 'Base'], high: ['高', 'High'],
} as const;
export function label(lang: Language, key: keyof typeof labels) {
  return labels[key][lang === 'zh' ? 0 : 1];
}

