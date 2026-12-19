import type { SimResult } from '../engine';
import { compact } from '../engine/format';
import { useCopy } from '../i18n';

export function Impact({ result }: { result: SimResult }) {
  const { lang, t } = useCopy();
  const { energy, carbon, infrastructure } = result;
  const consumed = energy.consumedKWh;
  const exported = energy.recoveredKWh;
  const impacts: [string, number, string][] = [
    [t('直接消耗', 'Direct consumption'), consumed.total, 'kWh'],
    [t('回收发电', 'Recovered electricity'), exported.total, 'kWh'],
    [t('净能量', 'Net energy'), energy.netKWh, 'kWh'],
    [t('避免能耗', 'Avoided energy'), energy.avoidedKWh, 'kWh'],
    [t('碳排放合计', 'Total emissions'), carbon.tCO2e.total, 't CO₂e'],
    [t('回收避免排放', 'Avoided by recycling'), carbon.avoidedByRecycling, 't CO₂e'],
  ];
  const breakdown: [string, number, string][][] = [
    [
      [t('收集运输', 'Collection'), consumed.collection, 'kWh'],
      [t('分拣回收', 'Sorting'), consumed.recycling, 'kWh'],
      [t('生物处理', 'Biological'), consumed.biological, 'kWh'],
      [t('焚烧外购', 'WtE external'), consumed.incineration, 'kWh'],
      [t('填埋运营', 'Landfill'), consumed.landfill, 'kWh'],
      [t('焚烧上网', 'WtE exported'), exported.incineration, 'kWh'],
      [t('厌氧沼气', 'Biogas'), exported.biogas, 'kWh'],
      [t('填埋气', 'Landfill gas'), exported.landfillGas, 'kWh'],
    ],
    [
      [t('收集运输', 'Collection'), carbon.tCO2e.collection, 't CO₂e'],
      [t('焚烧', 'Incineration'), carbon.tCO2e.incineration, 't CO₂e'],
      [t('填埋与倾倒', 'Landfill and dumping'), carbon.tCO2e.landfill, 't CO₂e'],
      [t('露天焚烧', 'Open burning'), carbon.tCO2e.openBurning, 't CO₂e'],
      [t('生物处理', 'Biological'), carbon.tCO2e.biological, 't CO₂e'],
      [t('生物源二氧化碳', 'Biogenic CO₂'), carbon.biogenicCO2, 't CO₂'],
    ],
  ];
  const equivalents: [string, number | undefined, string][] = [
    [t('垃圾车', 'Refuse trucks'), infrastructure.trucks, t('辆', 'trucks')],
    [t('填埋库容', 'Landfill volume'), infrastructure.landfillM3PerDay, 'm³/day'],
    [t('填埋用地', 'Landfill area'), infrastructure.landfillAreaHaPerYear, 'ha/year'],
    [t('焚烧厂', 'WtE facilities'), infrastructure.wtePlants, t('座', 'plants')],
    [t('供电家庭', 'Households powered'), infrastructure.householdsPowered, t('户', 'homes')],
  ];
  return <>
    <section className="panel detail-panel">
      <div className="section-heading"><h2>{t('能源与碳', 'Energy and carbon')}</h2><span className="tag">{t('估算', 'Estimate')}</span></div>
      <div className="metric-grid">{impacts.map(([title, value, unit]) =>
        <div key={title}><span>{title}</span><strong>{compact(value, lang)} <small>{unit}</small></strong></div>)}</div>
      <p className="small muted">{t('以上为日量。避免项、厂用电和生物源 CO₂ 独立列示。', 'Daily values. Avoided impacts, electricity used on-site and biogenic CO₂ are disclosed separately.')}</p>
      <div className="breakdown-grid">{breakdown.map((group, i) =>
        <div key={i}><h3>{i === 0 ? t('能源分项', 'Energy breakdown') : t('碳排放分项', 'Emissions breakdown')}</h3>
          <dl className="bars">{group.map(([title, value, unit]) =>
            <div key={title}><dt>{title}</dt><dd>{compact(value, lang)} {unit}</dd>
              <dd className="bar-track"><meter aria-label={title} value={value} min={0} max={Math.max(1, ...group.map(row => row[1]))} /></dd>
            </div>)}</dl></div>)}</div>
      <p className="small muted">
        {t('焚烧湿基热值', 'WtE feed LHV')} {compact(energy.wte.lhv, lang)} MJ/kg · {t('吨上网电量', 'Export per tonne')} {compact(energy.wte.perTonne, lang)} kWh/t
        {' · '}{t('厂用电', 'Plant self-use')} {compact(energy.wte.selfUse, lang)} kWh/day
      </p>
    </section>
    <section className="panel detail-panel">
      <h2>{t('基础设施等价', 'Infrastructure equivalents')}</h2>
      <div className="metric-grid">{equivalents.map(([title, value, unit]) =>
        <div key={title}><span>{title}</span><strong>{value === undefined ? t('缺数据', 'Unavailable') : <>{compact(value, lang)} <small>{unit}</small></>}</strong></div>)}</div>
    </section>
  </>;
}

