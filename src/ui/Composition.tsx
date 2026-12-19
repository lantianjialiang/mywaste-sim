import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { units } from '../data/constants';
import { categories } from '../data/schema';
import { effectiveInputs, type SimResult } from '../engine';
import { compact, percentage } from '../engine/format';
import { fraction, normalize } from '../engine/math';
import { label, useCopy } from '../i18n';
import { useStore } from '../store';
import { materialColors } from '../poster/theme';

const CompositionChart = lazy(() => import('./CompositionChart').then(module => ({ default: module.CompositionChart })));

export function Composition({ result }: { result: SimResult }) {
  const { lang, t } = useCopy();
  const { scenario, setOverrides, data } = useStore();
  const { composition } = effectiveInputs(scenario, data);
  const [edited, setEdited] = useState(false);
  const chart = useRef<HTMLDivElement>(null);
  const [chartVisible, setChartVisible] = useState(false);
  useEffect(() => {
    if (!chart.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setChartVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(chart.current);
    return () => observer.disconnect();
  }, []);
  return <section className="panel detail-panel">
    <div className="section-heading"><h2>{t('垃圾构成', 'Waste composition')}</h2>
      <button className="quiet" onClick={() => { setOverrides({ composition: undefined }); setEdited(false); }}>{t('恢复默认', 'Reset')}</button>
    </div>
    <div className="composition-grid">
      <div><div ref={chart} className="composition-plot">
        {chartVisible && <Suspense fallback={null}><CompositionChart composition={result.composition} /></Suspense>}
      </div><p className="muted small chart-caption">
        {t('湿重 · 实线图例与表格对应', 'Wet weight · see labelled breakdown')}</p></div>
      <div className="table-frame"><table className="data-table">
        <thead><tr><th>{t('组分', 'Material')}</th><th>{t('吨 / 日', 't / day')}</th><th>{t('占比 (%)', 'Share (%)')}</th></tr></thead>
        <tbody>{categories.map((key, index) => <tr key={key}>
          <th scope="row"><span className="swatch" style={{ background: materialColors[index] }} aria-hidden="true" />{label(lang, key)}</th>
          <td>{compact(result.composition[key], lang)}</td>
          <td><input aria-label={label(lang, key) + ' %'} title={percentage(composition[key], lang)} type="number" min={0} max={units.percent}
            step="any" key={scenario.regionId + key + String(composition[key])} defaultValue={Number((composition[key] * units.percent).toFixed(2))}
            onBlur={event => {
              const value = event.target.valueAsNumber / units.percent;
              if (!Number.isFinite(value) || Math.abs(value - composition[key]) < 0.00006) return;
              setOverrides({ composition: normalize(categories, { ...composition, [key]: fraction(value) }) });
              setEdited(true);
            }}
            onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} /></td>
        </tr>)}</tbody>
      </table></div>
    </div>
    <p className="small muted" aria-live="polite">{edited ? t('占比已自动归一化。', 'Shares were normalised.') : t('修改占比并确认，合计会自动归一化。', 'Commit a share edit to normalise the total.')}</p>
  </section>;
}

