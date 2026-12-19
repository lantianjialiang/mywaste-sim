import type { SimResult } from '../engine';
import { compact, percentage } from '../engine/format';
import { ages } from '../data/schema';
import { label, useCopy } from '../i18n';

const periods = ['day', 'week', 'month', 'year'] as const;

export function Generation({ result }: { result: SimResult }) {
  const { lang, t } = useCopy();
  return <>
    <section className="panel hero-data">
      <span className="hero-label">{t('每日生活垃圾产生量', 'Daily waste generated')}</span>
      <div className="hero-number"><strong data-testid="day-total" data-value={result.generation.day}>{compact(result.generation.day, lang)}</strong>
        <span>{t('吨 / 日', 't / day')}</span></div>
      <p>{t('平均每人每天', 'Average person generates')} <b>{compact(result.perCapita.average, lang)} kg</b></p>
      <p className="hero-range">{t('情景范围', 'Scenario range')} {compact(result.range.low.generation.day, lang)} – {compact(result.range.high.generation.day, lang)} {t('吨 / 日', 't / day')}</p>
    </section>
    <section className="periods" aria-label={t('时间尺度', 'Time periods')}>
      {periods.map(period => <article className="panel period" key={period}>
        <h2>{label(lang, period)}</h2>
        <strong>{compact(result.generation[period], lang)} <small>{t('吨', 't')}</small></strong>
        <span>{compact(result.range.low.generation[period], lang)} – {compact(result.range.high.generation[period], lang)}</span>
      </article>)}
    </section>
    <section className="panel detail-panel">
      <h2>{t('各年龄人均产生量', 'Generation by age')}</h2>
      <div className="age-results">
        {ages.map(age => <div key={age}><span>{label(lang, age)} · {percentage(result.population.byAge[age] / result.population.total, lang)}</span>
          <strong>{compact(result.perCapita[age], lang)} <small>{t('kg / 人 / 日', 'kg / person / day')}</small></strong></div>)}
      </div>
    </section>
  </>;
}

