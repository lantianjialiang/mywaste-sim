import type { SimResult } from '../engine';
import type { RegionProfile } from '../data/schema';
import { forecastSegments } from '../engine/forecast';
import { simulateRegion } from '../engine';
import { compact } from '../engine/format';
import { useCopy } from '../i18n';
import { useStore } from '../store';

export function Segments({ profile, result }: { profile: RegionProfile; result: SimResult }) {
  const { lang, t } = useCopy();
  const { scenario, data } = useStore();
  if (!profile.segments) return null;
  const results = forecastSegments(profile, data, scenario.overrides, scenario.horizonYear, scenario.uncertaintyCase).map(({ profile, overrides }) => ({
    profile, result: simulateRegion(profile, overrides, scenario.uncertaintyCase).totals,
  }));
  return <section className="panel detail-panel">
    <h2>{t('分段明细', 'Regional segments')}</h2>
    <div className="table-frame"><table className="data-table">
      <thead><tr><th>{t('区域分段', 'Segment')}</th><th>{t('人口', 'Population')}</th><th>{t('产生吨 / 日', 'Generated t/day')}</th><th>{t('清运吨 / 日', 'Collected t/day')}</th></tr></thead>
      <tbody>{results.map(item => <tr key={item.profile.id}><th scope="row">{item.profile.name[lang]}</th>
        <td>{compact(item.result.population.total, lang)}</td><td>{compact(item.result.generation.day, lang)}</td><td>{compact(item.result.collected.day, lang)}</td></tr>)}</tbody>
      <tfoot><tr><th scope="row">{t('合计', 'Total')}</th><td>{compact(result.population.total, lang)}</td>
        <td>{compact(result.generation.day, lang)}</td><td>{compact(result.collected.day, lang)}</td></tr></tfoot>
    </table></div>
  </section>;
}

