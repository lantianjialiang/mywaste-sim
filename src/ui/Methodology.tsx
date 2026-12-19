import { useCopy } from '../i18n';

export default function Methodology() {
  const { t } = useCopy();
  const sections: [string, string][] = [
    [t('产生量与清运量', 'Generation and collection'), t('产生量包含未收集的部分。收集覆盖率把产生量转换为已清运量。中国城市以清运统计为校准代理，国际数据常包含商铺和公共机构的市政固废。', 'Generation includes uncollected waste. Collection coverage converts generation to collected mass. Chinese city calibrations use collection records, while international MSW often includes commercial and institutional waste.')],
    [t('年龄与校准', 'Age and calibration'), t('儿童按未满 15 岁统计。UN 口径以 65 岁作为老人起点，中国可切换为 60 岁。模型使用区域人均量校准，分龄系数来自模型假设。', 'Children are under 15. The UN definition starts the older group at 65, and Chinese profiles offer a 60+ grouping. Waste per capita is calibrated to a regional benchmark. Age factors are assumptions.')],
    [t('时间和重量', 'Time and weight'), t('吨位按收集时的湿重。一周为 7 日，一年按 365 日，一个月按年天数除以 12。', 'Tonnes are as-collected wet weight. A week has 7 days, a model year has 365 days, and the month uses one twelfth of a model year.')],
    [t('分流和次生废物', 'Flows and residues'), t('编辑器以已收集量为分母。未收集量另进入露天倾倒或焚烧。分拣残渣转运到焚烧或卫生填埋，炉渣和飞灰单独列出。', 'Pathway shares are relative to collected waste. Uncollected waste goes to dumping or open burning. Sorting rejects feed WtE or sanitary landfill. Bottom and fly ash are shown separately.')],
    [t('能源边界', 'Energy boundary'), t('直接供能包括柴油热当量。回收发电按上网量计，厂用电从毛发电量扣除。净能量及回收避免的原生材料能耗单独呈现。', 'Direct use includes the heat equivalent of diesel. Recovered electricity is net export after plant demand. Net energy and energy avoided by substituting virgin materials are shown separately.')],
    [t('碳排放边界', 'Emissions boundary'), t('填埋按当日入场批次的生命周期潜力折算，厂内生物源 CO₂ 单列。避免排放采用美国 WARM 的材料代理。可在高级参数切换 GWP 版本。', 'Landfill emissions allocate life-cycle methane potential to today’s deposited waste. Biogenic CO₂ and WARM-based recycling credits are disclosed separately. GWP can be changed in advanced settings.')],
    [t('估算与地区差异', 'Estimation and regional differences'), t('区间为低、高场景的敏感性结果。不同年份和统计范围可能同时用于同一情景。分段统一覆盖会抹平局部差异。', 'The interval reflects low and high sensitivity cases. A scenario can combine years and statistical scopes. Uniform segment overrides flatten local differences.')],
    [t('本地隐私', 'Local privacy'), t('场景和设置保存在当前浏览器。JSON 和 PNG 由设备生成。来源链接会打开原始发布网站。', 'Scenarios and settings stay in this browser. JSON and PNG files are generated on the device. Source links open the original publishers.')],
  ];
  return <article className="panel detail-panel methodology">
    <h1>{t('口径说明', 'Methodology')}</h1>
    {sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
  </article>;
}

