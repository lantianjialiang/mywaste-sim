import { useState } from 'react';
import { controls, units } from '../data/constants';
import { ages, type AgeGroup } from '../data/schema';
import { effectiveInputs, type SimResult } from '../engine';
import { compact, parsePopulation, percentage } from '../engine/format';
import { adjustAge } from '../engine/population';
import { label, useCopy } from '../i18n';
import { useStore } from '../store';
import { RegionPicker } from './RegionPicker';

export function Controls({ result }: { result: SimResult }) {
  const { lang, t } = useCopy();
  const { scenario, setOverrides, data } = useStore();
  const values = effectiveInputs(scenario, data);
  const [locked, setLocked] = useState<AgeGroup>();
  const [draft, setDraft] = useState<string>();
  const [invalid, setInvalid] = useState(false);

  function reset() {
    setLocked(undefined);
    setDraft(undefined);
    setInvalid(false);
  }

  return <aside className="controls" aria-label={t('情景设置', 'Scenario controls')}>
    <section className="panel control-panel">
      <h2>{t('模拟范围', 'Simulation scope')}</h2>
      <RegionPicker profile={values.profile} reset={reset} />
      <label className="field">
        <span>{t('人口规模', 'Population')}</span>
        <input value={draft ?? new Intl.NumberFormat(lang).format(values.population)} inputMode="decimal"
          aria-invalid={invalid}
          onChange={event => {
            const raw = event.target.value;
            setDraft(raw);
            const population = parsePopulation(raw);
            setInvalid(!population);
            if (population) setOverrides({ population });
          }}
          onBlur={() => { if (!invalid) setDraft(undefined); }} />
      </label>
      <p className={invalid ? 'input-error' : 'muted help'} aria-live="polite">
        {invalid ? t('请输入有效的正人口数。', 'Enter a valid positive population.') : t('支持万、亿简写', 'Supports k, m and b suffixes')}
      </p>
    </section>

    <section className="panel control-panel">
      <div className="section-heading"><h2>{t('年龄结构', 'Age structure')}</h2>
        {values.profile.ageShares60 && <select aria-label={t('年龄口径', 'Age definition')} value={scenario.overrides.ageDefinition ?? 'un'}
          onChange={event => setOverrides({ ageDefinition: event.target.value as 'un' | 'china60', ageShares: undefined })}>
          <option value="un">{t('UN 口径', 'UN definition')}</option>
          <option value="china60">{t('中国 60+', 'China 60+')}</option>
        </select>}
      </div>
      <div className="age-strip" aria-hidden="true">{ages.map(age => <span key={age} className={age} style={{ flexGrow: values.ageShares[age] }} />)}</div>
      {ages.map(age => <div className="slider-row" key={age}>
        <label htmlFor={'age-' + age}>{label(lang, age)} <output>{percentage(values.ageShares[age], lang)}</output></label>
        <div className="slider-line"><input id={'age-' + age} type="range" min={0} max={units.percent}
          step={controls.shareStep * units.percent} value={values.ageShares[age] * units.percent} disabled={locked === age}
          onChange={event => setOverrides({ ageShares: adjustAge(values.ageShares, age, event.target.valueAsNumber / units.percent, locked ? [locked] : []) })} />
          <button className="quiet" aria-pressed={locked === age} aria-label={t('锁定', 'Lock') + ' ' + label(lang, age)}
            onClick={() => setLocked(locked === age ? undefined : age)}>{locked === age ? t('解锁', 'Unlock') : t('锁定', 'Lock')}</button></div>
      </div>)}
    </section>

    <section className="panel control-panel">
      <div className="section-heading"><h2>{t('产生量参数', 'Generation inputs')}</h2><span className="tag">{t('估算', 'Estimate')}</span></div>
      <label className="field">
        <span>{t('基准人均量', 'Baseline per capita')} <output>{compact(values.baseRate, lang)} kg</output></span>
        <input type="range" min={controls.wastePerCapita.min} max={Math.max(controls.wastePerCapita.max, values.baseRate)}
          step={controls.wastePerCapita.step} value={values.baseRate}
          onChange={event => setOverrides({ wastePerCapita: Math.min(controls.wastePerCapita.max, event.target.valueAsNumber), wastePerCapitaScale: undefined })} />
      </label>
      <details>
        <summary>{t('调整分龄系数', 'Adjust age factors')}</summary>
        <p className="small muted">{t('分龄系数为模型假设。', 'Age factors are model assumptions.')}</p>
        {ages.map(age => <div className="slider-row" key={age}>
          <label htmlFor={'factor-' + age}>{label(lang, age)} <output>{compact(values.ageFactors[age], lang)}×</output></label>
          <input id={'factor-' + age} type="range" min={controls.minAgeFactor} max={controls.maxAgeFactor} step={controls.ageFactorStep}
            value={values.ageFactors[age]} onChange={event => setOverrides({ ageFactors: { ...values.ageFactors, [age]: event.target.valueAsNumber } })} />
        </div>)}
      </details>
      <button className="quiet reset" onClick={() => setOverrides({ ageFactors: undefined, wastePerCapita: undefined, wastePerCapitaScale: undefined })}>
        {t('恢复产生量默认值', 'Reset generation inputs')}
      </button>
      <p className="small muted">{t('当前平均', 'Current average')} {compact(result.perCapita.average, lang)} kg</p>
    </section>
  </aside>;
}

