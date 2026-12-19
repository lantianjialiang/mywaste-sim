import { useEffect, useState } from 'react';
import { challengeKeys, challengeStartLandfill, challenges, type Challenge } from '../data/game';
import { controls, units } from '../data/constants';
import { simulate, type SimResult } from '../engine';
import { reached, score } from '../engine/game';
import { percentage } from '../engine/format';
import { useCopy } from '../i18n';
import { useStore } from '../store';

export function Challenges({ result }: { result: SimResult }) {
  const { lang, t } = useCopy();
  const { scenario, data, createScenario, openScenario, setRegion, setCase, setHorizon, setOverrides, badges, award } = useStore();
  const [active, setActive] = useState<Challenge>();
  const [sandboxId, setSandboxId] = useState<string>();
  const details = {
    shanghai: { city: t('上海', 'Shanghai'), title: t('原生垃圾零填埋', 'Zero primary landfill'), objective: t('让原生垃圾填埋归零，同时保持净能量为正或零。', 'Eliminate primary landfill and finish with nonnegative net energy.') },
    collection: { city: t('拉各斯', 'Lagos'), title: t('把收运送到全城', 'Reach more households'), objective: t('把收集覆盖率提高到 ', 'Reach ') + percentage(challenges.collection.coverage.value, lang) + t('，同时消除露天焚烧。', ' collection and eliminate open burning.') },
    carbon: { city: t('全中国', 'China'), title: t('守住碳预算', 'Stay within the carbon budget'), objective: t('保持默认人口，把碳排放降低 ', 'Keep the same population and reduce emissions by ') + percentage(challenges.carbon.reduction.value, lang) + t('。', '.') },
  };
  const id = active && scenario.regionId === challenges[active].region && !scenario.customCity ? active : undefined;
  const baseline = id ? simulate({ ...scenario, overrides: {}, horizonYear: undefined, uncertaintyCase: 'base' }, data) : undefined;
  const performance = baseline && score(result, baseline);
  const achieved = Boolean(id && baseline && !scenario.horizonYear && scenario.uncertaintyCase === 'base' && reached(id, result, baseline));
  useEffect(() => { if (id && achieved) award(id); }, [id, achieved, award]);

  function start(key: Challenge) {
    if (id === key) return;
    if (!id) setSandboxId(scenario.id);
    const region = data[challenges[key].region];
    createScenario(details[key].title);
    setRegion(region.id);
    setCase('base');
    if (key === 'shanghai') {
      const mix = region.treatmentMix.value;
      const landfill = challengeStartLandfill.value;
      setOverrides({ treatmentMix: { ...mix, incineration: mix.incineration - landfill, sanitaryLandfill: mix.sanitaryLandfill + landfill } });
    }
    setActive(key);
  }

  return <section className="game-stage" aria-label={t('挑战大厅', 'Challenge hub')}>
    <div className="game-banner">
      <img className="game-art" src={import.meta.env.BASE_URL + 'art/circular-city.webp'} alt="" width="1000" height="667" />
      <div className="game-copy">
        <p className="game-mode">{id ? t('任务进行中', 'Mission active') : t('沙盒模式', 'Sandbox mode')}
          <span>{t('徽章', 'Badges')} {badges.length}/{challengeKeys.length}</span></p>
        <h2>{id ? details[id].title : t('城市循环行动', 'Circular City Ops')}</h2>
        <p>{id ? details[id].objective : t('接管城市垃圾系统。选择任务，调整处理策略，查看实时结果。', 'Take charge of a waste system. Pick a mission and see how your strategy changes the city.')}</p>
        {id && performance ? <div className="game-feedback">
          <strong>{performance.points.toFixed(0)}<small> / {units.percent}</small></strong>
          <div aria-live="polite"><span>{achieved ? t('任务达成 · 徽章已获得', 'Mission complete · Badge earned') : t('当前评分', 'Current score')}</span>
            <a href="#treatment">{t('调整策略 ↓', 'Adjust strategy ↓')}</a></div>
          <button className="game-quiet" onClick={() => {
            if (sandboxId) openScenario(sandboxId);
            setActive(undefined);
          }}>{t('回到沙盒', 'Sandbox')}</button>
        </div> : <a className="game-cta" href="#mission-picker">{t('选择任务 ↓', 'Pick a mission ↓')}</a>}
      </div>
    </div>
    <div id="mission-picker" className="game-missions">
      {challengeKeys.map((key, index) => <button type="button" className="mission" key={key} aria-pressed={id === key} onClick={() => start(key)}>
        <span className="mission-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <span className="mission-caption"><span>{details[key].city}</span><strong>{details[key].title}</strong></span>
        <span className="mission-state" aria-hidden="true">{badges.includes(key) ? '✓' : '↗'}</span>
        {badges.includes(key) && <span className="sr-only">{t('已获徽章', 'Badge earned')}</span>}
      </button>)}
    </div>
    <label className="forecast-select">{t('未来推演', 'Projection')}
      <select value={scenario.horizonYear ?? ''} onChange={event => setHorizon(event.target.value ? Number(event.target.value) : undefined)}>
        <option value="">{t('当前基准', 'Current baseline')}</option>
        {Array.from({ length: controls.forecastEnd - controls.forecastStart + 1 }, (_, index) => controls.forecastStart + index).map(year =>
          <option key={year} value={year}>{year}</option>)}
      </select>
      {scenario.horizonYear && <span>{t('WPP 中位人口 · 收入弹性估算', 'WPP medium population · assumed income elasticity')}</span>}
    </label>
  </section>;
}

