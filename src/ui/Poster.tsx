import { useEffect, useMemo, useRef, useState } from 'react';
import '@fontsource/noto-sans-sc/400.css';
import '@fontsource/noto-sans-sc/700.css';
import { posterSources } from '../data/provenance';
import { posterReferences } from '../data/posterEquivalents';
import type { RegionProfile } from '../data/schema';
import { canExport, type SimResult } from '../engine';
import { compact } from '../engine/format';
import { posterEquivalents } from '../engine/posterEquivalents';
import { useCopy } from '../i18n';
import { drawPoster } from '../poster/draw';
import { copyPoster, downloadPoster } from '../poster/export';
import { sizes, type PosterSize } from '../poster/layout';
import type { PosterTheme } from '../poster/theme';
import { useStore } from '../store';

export default function Poster({ result, profile, onClose }: { result: SimResult; profile: RegionProfile; onClose: () => void }) {
  const { t, lang } = useCopy();
  const { scenario, data } = useStore();
  const refs = useMemo(() => posterSources(profile, data, scenario), [profile, data, scenario]);
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<PosterSize>('print');
  const [theme, setTheme] = useState<PosterTheme>('light');
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [generatedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const name = profile.name[lang];
  const allowed = canExport(result.warnings);
  const analogy = posterEquivalents(result.generation.day, result.infrastructure.trucks, result.treatmentFeed.incineration);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  useEffect(() => {
    let active = true;
    setReady(false);
    const node = canvas.current;
    if (!node) return;
    const isolated = document.createElement('canvas');
    void drawPoster(isolated, { result, scenario, size, theme, lang, region: name,
      dataYears: refs.years, sourceNames: refs.title, estimates: refs.estimates, generatedAt })
      .then(() => {
        if (!active) return;
        node.width = isolated.width;
        node.height = isolated.height;
        node.getContext('2d')?.drawImage(isolated, 0, 0);
        setReady(true);
      }).catch(() => {
        if (active) setStatus(t('绘制海报失败。', 'Poster rendering failed.'));
      });
    return () => { active = false; };
  }, [result, scenario, size, theme, lang, name, refs, generatedAt, t]);

  return <dialog ref={dialog} onCancel={onClose} className="poster-dialog" aria-labelledby="poster-heading">
    <div className="section-heading"><h2 id="poster-heading">{t('海报预览', 'Poster preview')}</h2>
      <button type="button" className="quiet" onClick={onClose}>{t('关闭', 'Close')}</button>
    </div>
    <div className="poster-settings"><label>{t('尺寸', 'Size')} <select value={size} onChange={event => setSize(event.target.value as PosterSize)}>
      {Object.entries(sizes).map(([key, spec]) => <option key={key} value={key}>{spec.name}</option>)}
    </select></label>
      <label>{t('主题', 'Theme')} <select value={theme} onChange={event => setTheme(event.target.value as PosterTheme)}>
        <option value="light">{t('浅色', 'Light')}</option><option value="dark">{t('深色', 'Dark')}</option>
      </select></label>
    </div>
    {!allowed && <p role="alert" className="input-error">{t('处理方式违反组分约束，请修正后导出。', 'Fix the treatment and composition mismatch before exporting.')}</p>}
    <canvas ref={canvas} aria-label={t('生活垃圾海报', 'Waste simulation poster')} aria-describedby="poster-equivalents" data-testid="poster-canvas" data-ready={ready} data-theme={theme} className="poster-canvas" />
    <p id="poster-equivalents" className="sr-only">
      {t('每日垃圾的重量相当于约 ', 'Each day’s waste weighs about ') + compact(analogy.hamburgers, lang) + t(' 个汉堡。', ' burgers. ')}
      {t('清运每天约 ', 'Daily collection takes about ') + compact(analogy.collectionShifts, lang) + t(' 人班。', ' person-shifts. ')}
      {t('焚烧厂定员等价约 ', 'Incinerator staffing is equivalent to about ') + compact(analogy.incinerationStaff, lang) + t(' 人。', ' people.')}
    </p>
    <details>
      <summary>{t('海报类比怎么计算', 'How the poster comparisons work')}</summary>
      <ul className="small muted list-disc pl-5 space-y-2">
        <li>{t('汉堡按湿重等量换算，参考单个 ', 'Burger count compares wet mass using ')}{posterReferences.burgerGrams.value}
          {t(' 克。 ', ' g per serving. ')}<a href={posterReferences.burgerGrams.url} target="_blank" rel="noreferrer">{t('麦当劳法国菜单', 'McDonald’s France menu')}</a></li>
        <li>{t('用清运车辆数乘以每车 ', 'Daily truck assignments are multiplied by ')}{posterReferences.collectionCrew.value}
          {t(' 人。一个人班相当于一人上一班。 ', ' people per crew. One person-shift means one person working one shift. ')}
          <a href={posterReferences.collectionCrew.url} target="_blank" rel="noreferrer">{t('哈利法克斯环卫案例', 'Halifax collection example')}</a></li>
        <li>{t('焚烧厂人力按实际入炉量折算。参考项目日处理 ', 'Incineration staffing scales with furnace feed. Reference plant: ')}
          {posterReferences.incineratorCapacity.value}{t(' 吨，每年运行 ', ' t per operating day, ')}
          {posterReferences.incineratorOperatingDays.value}{t(' 天，定员 ', ' operating days per year, ')}
          {posterReferences.incineratorStaff.value}{t(' 人。回收、堆肥和填埋的人力未计入。 ', ' employees. Recycling, composting and landfill are outside this estimate. ')}
          <a href={posterReferences.incineratorStaff.url} target="_blank" rel="noreferrer">{t('丰润项目环评', 'Fengrun environmental assessment')}</a></li>
      </ul>
    </details>
    <div className="poster-settings">
      <button className="primary" disabled={!ready || !allowed} onClick={() => {
        if (canvas.current) void downloadPoster(canvas.current, result, name, generatedAt).catch(() => setStatus(t('PNG 下载失败。', 'PNG download failed.')));
      }}>{t('下载 PNG', 'Download PNG')}</button>
      <button className="quiet" disabled={!ready || !allowed} onClick={() => {
        if (canvas.current) void copyPoster(canvas.current, result).then(
          () => setStatus(t('PNG 已复制。', 'PNG copied.')),
          () => setStatus(t('剪贴板不可用，请下载图片。', 'Clipboard unavailable. Download the PNG instead.')),
        );
      }}>{t('复制图片', 'Copy PNG')}</button>
    </div>
    {status && <p role="status" className="small">{status}</p>}
  </dialog>;
}

