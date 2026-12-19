import type { TechKey } from '../data/techDefaults';
import type { WarningCode } from '../engine/validate';

export const warningCopy: Record<WarningCode, [string, string]> = {
  recyclingLimit: ['回收吨位超过已收集的可回收组分。请降低回收占比或调整构成。', 'Recycling exceeds the collected recyclable material. Lower the recycling share or adjust composition.'],
  biologicalLimit: ['生物处理吨位超过已收集的厨余与园林组分。', 'Biological treatment exceeds the collected food and garden waste.'],
  chinaLhv: ['入炉湿基热值超出中国模型检查区间。', 'Feedstock LHV is outside the China reference interval.'],
  incomeLhv: ['入炉湿基热值超出高收入地区参考区间。', 'Feedstock LHV is outside the high-income reference interval.'],
  chinaNetKWh: ['每吨上网电量超出中国参考区间。', 'Electricity exported per tonne is outside the China reference interval.'],
  combined: ['统一覆盖会抹平地区差异。', 'Uniform overrides flatten regional differences.'],
};

export const techNames: Record<TechKey, [string, string]> = {
  dieselLiters: ['收运柴油耗量', 'Collection diesel demand'],
  dieselLhv: ['柴油低位热值', 'Diesel lower heating value'],
  dieselCo2: ['柴油燃烧排放因子', 'Diesel CO₂ factor'],
  wteEfficiency: ['焚烧毛发电效率', 'Gross WtE electrical efficiency'],
  wteSelfUse: ['焚烧厂用电率', 'On-site WtE electricity share'],
  incinerationImportedKWh: ['焚烧外购电', 'External WtE electricity'],
  sortingKWh: ['分拣能耗', 'Sorting electricity'],
  residueToIncineration: ['分拣残渣焚烧比例', 'Sorting rejects sent to WtE'],
  bottomAsh: ['炉渣率', 'Bottom ash ratio'], flyAsh: ['飞灰率', 'Fly ash ratio'],
  bottomAshReuse: ['炉渣利用率', 'Bottom ash reuse'],
  docf: ['可分解比例', 'Decomposable DOC fraction'],
  landfillMethaneShare: ['填埋气甲烷比例', 'Landfill gas methane share'],
  sanitaryMcf: ['卫生填埋甲烷修正系数', 'Sanitary landfill MCF'],
  controlledMcf: ['简易填埋甲烷修正系数', 'Controlled dump MCF'],
  dumpMcf: ['露天倾倒甲烷修正系数', 'Open dump MCF'],
  gasCapture: ['填埋气收集率', 'Landfill gas capture'],
  sanitaryOxidation: ['覆盖层甲烷氧化率', 'Cover methane oxidation'],
  landfillKWh: ['填埋运营能耗', 'Landfill operating energy'],
  methaneDensity: ['甲烷密度', 'Methane density'], methaneLhv: ['甲烷低位热值', 'Methane lower heating value'],
  lfgEfficiency: ['填埋气发电效率', 'Landfill gas electrical efficiency'],
  compostKWh: ['堆肥耗电', 'Composting electricity'],
  compostMethane: ['堆肥甲烷因子', 'Compost methane factor'], compostN2o: ['堆肥氧化亚氮因子', 'Compost nitrous oxide factor'],
  digestionShare: ['厌氧处理占生物处理比例', 'Anaerobic digestion share of biological treatment'],
  digestionYield: ['厌氧消化沼气产率', 'Biogas yield'], digestionMethane: ['沼气甲烷含量', 'Biogas methane fraction'],
  digestionEfficiency: ['沼气发电效率', 'Biogas electrical efficiency'], digestionKWh: ['厌氧消化耗电', 'Anaerobic digestion demand'],
  digestionMethaneEscape: ['厌氧消化甲烷泄漏因子', 'Anaerobic digestion methane escape'],
  openBurnMethane: ['露天焚烧甲烷因子', 'Open burning methane factor'], openBurnN2o: ['露天焚烧氧化亚氮因子', 'Open burning nitrous oxide factor'],
  openBurnOxidation: ['露天焚烧碳氧化率', 'Open burning carbon oxidation'],
  uncollectedBurn: ['未收集量露天焚烧比例', 'Uncollected waste burned'],
  truckCapacity: ['垃圾车载重', 'Truck payload'], truckTrips: ['单车每日趟数', 'Daily trips per truck'],
  landfillDensity: ['填埋压实密度', 'Compacted landfill density'], landfillHeight: ['平均堆高', 'Landfill lift height'],
  wteCapacity: ['单厂额定处理能力', 'Rated capacity per WtE plant'], wteDays: ['焚烧厂年运行日数', 'Annual WtE operating days'],
};

