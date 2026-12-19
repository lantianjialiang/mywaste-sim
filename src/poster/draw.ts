import { ages, categories, pathways } from '../data/schema';
import { posterReferences } from '../data/posterEquivalents';
import type { Scenario } from '../data/scenario';
import type { SimResult } from '../engine';
import { compact, percentage } from '../engine/format';
import { posterEquivalents } from '../engine/posterEquivalents';
import { copy, label, type Language } from '../i18n';
import { layout, sizes, type PosterSize } from './layout';
import { materialColors, pathColors, themes, type PosterTheme } from './theme';

const periods = ['day', 'week', 'month', 'year'] as const;
export interface PosterInput {
  result: SimResult; scenario: Scenario; region: string; dataYears: string; sourceNames: string; estimates: string[];
  generatedAt: string; lang: Language; size: PosterSize; theme: PosterTheme;
}
const family = '"Noto Sans SC", "Microsoft YaHei", sans-serif';

export async function drawPoster(canvas: HTMLCanvasElement, input: PosterInput) {
  const { result: r, scenario, region, dataYears, sourceNames, estimates, generatedAt, lang, size, theme } = input;
  const t = (zh: string, en: string) => copy(lang, zh, en);
  const of = (value: number) => compact(value, lang);
  const percent = (value: number) => percentage(value, lang);
  const disclaimer = t('基于公开统计与模型假设估算，非官方数据', 'Model estimates from public statistics and assumptions. Unofficial data.');
  const heading = lang === 'zh' ? region + '生活垃圾模拟' : region + ' waste simulation';
  const analogy = posterEquivalents(r.generation.day, r.infrastructure.trucks, r.treatmentFeed.incineration);
  const heroCopy = {
    question: t('一天的垃圾有多重？', 'How much does a day of waste weigh?'),
    burger: t('个汉堡的重量', 'burgers by weight'),
    portion: t('按每个 ', 'Using ') + posterReferences.burgerGrams.value + t(' 克的普通汉堡换算', ' g per reference burger'),
    crew: t('清运 · 每天约', 'Collection · about'),
    shifts: t(' 人班', ' person-shifts/day'),
    facility: t('焚烧厂 · 定员等价约', 'Incineration · equivalent staffing'),
    workers: t(' 人', ' staff'),
    scope: t('清运按每车 ', 'Collection assumes ') + posterReferences.collectionCrew.value +
      t(' 人一班。厂内仅计焚烧', ' people per truck assignment. Plant estimate covers incineration.'),
    source: t('类比参考 · ', 'Analogy references · ') + [
      t('麦当劳法国', 'McDonald’s France') + ' (' + posterReferences.burgerGrams.year + ')',
      t('哈利法克斯环卫', 'Halifax') + ' (' + posterReferences.collectionCrew.year + ')',
      t('唐山丰润焚烧项目', 'Fengrun incinerator') + ' (' + posterReferences.incineratorStaff.year + ')',
    ].join(' / '),
  };
  const estimateSuffix = (...keys: string[]) => keys.some(key => estimates.includes(key)) ? t(' · 估算', ' · estimate') : '';
  const layoutLabels = t(
    '人口数据年情景低基准高平均每日生活垃圾产生量吨日人每人千克模型估算约辆垃圾车时间尺度每周年龄结构儿童成人老人垃圾构成按湿重组分厨余园林绿化纸与纸板塑料玻璃金属纺织物木材橡胶和皮革尿布其他收集未管理不善流向物质回收生处理焚烧发电卫生填埋简易露天倾倒能源碳直接消耗回收净值避免户数据不足来源生成国家统计局公开模型官方日期无分类已途径原生残渣飞灰炉渣校验区间',
    'Population Data years Scenario Low Base High Average Daily waste generated t day people person Model estimate Trucks Age structure Waste composition Wet weight Collection Uncollected Waste pathways Energy and carbon Consumed Recovered Net Avoided Emissions Homes powered Sources Generated below Data unavailable',
  );
  const texts = [heading, layoutLabels, ...Object.values(heroCopy), dataYears, sourceNames, disclaimer, generatedAt, '0123456789,./%–+×· CO₂e kWh kg m³ ha WasteSim'].join(' ');
  await Promise.all([document.fonts.load('400 25px ' + family, texts), document.fonts.load('700 42px ' + family, texts)]);
  await document.fonts.ready;

  const spec = sizes[size];
  canvas.width = spec.width * spec.multiplier;
  canvas.height = spec.height * spec.multiplier;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  const sx = canvas.width / layout.width;
  const stretch = canvas.height / layout.height / sx;
  ctx.scale(sx, sx);
  const palette = themes[theme];
  const y = (value: number) => value * stretch;

  const rect = (x: number, top: number, width: number, height: number, color: string, radius = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y(top), width, height * stretch, radius);
    ctx.fill();
  };
  const text = (value: string, x: number, top: number, font: number, maxWidth: number, color = palette.ink, bold = false) => {
    const weight = bold ? 700 : 400;
    ctx.font = weight + ' ' + font + 'px ' + family;
    const measured = ctx.measureText(value).width;
    const fitted = Math.max(18, Math.min(font, Math.floor(font * maxWidth / Math.max(1, measured))));
    ctx.font = weight + ' ' + fitted + 'px ' + family;
    const glyphs = Array.from(value);
    if (ctx.measureText(value).width > maxWidth) {
      let end = glyphs.length;
      while (end > 0 && ctx.measureText(glyphs.slice(0, end).join('') + '…').width > maxWidth) end--;
      value = glyphs.slice(0, end).join('') + '…';
    }
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y(top), maxWidth);
  };
  const strip = (parts: { value: number; color: string }[], x: number, top: number, width: number, height: number) => {
    let start = x;
    for (const part of parts) {
      const segment = Math.max(0, part.value * width);
      if (!segment) continue;
      rect(start, top, segment, height, part.color);
      start += segment;
    }
  };
  const section = (name: string, top: number) => {
    rect(layout.margin, top, layout.body, 2, palette.line);
    text(name, layout.margin, top + 30, 34, layout.body, palette.ink, true);
  };
  const tonne = t('吨', 't');
  const dayTonne = t('吨 / 日', 't / day');
  const margin = layout.margin;

  rect(0, 0, layout.width, layout.height, palette.paper);
  text('WasteSim', margin, 52, 26, 245, palette.accent, true);
  text(t('模型估算', 'MODEL ESTIMATE'), 917, 52, 25, 230, palette.accent, true);
  text(heading, margin, 114, 60, layout.body, palette.ink, true);
  text(of(r.population.total) + t(' 人', ' people') + '  ·  ' + dataYears + '  ·  ' + label(lang, scenario.uncertaintyCase),
    margin, 167, 28, layout.body, palette.muted);

  rect(margin, layout.hero, layout.body, 310, palette.hero, 25);
  text(heroCopy.question, 78, 246, 33, 610, palette.heroInk, true);

  // A small layered pictogram to make the weight comparison legible at a glance.
  ctx.fillStyle = '#f8bd6a';
  ctx.beginPath();
  ctx.ellipse(135, y(338), 48, 36 * stretch, 0, Math.PI, 0);
  ctx.fill();
  rect(87, 343, 96, 9, '#cce68c', 4);
  rect(91, 354, 88, 12, '#8b462a', 4);
  rect(87, 369, 96, 16, '#f8bd6a', 8);
  for (const [x, top] of [[114, 320], [133, 310], [151, 317]]) {
    rect(x, top, 7, 4, '#fff2c4', 2);
  }
  text('≈ ' + of(analogy.hamburgers), 209, 322, 80, 450, palette.number, true);
  text(heroCopy.burger, 215, 380, 31, 445, palette.heroInk, true);
  text(heroCopy.portion, 80, 426, 24, 584, palette.heroInk);
  text(of(r.generation.day) + ' ' + dayTonne + ' · ' + t('人均', 'Per person') + ' ' + of(r.perCapita.average) + t(' kg / 日', ' kg/day'),
    80, 469, 27, 584, palette.heroInk, true);

  rect(679, 226, 444, 256, '#2c4c38', 18);
  text(heroCopy.crew, 701, 261, 23, 398, palette.heroInk);
  text(of(analogy.collectionShifts) + heroCopy.shifts, 701, 305, 42, 398, palette.number, true);
  rect(701, 337, 398, 1, '#85a187');
  text(heroCopy.facility, 701, 365, 23, 398, palette.heroInk);
  text(of(analogy.incinerationStaff) + heroCopy.workers, 701, 404, 42, 398, palette.number, true);
  text(heroCopy.scope, 701, 453, 21, 398, palette.heroInk);

  for (const [index, key] of periods.entries()) {
    const x = margin + index * 280;
    rect(x, layout.periods + 28, 264, 148, palette.panel, 15);
    text(label(lang, key), x + 16, 580, 26, 229, palette.muted);
    text(of(r.generation[key]) + ' ' + tonne, x + 16, 628, 38, 229, palette.ink, true);
    text(of(r.range.low.generation[key]) + ' – ' + of(r.range.high.generation[key]), x + 16, 671, 21, 229, palette.muted);
  }

  section(t('年龄结构 · 估算', 'Age structure · estimate'), layout.ages);
  const ageShare = (key: typeof ages[number]) => r.population.byAge[key] / r.population.total;
  strip(ages.map((key, index) => ({ value: ageShare(key), color: materialColors[index] })), margin, 825, layout.body, 32);
  for (const [index, key] of ages.entries()) {
    const x = margin + index * 373;
    text(label(lang, key) + '  ' + percent(ageShare(key)), x, 899, 31, 355, palette.ink, true);
    text(of(r.perCapita[key]) + t(' kg / 人 / 日', ' kg / person / day'), x, 949, 25, 355, palette.muted);
  }

  section(t('垃圾构成 · 湿重', 'Waste composition · wet weight') + estimateSuffix('composition'), layout.composition);
  const all = Math.max(r.generation.day, Number.MIN_VALUE);
  let angle = -Math.PI / 2;
  for (const [index, key] of categories.entries()) {
    const share = r.composition[key] / all;
    const next = angle + Math.PI * 2 * share;
    if (share > 0) {
      ctx.beginPath();
      ctx.arc(233, y(1144), 86, angle, next);
      ctx.arc(233, y(1144), 48, next, angle, true);
      ctx.fillStyle = materialColors[index];
      ctx.fill();
    }
    angle = next;
    const x = 428 + (index % 2) * 360;
    const rowY = 1075 + Math.floor(index / 2) * 28;
    rect(x, rowY - 8, 15, 15, materialColors[index], 2);
    text(label(lang, key) + '  ' + percent(share), x + 27, rowY, 23, 321);
  }
  text(t('湿重', 'Wet mass'), 195, 1144, 22, 80, palette.muted);

  section(t('处理流向', 'Treatment flows') + estimateSuffix('collectionCoverage', 'treatmentMix'), layout.flows);
  const collection = r.collected.day / all;
  text(t('已收集', 'Collected') + ' ' + of(r.collected.day) + ' ' + dayTonne + '  ·  ' + t('未收集', 'Uncollected') + ' ' + of(r.uncollectedMismanaged) + ' ' + dayTonne,
    margin, 1326, 28, layout.body);
  strip([{ value: collection, color: palette.collected }, { value: 1 - collection, color: palette.unmanaged }], margin, 1350, layout.body, 29);
  const mix = pathways.map((key, index) => ({ value: r.collected.day ? r.treatment[key] / r.collected.day : 0, color: pathColors[index] }));
  strip(mix, margin, 1390, layout.body, 15);
  for (const [index, key] of pathways.entries()) {
    const x = margin + (index % 4) * 280;
    const rowY = 1433 + Math.floor(index / 4) * 29;
    rect(x, rowY - 6, 13, 13, pathColors[index], 2);
    text(label(lang, key) + ' ' + percent(mix[index].value), x + 20, rowY, 21, 252);
  }
  text(t('未收集去向', 'Uncollected flows') + '  ' + label(lang, 'openDump') + ' ' + of(r.unmanaged.dump) + '  /  ' + label(lang, 'openBurning') + ' ' + of(r.unmanaged.burn) + ' ' + dayTonne,
    margin, 1488, 20, layout.body, palette.muted);

  section(t('能源与碳 · 估算', 'Energy and carbon · estimate'), layout.energy);
  const metrics = [
    [t('直接消耗', 'Consumed'), of(r.energy.consumedKWh.total) + ' kWh'],
    [t('回收发电', 'Recovered'), of(r.energy.recoveredKWh.total) + ' kWh'],
    [t('净能量', 'Net energy'), of(r.energy.netKWh) + ' kWh'],
    [t('避免能耗', 'Avoided energy'), of(r.energy.avoidedKWh) + ' kWh'],
    [t('碳排放', 'Emissions'), of(r.carbon.tCO2e.total) + ' t CO₂e'],
    [t('供电户数', 'Homes powered'), r.infrastructure.householdsPowered === undefined ? t('数据不足', 'Unavailable') : of(r.infrastructure.householdsPowered)],
  ];
  for (const [index, [name, value]] of metrics.entries()) {
    const x = margin + (index % 3) * 373;
    const rowY = 1572 + Math.floor(index / 3) * 61;
    text(name, x, rowY, 22, 350, palette.muted);
    text(value, x, rowY + 27, 28, 350, palette.ink, true);
  }
  rect(margin, layout.footer, layout.body, 2, palette.line);
  text(t('数据来源', 'Sources') + '  ' + sourceNames, margin, 1709, 20, layout.body, palette.muted);
  text(heroCopy.source, margin, 1735, 20, layout.body, palette.muted);
  text(t('数据年', 'Data years') + '  ' + dataYears + '   ·   ' + t('生成日期', 'Generated') + '  ' + generatedAt,
    margin, 1760, 20, layout.body, palette.muted);
  text(disclaimer, margin, 1786, 20, 900, palette.ink);
  text('WasteSim', 1010, 1786, 22, 140, palette.accent, true);
}

