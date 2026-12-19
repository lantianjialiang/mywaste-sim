import { useMemo, useState } from 'react';
import { components } from '../data/components';
import { ageDefaults, gwp, units } from '../data/constants';
import { observations } from '../data/observations';
import { posterReferences } from '../data/posterEquivalents';
import { growth } from '../data/forecast';
import { challengeStartLandfill, scoring, challenges } from '../data/game';
import { profilePoints } from '../data/provenance';
import type { Confidence, DataPoint } from '../data/schema';
import { techDefaults, type TechKey } from '../data/techDefaults';
import { effectiveInputs } from '../engine';
import { compact } from '../engine/format';
import { label, labels, useCopy } from '../i18n';
import { techNames } from '../i18n/model';
import { useStore } from '../store';

const confidence: Record<Confidence, [string, string]> = {
  official: ['官方', 'Official'], peer_reviewed: ['同行评议', 'Peer reviewed'], derived: ['推导 / 代理', 'Derived / proxy'], assumption: ['估算', 'Assumption'],
};
const fields: Record<string, [string, string]> = {
  population: ['人口', 'Population'], ageShares: ['年龄结构 · UN', 'Age structure · UN'],
  ageShares60: ['年龄结构 · 中国 60+', 'Age structure · China 60+'], wastePerCapita: ['人均产生量', 'Waste per capita'],
  composition: ['构成', 'Composition'], collectionCoverage: ['收集覆盖率', 'Collection coverage'],
  treatmentMix: ['处理路径', 'Treatment mix'], householdElectricity: ['户均年用电', 'Household electricity'],
  wasteAnchor: ['产生量锚点', 'Generation anchor'], collectionAnchor: ['清运量锚点', 'Collection anchor'],
  lhv: ['低位热值', 'Lower heating value'], doc: ['可降解有机碳', 'Degradable organic carbon'],
  carbon: ['碳含量', 'Carbon content'], fossil: ['化石碳比例', 'Fossil carbon share'], dryMatter: ['干物质比例', 'Dry matter'],
  sortReject: ['分拣残渣率', 'Sorting rejects'], avoidedEnergy: ['避免能耗', 'Avoided energy'], avoidedCarbon: ['避免碳排放', 'Avoided emissions'],
  biogenicMethane: ['生物源甲烷', 'Biogenic methane'], fossilMethane: ['化石源甲烷', 'Fossil methane'], nitrousOxide: ['氧化亚氮', 'Nitrous oxide'],
  world2016: ['世界产生量 · 历史', 'World generation · historical'], world2023: ['世界产生量 · UNEP', 'World generation · UNEP'],
  world2050WB: ['世界推演 · 世界银行', 'Global projection · World Bank'], world2050UN: ['世界推演 · UNEP', 'Global projection · UNEP'],
  worldRate2016: ['历史世界人均量', 'Historical world generation per capita'], noCollection: ['未获服务人口', 'People without collection'],
  worldComposition: ['世界构成', 'World composition'], worldTreatment: ['世界处理', 'World treatment'],
  chinaCensus60: ['七普 · 60+', 'China census · 60+'], chinaCensus65: ['七普 · 65+', 'China census · 65+'],
  chinaPopulation2024: ['中国人口 · 历史', 'China population · historical'], chinaOfficial2024: ['中国分龄及城镇化 · 历史', 'China age and urbanisation · historical'],
  chinaPopulation: ['中国人口', 'China population'], chinaUrban: ['中国城镇人口', 'Urban China population'], chinaRural: ['中国农村人口', 'Rural China population'],
  chinaAge: ['中国年龄 · UN', 'China age · UN'], chinaAge60: ['中国年龄 · 60+', 'China age · 60+'],
  chinaCollection: ['中国城市清运', 'China urban collection'], chinaHandled: ['中国城市处理', 'China urban treatment'],
  chinaBurned: ['中国城市焚烧', 'China urban incineration'], chinaLandfilled: ['中国城市填埋', 'China urban landfill'],
  chinaOtherTreatment: ['中国城市其他处理', 'China urban other treatment'], chinaHousehold: ['中国户均用电', 'China household electricity'],
  ruralRate: ['中国农村人均产生量', 'China rural waste per capita'], wteSample: ['中国焚烧上网电量样本', 'China WtE export sample'],
};

type SourceRow = { id: string; title: string; point: DataPoint<unknown> };

export default function Sources() {
  const { lang, t } = useCopy();
  const { scenario, data, ensureCountries } = useStore();
  const initial = effectiveInputs(scenario, data).profile;
  const [regionId, setRegionId] = useState(initial.id);
  const [tab, setTab] = useState<'regions' | 'model' | 'seeds'>('regions');
  const [onlyEstimates, setOnlyEstimates] = useState(false);
  const [status, setStatus] = useState('');
  const region = data[regionId] ?? initial;
  const rows = useMemo((): SourceRow[] => {
    const field = (key: string) => fields[key] ? t(...fields[key]) : key;
    if (tab === 'model') {
      return [
        ...Object.entries(techDefaults).map(([id, point]) => ({ id, title: t(...techNames[id as TechKey]), point })),
        ...Object.entries(ageDefaults).map(([id, point]) => ({ id, title: t('分龄系数', 'Age factor') + ' · ' + label(lang, id as keyof typeof labels), point })),
        ...Object.entries(components).flatMap(([id, props]) => Object.entries(props).map(([key, point]) =>
          ({ id: id + key, title: label(lang, id as keyof typeof labels) + ' · ' + field(key), point }))),
        ...Object.entries(gwp).flatMap(([id, props]) => Object.entries(props).map(([key, point]) => ({ id: id + key, title: id.toUpperCase() + ' · ' + field(key), point }))),
        ...Object.entries(posterReferences).map(([id, point]) => ({
          id, title: ({
            burgerGrams: t('类比汉堡重量', 'Reference burger weight'),
            collectionCrew: t('清运班组人数', 'Collection crew size'),
            incineratorStaff: t('参考焚烧厂定员', 'Reference incinerator staffing'),
            incineratorCapacity: t('参考焚烧厂处理能力', 'Reference incinerator capacity'),
            incineratorOperatingDays: t('参考焚烧厂年运行日数', 'Reference incinerator operating days'),
          } as Record<string, string>)[id], point,
        })),
        ...Object.entries(growth).flatMap(([id, props]) => Object.entries(props).map(([key, point]) => ({
          id: id + key, title: (data[id]?.name[lang] ?? id) + ' · ' + (key === 'income' ? t('年收入增速', 'Annual income growth') : t('收入弹性', 'Waste–income elasticity')), point,
        }))),
        ...Object.entries(scoring).map(([id, point]) => ({
          id: 'score' + id, title: t('挑战评分权重', 'Challenge scoring weight') + ' · ' + ({
            diversion: t('回收与生物处理', 'Diversion'), controlled: t('无害化处理', 'Controlled treatment'),
            carbon: t('减排', 'Carbon reduction'), energy: t('净能量', 'Net energy'),
          } as Record<string, string>)[id], point,
        })),
        { id: 'startLandfill', title: t('上海任务起始填埋', 'Shanghai mission starting landfill'), point: challengeStartLandfill },
        ...Object.entries(challenges).flatMap(([id, props]) => Object.entries(props).flatMap(([key, value]) =>
          typeof value === 'string' ? [] : [{ id: id + key, title: t('任务目标', 'Mission target') + ' · ' + (data[props.region]?.name[lang] ?? props.region), point: value }],
        )),
      ];
    }
    if (tab === 'seeds') return Object.entries(observations).map(([id, point]) => ({ id, title: field(id), point }));
    const points = profilePoints(region, data).map(({ name, profile, point }) => ({
      id: name + profile, title: (data[profile]?.name[lang] ?? region.name[lang]) + ' · ' + field(name), point,
    }));
    const segments = [region, ...(region.segments ?? []).map(id => data[id])];
    return points.concat(segments.flatMap(item => Object.entries(item.projections ?? {}).map(([year, point]) => ({
      id: item.id + year, title: item.name[lang] + ' · ' + t('人口推演', 'Population projection') + ' ' + year, point,
    }))));
  }, [tab, region, data, lang, t]);

  function displayValue(point: DataPoint<unknown>) {
    const value = point.value;
    if (typeof value === 'number') return compact(value, lang);
    if (value && typeof value === 'object') return Object.entries(value).map(([key, amount]) =>
      (key in labels ? label(lang, key as keyof typeof labels) : key) + ' ' + compact(amount * units.percent, lang) + '%').join(' · ');
    return String(value);
  }

  return <section className="panel detail-panel">
    <h1>{t('数据来源', 'Data sources')}</h1>
    <div className="source-actions">
      <div className="case-tabs" aria-label={t('来源目录', 'Source directory')}>
        {(['regions', 'model', 'seeds'] as const).map(key => <button className={key === tab ? 'selected' : ''} key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
          {key === 'regions' ? t('区域', 'Regions') : key === 'model' ? t('模型参数', 'Model') : t('原始锚点', 'Benchmarks')}
        </button>)}
      </div>
      <label className="check-field"><input type="checkbox" checked={onlyEstimates} onChange={event => setOnlyEstimates(event.target.checked)} />{t('仅显示估算', 'Assumptions only')}</label>
    </div>
    {tab === 'regions' && <div className="source-actions">
      <label>{t('查看区域', 'View region')} <select value={region.id} onChange={event => setRegionId(event.target.value)}>
        {!data[initial.id] && <option value={initial.id}>{initial.name[lang]}</option>}
        {Object.values(data).map(item => <option key={item.id} value={item.id}>{item.name[lang]} · {item.id}</option>)}
      </select></label>
      {!data.CHN && <button className="quiet" onClick={() => {
        void ensureCountries().then(() => setStatus(''), () => setStatus(t('国家数据加载失败。', 'Could not load countries.')));
      }}>{t('加载国家目录', 'Load country directory')}</button>}
    </div>}
    {status && <p role="status">{status}</p>}
    <div className="table-frame" tabIndex={0} aria-label={t('数据点表格', 'Data point table')}>
      <table className="data-table source-table">
        <thead><tr><th>{t('数据点', 'Data point')}</th><th>{t('值与单位', 'Value and unit')}</th><th>{t('数据年', 'Year')}</th>
          <th>{t('来源与口径', 'Source and scope')}</th><th>{t('置信度', 'Confidence')}</th><th>{t('复核日期', 'Verified')}</th></tr></thead>
        <tbody>{rows.filter(row => !onlyEstimates || row.point.confidence === 'assumption').map(({ id, title, point }) =>
          <tr key={id}><th scope="row">{title}</th><td>{displayValue(point)} <small>{point.unit}</small>
            {point.range && <small className="block muted">{point.range[0]} – {point.range[1]}</small>}</td><td>{point.year}</td>
            <td>{point.url ? <a href={point.url} target="_blank" rel="noreferrer">{point.source}</a> : point.source}
              {point.note && <small className="block muted">{point.note}</small>}</td>
            <td>{t(...confidence[point.confidence])}</td><td>{point.verifiedAt ?? t('未复核', 'Unverified')}</td></tr>)}</tbody>
      </table>
    </div>
  </section>;
}

