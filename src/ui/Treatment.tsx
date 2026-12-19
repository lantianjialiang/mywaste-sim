import { controls, units } from '../data/constants';
import { pathways } from '../data/schema';
import { techDefaults, techKeys } from '../data/techDefaults';
import { effectiveInputs, techValues, type SimResult } from '../engine';
import { compact, percentage } from '../engine/format';
import { fraction, normalize } from '../engine/math';
import { label, useCopy } from '../i18n';
import { techNames, warningCopy } from '../i18n/model';
import { useStore } from '../store';

export function Treatment({ result }: { result: SimResult }) {
  const { lang, t } = useCopy();
  const { scenario, setOverrides, data } = useStore();
  const { coverage, treatmentMix } = effectiveInputs(scenario, data);
  const tech = techValues(scenario.overrides, scenario.uncertaintyCase);
  return <section className="panel detail-panel" id="treatment">
    <div className="section-heading"><h2>{t('收集与处理', 'Collection and treatment')}</h2>
      <button className="quiet" onClick={() => setOverrides({ treatmentMix: undefined, collectionCoverage: undefined })}>{t('恢复默认', 'Reset')}</button>
    </div>
    <label className="field"><span>{t('收集覆盖率', 'Collection coverage')} <output>{percentage(coverage, lang)}</output></span>
      <input type="range" min={0} max={units.percent} step={controls.shareStep * units.percent} value={coverage * units.percent}
        onChange={event => setOverrides({ collectionCoverage: event.target.valueAsNumber / units.percent })} /></label>
    <div className="flow-summary">
      <div><span>{t('已收集', 'Collected')}</span><strong>{compact(result.collected.day, lang)}</strong></div>
      <div><span>{t('未收集 · 管理不善', 'Uncollected · mismanaged')}</span><strong>{compact(result.uncollectedMismanaged, lang)}</strong></div>
      <div><span>{t('分拣残渣', 'Sorting rejects')}</span><strong>{compact(result.residues.sortRejects, lang)}</strong></div>
    </div>
    <p className="small muted">{t('单位：吨 / 日。路径占比以已收集量为分母，未收集量另行分配。', 'Tonnes per day. Pathway shares use collected waste as denominator. Uncollected waste is allocated separately.')}</p>
    <div className="table-frame"><table className="data-table">
      <thead><tr><th>{t('处理路径', 'Pathway')}</th><th>{t('原生量', 'Primary waste')}</th><th>{t('实际进料', 'Modelled feed')}</th><th>{t('占比 (%)', 'Share (%)')}</th></tr></thead>
      <tbody>{pathways.map(key => <tr key={key}>
        <th scope="row">{label(lang, key)}</th><td>{compact(result.treatment[key], lang)}</td><td>{compact(result.treatmentFeed[key], lang)}</td>
        <td><input type="number" min={0} max={units.percent} step="any" aria-label={label(lang, key) + ' %'}
          key={scenario.regionId + key + String(treatmentMix[key])} defaultValue={Number((treatmentMix[key] * units.percent).toFixed(2))}
          onBlur={event => {
            const value = event.target.valueAsNumber / units.percent;
            if (Number.isFinite(value) && Math.abs(value - treatmentMix[key]) >= 0.00006) {
              setOverrides({ treatmentMix: normalize(pathways, { ...treatmentMix, [key]: fraction(value) }) });
            }
          }}
          onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} /></td>
      </tr>)}</tbody>
    </table></div>
    <p className="small muted">{t('未收集分流', 'Uncollected flows')} · {label(lang, 'openDump')} {compact(result.unmanaged.dump, lang)} · {label(lang, 'openBurning')} {compact(result.unmanaged.burn, lang)}</p>
    <p className="small muted">{t('炉渣', 'Bottom ash')} {compact(result.residues.bottomAsh, lang)} · {t('飞灰', 'Fly ash')} {compact(result.residues.flyAsh, lang)}</p>
    {result.warnings.length > 0 && <ul className="warnings" aria-live="polite">
      {result.warnings.map(warning => <li className={warning.severity} key={warning.code + (warning.region ?? '')}>
        {warning.region && data[warning.region] ? data[warning.region].name[lang] + ' · ' : ''}{t(...warningCopy[warning.code])}
      </li>)}
    </ul>}
    <details className="advanced">
      <summary>{t('高级技术参数', 'Advanced technical inputs')}</summary>
      <div className="section-heading">
        <label>{t('甲烷与氧化亚氮折算版本', 'Global warming potential')} <select value={scenario.overrides.gwpVersion ?? 'ar6'}
          onChange={event => setOverrides({ gwpVersion: event.target.value as 'ar5' | 'ar6' })}>
          <option value="ar6">IPCC AR6</option><option value="ar5">IPCC AR5</option></select></label>
        <button className="quiet" onClick={() => setOverrides({ tech: undefined, gwpVersion: undefined })}>{t('恢复默认', 'Reset')}</button>
      </div>
      <div className="tech-grid">{techKeys.map(key => {
        const data = techDefaults[key];
        const [min, max] = data.range!;
        return <div className="tech-field" key={key}>
          <label className="field"><span>{t(...techNames[key])} {data.confidence === 'assumption' && <small className="tag">{t('估算', 'Estimate')}</small>}</span>
            <input type="number" min={min} max={max} step="any" key={key + String(tech[key])} defaultValue={Number(tech[key].toPrecision(7))}
              readOnly={min === max} onBlur={event => {
                const value = event.target.valueAsNumber;
                if (Number.isFinite(value) && Math.abs(value - tech[key]) > 1e-7) {
                  const clamped = Math.min(max, Math.max(min, value));
                  event.target.value = String(clamped);
                  setOverrides({ tech: { ...scenario.overrides.tech, [key]: clamped } });
                }
              }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
          </label>
          <p className="small muted">{min}–{max} {data.unit}<br />{data.url ? <a href={data.url} target="_blank" rel="noreferrer">{data.source}</a> : data.source}</p>
        </div>;
      })}</div>
    </details>
  </section>;
}

