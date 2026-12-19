import { useState } from 'react';
import { controls } from '../data/constants';
import { effectiveInputs, simulate } from '../engine';
import { compact } from '../engine/format';
import { useCopy } from '../i18n';
import { useStore } from '../store';

export default function Compare() {
  const { lang, t } = useCopy();
  const { scenarios, scenario, data } = useStore();
  const [selected, setSelected] = useState(() => [scenario.id, ...scenarios.filter(item => item.id !== scenario.id).slice(0, 1).map(item => item.id)]);
  const subset = selected.flatMap(id => scenarios.find(item => item.id === id) ?? []);
  const comparisons = subset.map(item => ({ ...item, result: simulate(item, data), profile: effectiveInputs(item, data).profile }));
  const numbers = [
    { name: t('人口', 'Population'), values: comparisons.map(item => item.result.population.total) },
    { name: t('产生量 · 吨 / 日', 'Generated · t/day'), values: comparisons.map(item => item.result.generation.day) },
    { name: t('清运量 · 吨 / 日', 'Collected · t/day'), values: comparisons.map(item => item.result.collected.day) },
    { name: t('净能量 · kWh / 日', 'Net energy · kWh/day'), values: comparisons.map(item => item.result.energy.netKWh) },
    { name: t('碳排放 · t CO₂e / 日', 'Emissions · t CO₂e/day'), values: comparisons.map(item => item.result.carbon.tCO2e.total) },
    { name: t('供电家庭', 'Households powered'), values: comparisons.map(item => item.result.infrastructure.householdsPowered) },
  ];
  return <section className="panel detail-panel">
    <h1>{t('场景对比', 'Compare scenarios')}</h1>
    <p className="muted">{t('选择场景，差值以第一列为基准。', 'Choose scenarios. Differences are relative to the first column.')}</p>
    <fieldset className="compare-pickers"><legend>{t('参与对比的场景', 'Scenarios to compare')}</legend>
      {scenarios.map(item => <label key={item.id}>
        <input type="checkbox" checked={selected.includes(item.id)} disabled={!selected.includes(item.id) && selected.length >= controls.compareMax}
          onChange={event => setSelected(previous => event.target.checked ? [...previous, item.id] : previous.filter(id => id !== item.id))} />
        {item.name || t('未命名场景', 'Untitled scenario')}
      </label>)}
    </fieldset>
    {comparisons.length < 2 ? <p>{t('请选择至少两个场景。可在模拟台新建或复制。', 'Select at least two scenarios. Create or duplicate one in the simulator.')}</p>
      : <div className="table-frame"><table className="data-table comparison-table">
        <thead><tr><th scope="col">{t('指标', 'Metric')}</th>
          {comparisons.map(item => <th scope="col" key={item.id}>{item.name || t('未命名场景', 'Untitled scenario')}<br /><small>{item.profile.name[lang]}</small></th>)}</tr></thead>
        <tbody>{numbers.map(row => <tr key={row.name}><th scope="row">{row.name}</th>
          {row.values.map((value, index) => {
            const difference = value !== undefined && row.values[0] !== undefined ? value - row.values[0] : undefined;
            return <td key={comparisons[index].id}>{value === undefined ? t('缺数据', 'Unavailable') : compact(value, lang)}
              {index > 0 && difference !== undefined && difference !== 0 && <span className="difference">
                {difference > 0 ? '+' : '−'}{compact(Math.abs(difference), lang)}
              </span>}
            </td>;
          })}</tr>)}</tbody>
      </table></div>}
  </section>;
}

