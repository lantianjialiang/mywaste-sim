import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { uncertaintyCases } from '../data/schema';
import { effectiveInputs, simulate } from '../engine';
import { compact } from '../engine/format';
import { label, Locale, useCopy } from '../i18n';
import { hydrate, useStore } from '../store';
import { Controls } from './Controls';
import { Generation } from './Generation';
import { Composition } from './Composition';
import { Treatment } from './Treatment';
import { Impact } from './Impact';
import { Segments } from './Segments';
import { Scenarios } from './Scenarios';
import { Challenges } from './Challenges';

const Poster = lazy(() => import('./Poster'));
const Compare = lazy(() => import('./Compare'));
const Sources = lazy(() => import('./Sources'));
const Methodology = lazy(() => import('./Methodology'));
const views = ['simulator', 'compare', 'sources', 'methodology'] as const;
type View = typeof views[number];

function Dashboard() {
  const { lang, t } = useCopy();
  const { scenario, setCase, data, storageError, setLanguage } = useStore();
  const [showPoster, setShowPoster] = useState(false);
  const [view, setView] = useState<View>('simulator');
  const result = useMemo(() => simulate(scenario, data), [scenario, data]);
  const { profile } = effectiveInputs(scenario, data);
  const nav = { simulator: t('模拟台', 'Simulator'), compare: t('场景对比', 'Compare scenarios'), sources: t('数据来源', 'Data sources'), methodology: t('口径说明', 'Methodology') };
  return <>
    <header className="topbar">
      <div className="topbar-inner"><a href="./" className="brand" aria-label="WasteSim"><span className="brand-mark" aria-hidden="true">↻</span>WasteSim</a>
        <nav aria-label={t('主导航', 'Main navigation')} className="nav-links">
          {views.map(key => <button type="button" key={key} className="top-link" aria-current={view === key ? 'page' : undefined}
            onClick={() => { setView(key); window.scrollTo(0, 0); }}>{nav[key]}</button>)}
        </nav>
        <button className="quiet locale-button" onClick={() => setLanguage(lang === 'zh' ? 'en' : 'zh')}>{t('English', '简体中文')}</button>
      </div>
    </header>
    <main className="shell" id="dashboard">
      {view !== 'simulator' ? <Suspense fallback={<p role="status">{t('正在加载…', 'Loading…')}</p>}>
        {view === 'compare' && <Compare />}
        {view === 'sources' && <Sources />}
        {view === 'methodology' && <Methodology />}
      </Suspense> : <>
      <Challenges result={result} />
      <header className="page-heading" id="scenario-controls">
        <div><div className="location">{profile.name[lang]} <span>·</span> {compact(result.population.total, lang)} {t('人', 'people')}
          {scenario.horizonYear && <><span>·</span>{scenario.horizonYear} {t('推演', 'projection')}</>}</div>
          <h1>{t('生活垃圾模拟器', 'Waste simulator')}</h1></div>
        <div className="header-actions">
          <div className="case-tabs" aria-label={t('敏感性情景', 'Sensitivity case')}>
            {uncertaintyCases.map(key => <button key={key} aria-pressed={scenario.uncertaintyCase === key}
              className={scenario.uncertaintyCase === key ? 'selected' : ''} onClick={() => setCase(key)}>{label(lang, key)}</button>)}
          </div>
          <button className="primary" onClick={() => setShowPoster(true)}>{t('生成海报', 'Create poster')}</button>
        </div>
      </header>
      <div className="workspace">
        <div className="controls"><Controls key={scenario.id} result={result} /><Scenarios /></div>
        <div className="results"><Generation result={result} /><Composition result={result} /><Treatment result={result} /><Impact result={result} /><Segments profile={profile} result={result} /></div>
      </div>
      {storageError && <p role="status" className="storage-status">{storageError === 'unreadable'
        ? t('无法读取本地数据。当前使用内存，已有记录会保留。', 'Local storage could not be read. This session uses memory and existing records are preserved.')
        : t('本地保存失败。当前修改仍在内存中。', 'Local save failed. Changes are available in memory.')}</p>}
      {showPoster && <Suspense fallback={<div role="status" className="storage-status">{t('正在准备海报…', 'Preparing poster…')}</div>}>
        <Poster result={result} profile={profile} onClose={() => setShowPoster(false)} />
      </Suspense>}
      </>}
    </main>
  </>;
}

export function App() {
  const language = useStore(state => state.language);
  const ready = useStore(state => state.ready);
  useEffect(() => { void hydrate(); }, []);
  useEffect(() => { document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'; }, [language]);
  return <Locale.Provider value={language}>{ready ? <Dashboard /> : <main className="shell" aria-busy="true">WasteSim</main>}</Locale.Provider>;
}

