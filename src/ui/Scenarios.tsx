import { useRef, useState } from 'react';
import { useCopy } from '../i18n';
import { useStore } from '../store';
import { downloadFile } from './download';

export function Scenarios() {
  const { t } = useCopy();
  const store = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const unnamed = t('未命名场景', 'Untitled scenario');
  return <section className="panel control-panel">
    <div className="section-heading"><h2>{t('我的场景', 'My scenarios')}</h2>
      <button className="quiet" onClick={() => store.createScenario(t('新场景', 'New scenario'))}>{t('新建', 'New')}</button>
    </div>
    <label className="field"><span>{t('当前场景', 'Current scenario')}</span>
      <select value={store.scenario.id} onChange={event => store.openScenario(event.target.value)}>
        {store.scenarios.map(scenario => <option key={scenario.id} value={scenario.id}>{scenario.name || unnamed}</option>)}
      </select>
    </label>
    <div className="scenario-actions">
      <button className="quiet" aria-expanded={renaming} onClick={() => { setName(store.scenario.name); setRenaming(!renaming); }}>{t('重命名', 'Rename')}</button>
      <button className="quiet" onClick={() => store.copyScenario((store.scenario.name || unnamed) + t(' 副本', ' copy'))}>{t('复制', 'Duplicate')}</button>
      <button className="quiet" onClick={() => store.removeScenario()}>{t('删除', 'Delete')}</button>
    </div>
    {renaming && <form onSubmit={event => { event.preventDefault(); if (name.trim()) store.renameScenario(name.trim()); setRenaming(false); }}>
      <label className="field">{t('场景名称', 'Scenario name')}<input value={name} onChange={event => setName(event.target.value)} required maxLength={120} /></label>
      <button className="quiet reset" type="submit">{t('保存名称', 'Save name')}</button>
    </form>}
    <div className="scenario-actions">
      <button className="quiet" onClick={() => downloadFile(new Blob([JSON.stringify(store.snapshot(), null, 2)], { type: 'application/json' }), 'wastesim.json')}>{t('导出 JSON', 'Export JSON')}</button>
      <button className="quiet" onClick={() => input.current?.click()}>{t('导入 JSON', 'Import JSON')}</button>
      <input hidden type="file" data-testid="import-file" accept=".json,application/json" ref={input} onChange={async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
          await store.importFile(await file.text());
          setStatus(t('场景导入成功。', 'Imported scenarios.'));
        } catch (error) {
          setStatus(t('导入失败：', 'Import failed: ') + (error instanceof Error ? error.message : String(error)));
        }
      }} />
    </div>
    <button className="danger-link" onClick={() => {
      if (window.confirm(t('确认清除本浏览器中的所有场景与设置？', 'Clear every scenario and setting in this browser?'))) {
        void store.clearStorage().then(removed => setStatus(removed
          ? t('本地数据已清除。', 'Local data cleared.')
          : t('无法清除浏览器中的记录。', 'Browser records could not be cleared.')));
      }
    }}>{t('清除全部数据', 'Clear all data')}</button>
    {status && <p className="small" role="status" data-testid="scenario-status">{status}</p>}
  </section>;
}

