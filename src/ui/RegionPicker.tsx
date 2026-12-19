import { useState } from 'react';
import { starterCatalog } from '../data/catalog';
import { controls } from '../data/constants';
import type { RegionProfile } from '../data/schema';
import { label, useCopy } from '../i18n';
import { useStore } from '../store';

const scales = ['city', 'country', 'china', 'world'] as const;

export function RegionPicker({ profile, reset }: { profile: RegionProfile; reset: () => void }) {
  const { lang, t } = useCopy();
  const { setRegion, setCustom, scenario, countries, ensureCountries } = useStore();
  const [query, setQuery] = useState('');
  const [customForm, setCustomForm] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const scale = profile.level === 'segment' ? 'country' : profile.level;
  const filtered = countries.filter(item => [item.name.zh, item.name.en, item.id].some(value => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const current = countries.find(item => item.id === scenario.regionId);
  if (current && !filtered.includes(current)) filtered.unshift(current);

  function selectRegion(regionId: string) {
    reset();
    setRegion(regionId);
  }

  async function selectScale(target: typeof scales[number]) {
    setCustomForm(false);
    setQuery('');
    setLoadError(false);
    try {
      if (target === 'country') await ensureCountries();
      selectRegion(controls.presets[target]);
    } catch {
      setLoadError(true);
    }
  }

  return <>
    <div className="scope-tabs" aria-label={t('范围', 'Scope')}>
      {scales.map(key => <button type="button" className={key === scale ? 'selected' : ''} aria-pressed={key === scale} key={key}
        onClick={() => void selectScale(key)}>{label(lang, key)}</button>)}
    </div>
    {loadError && <p className="input-error" role="alert">{t('国家数据加载失败，请重试。', 'Could not load the country data. Try again.')}</p>}
    {scale === 'city' && <>
      <label className="field"><span>{t('地区预设', 'Region preset')}</span>
        <select value={scenario.customCity ? 'custom' : scenario.regionId} onChange={event => selectRegion(event.target.value)}>
          {scenario.customCity && <option value="custom" disabled>{scenario.customCity.name}</option>}
          {starterCatalog.cities.map(item => <option key={item.id} value={item.id}>{item.name[lang]}</option>)}
        </select></label>
      <button type="button" className="quiet reset" aria-expanded={customForm} onClick={() => {
        setCustomForm(!customForm);
        void ensureCountries().catch(() => setLoadError(true));
      }}>{t('自定义城市', 'Custom city')}</button>
      {customForm && <form className="custom-city" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const name = String(form.get('cityName') ?? '').trim();
        const ref = String(form.get('ref') ?? '');
        if (!name || !ref) return;
        reset();
        setCustom(ref, name);
        setCustomForm(false);
      }}>
        <label className="field">{t('城市名称', 'City name')}<input name="cityName" required maxLength={120} defaultValue={scenario.customCity?.name} /></label>
        <label className="field">{t('参照国家 / 收入组', 'Reference country / income group')}
          <select name="ref" defaultValue={scenario.customCity?.referenceId ?? 'UMC'}>
            {[...starterCatalog.regions.filter(item => item.id === item.incomeId), ...countries].map(item =>
              <option key={item.id} value={item.id}>{item.name[lang]}</option>)}</select>
        </label>
        <button className="quiet reset" type="submit">{t('应用城市', 'Use city')}</button>
      </form>}
    </>}
    {scale === 'country' && <>
      <label className="field"><span>{t('搜索国家', 'Search countries')}</span><input type="search" value={query}
        onChange={event => setQuery(event.target.value)} /></label>
      <label className="field"><span>{t('选择国家', 'Choose country')}</span>
        <select value={scenario.regionId} onChange={event => selectRegion(event.target.value)}>
          {filtered.map(item => <option key={item.id} value={item.id}>{item.name[lang]} · {item.id}</option>)}
        </select></label>
      {query && filtered.every(item => item.id === scenario.regionId) && <p className="small muted">{t('没有其他匹配国家。', 'No other countries match.')}</p>}
    </>}
    {scale === 'world' && <label className="field"><span>{t('排放基准数据年', 'Baseline data edition')}</span>
      <select value={scenario.regionId} onChange={event => selectRegion(event.target.value)}>
        {starterCatalog.world.map(item => <option key={item.id} value={item.id}>{item.population.year} · {item.name[lang]}</option>)}
      </select></label>}
  </>;
}

