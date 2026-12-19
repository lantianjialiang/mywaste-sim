# 生活垃圾模拟器（WasteSim）· 产品需求 + AI 执行手册

> 版本 v1.0 ｜ 面向：执行本文件的 AI 编码代理（Claude Code / Cursor / Codex 等）
> 一句话：纯前端网页游戏，所有数据保存在浏览器；用户设定人口与年龄结构 → 计算生活垃圾产生量 → 推演处理方式、能耗与碳排放 → 一键导出海报图片；支持城市、国家、全中国、全世界四种尺度。

---

## 0. 给执行 AI 的指令（必须先读）

**角色**：你是资深前端工程师兼数据工程师。按 §11 的里程碑顺序逐项完成，每完成一项把 `[ ]` 改成 `[x]`。

**铁律**
1. **不得编造数据。** 任何进入 `src/data/` 的数值必须有 `source`、`year`、`confidence`。查不到的数值标记为 `confidence: "assumption"`，并在 UI 与海报上显示「估算」标识。
2. **§8 的种子数据只是起点**，写于训练知识，可能过时或有误。里程碑 M1 必须联网逐条复核并更新；复核不了的保持 `verifiedAt: null`，并写入 `DATA_AUDIT.md`。
3. **计算引擎必须是纯函数**（无 DOM、无 localStorage、无随机数），放在 `src/engine/`，100% 单元测试覆盖公式。
4. **公式、系数、默认值只能出现在 `src/data/` 和 `src/engine/`**，UI 层不得硬编码任何业务数字。
5. 遇到本文未覆盖的歧义：采用最保守、最贴近官方口径的选择，并记录到 `DECISIONS.md`（问题 / 选项 / 选择 / 理由）。
6. 每个里程碑结束必须运行 `npm run lint && npm run test && npm run build`，全部通过才进入下一个里程碑。
7. 不引入后端、不上传任何用户数据、不使用需要 API Key 的服务。运行时不得请求外部网络（数据在构建期抓取并落盘为 JSON）。

**交付物**：可部署的静态站点（`dist/`）、`README.md`、`DATA_AUDIT.md`、`DECISIONS.md`、测试报告。

---

## 1. 产品概述

### 1.1 用户与场景
- 对城市治理、环保、科普、教学感兴趣的普通用户、学生、教师、自媒体创作者。
- 想直观感受「一座城市每天产生多少垃圾、怎么处理、要花多少能源」，并把结果做成海报分享。

### 1.2 核心流程
```
选择范围(城市/国家/中国/世界) → 设定人口 → 调整成人/儿童/老人比例
→ 查看垃圾产生量(日/周/月/年) → 查看构成与处理路径
→ 调整处理方式（回收/厨余/焚烧/填埋…）→ 查看能耗、发电量、碳排放
→ 生成海报 → 导出 PNG
```

### 1.3 游戏化（P2，MVP 之后）
情景挑战 + 评分，见 §9 F10。

---

## 2. 范围与口径

### 2.1 范围内
- 居民**生活垃圾（Municipal Solid Waste, MSW 中的居民生活源）**的产生、收运、处理、能耗、碳排放。
- 四种尺度：`city` / `country` / `china` / `world`。
- 本地持久化、导入导出、海报导出。

### 2.2 范围外
工业固废、建筑垃圾、危险废物、医疗废物、电子废物专项、海洋塑料、后端/账号/社交功能。

### 2.3 口径说明（必须在 UI「口径说明」页写清）
| 概念 | 说明 |
|---|---|
| 产生量 vs 清运量 | 中国官方统计多为**清运量**（住建部《城乡建设统计年鉴》）；世界银行 What a Waste 2.0 为**产生量**估算。两者不同，模型以「产生量」为核心，并提供「收集覆盖率」转换到清运量。 |
| 年龄分组 | 默认 UN 口径：儿童 0–14，成人 15–64，老人 65+。中国模式可切换为 60+ 口径。 |
| 一个月 | 按 365/12 ≈ 30.42 天；一周 = 7 天；一年 = 365 天。 |
| 分类吨位 | 全部按**湿重**（as-collected wet weight）。 |
| 能耗 | 区分「直接消耗」「能量回收（发电）」「净值」「避免能耗（回收替代原生材料）」，**不得合并为一个数字掩盖**。 |

---

## 3. 技术栈（固定，不得更换）

| 项 | 选择 |
|---|---|
| 构建 | Vite + TypeScript（strict） |
| UI | React 18 + Tailwind CSS |
| 状态 | Zustand |
| 持久化 | IndexedDB（`idb-keyval`），关键设置镜像到 localStorage |
| 图表（仪表盘） | Recharts |
| 海报 | **原生 Canvas 2D 自绘**（不依赖 DOM 截图，保证跨浏览器一致） |
| 测试 | Vitest + fast-check（性质测试）+ Playwright（E2E 与海报截图） |
| 校验 | Zod（数据文件与导入文件校验） |
| 字体 | Noto Sans SC（SIL OFL，随包分发 woff2 子集） |
| 部署 | 纯静态，可放 GitHub Pages / Cloudflare Pages / 任意静态托管 |

---

## 4. 目录结构

```
waste-sim/
├─ README.md  DATA_AUDIT.md  DECISIONS.md
├─ scripts/
│  ├─ build-data.ts          # 构建期抓取并生成 src/data/generated/*.json
│  └─ verify-data.ts         # 校验 schema、占比和为1、来源完整
├─ src/
│  ├─ data/
│  │  ├─ schema.ts           # Zod schema + TS 类型
│  │  ├─ constants.ts        # 物理/排放常数（柴油热值、GWP 等，均带来源）
│  │  ├─ components.ts       # 垃圾组分：热值、DOC、可回收性、避免能耗
│  │  ├─ techDefaults.ts     # 各处理路径技术参数默认值与范围
│  │  └─ generated/          # regions.json cities.json countries.json …（由脚本生成并提交）
│  ├─ engine/
│  │  ├─ population.ts  generation.ts  composition.ts
│  │  ├─ treatment.ts  energy.ts  carbon.ts  infrastructure.ts
│  │  ├─ aggregate.ts        # 分段（城乡/收入组）聚合
│  │  ├─ validate.ts         # 约束校验（占比和、回收≤可回收组分等）
│  │  └─ index.ts            # simulate(scenario, dataset) => SimResult
│  ├─ store/                 # zustand + persistence + migrations
│  ├─ ui/                    # pages / components
│  ├─ poster/
│  │  ├─ layout.ts  theme.ts  draw.ts  export.ts
│  └─ i18n/                  # zh-CN（默认）、en
├─ tests/  e2e/
└─ package.json
```

---

## 5. 数据原则

1. **每个数据点**必须符合：
```ts
type Confidence = 'official' | 'peer_reviewed' | 'derived' | 'assumption';
interface DataPoint<T = number> {
  value: T;
  unit: string;
  year: number;               // 数据对应年份
  source: string;             // 机构 + 文献/报告名
  url?: string;
  confidence: Confidence;
  verifiedAt: string | null;  // ISO 日期；null = 尚未复核
  range?: [number, number];   // 低/高情景
  note?: string;
}
```
2. **三情景**：每个关键参数提供 `low / base / high`，结果以 base 为主，并在仪表盘与海报上显示区间。
3. **校准原则**：每个区域的模型总量必须能复现该区域官方/权威总量（容差见 §12）。
4. **数据获取**：`scripts/build-data.ts` 在构建期抓取（World Bank Open Data / What a Waste 2.0 数据集、UN WPP、国家统计局、住建部年鉴等），写入 `generated/*.json` 并提交。若沙箱网络受限，退化为手工录入 Top 30 国家并在 `DATA_AUDIT.md` 标记缺口。
5. UI 需有「数据来源」页：列出所有数据点、年份、来源、置信度、复核日期。

---

## 6. 数据模型

```ts
type AgeGroup = 'child' | 'adult' | 'elder';
type Category =
  | 'food' | 'garden' | 'paper' | 'plastic' | 'glass' | 'metal'
  | 'textile' | 'wood' | 'rubberLeather' | 'nappies' | 'other';
type Pathway =
  | 'recycling'        // 物质回收
  | 'biological'       // 堆肥 / 厌氧消化
  | 'incineration'     // 焚烧发电（WtE）
  | 'sanitaryLandfill' // 卫生填埋（含防渗、导气）
  | 'controlledDump'   // 简易/非卫生填埋
  | 'openDump'         // 露天倾倒
  | 'openBurning';     // 露天焚烧

type AgeShares = Record<AgeGroup, number>;       // 和为 1
type Composition = Record<Category, number>;     // 和为 1，湿重
type TreatmentMix = Record<Pathway, number>;     // 和为 1，占「已收集量」

interface RegionProfile {
  id: string;
  name: { zh: string; en: string };
  level: 'city' | 'country' | 'china' | 'world' | 'segment';
  population: DataPoint;
  ageShares: DataPoint<AgeShares>;
  wastePerCapita: DataPoint;                 // kg/人/天（该区域平均，作为校准基准）
  composition: DataPoint<Composition>;
  collectionCoverage: DataPoint;             // 0–1
  treatmentMix: DataPoint<TreatmentMix>;
  segments?: string[];                       // 子区域 id（中国：城镇/农村；世界：4 个收入组）
}

interface TechParams { /* 见 §7.6，每项均为 DataPoint 且带 range */ }

interface Scenario {
  schemaVersion: number;
  id: string; name: string; createdAt: string; updatedAt: string;
  regionId: string;
  overrides: {
    population?: number;
    ageShares?: AgeShares;
    ageFactors?: Record<AgeGroup, number>;     // 人均产生量相对系数
    wastePerCapitaScale?: number;              // 或直接覆盖 kg/人/天
    composition?: Composition;
    collectionCoverage?: number;
    treatmentMix?: TreatmentMix;
    tech?: Partial<TechParams>;
    ageDefinition?: 'un' | 'china60';
  };
  uncertaintyCase: 'low' | 'base' | 'high';
  horizonYear?: number;                         // P2：未来推演
}

interface SimResult {
  population: { total: number; byAge: Record<AgeGroup, number> };
  perCapita: Record<AgeGroup, number> & { average: number };      // kg/人/天
  generation: { day: number; week: number; month: number; year: number }; // 吨
  collected: { day: number; year: number };
  composition: Record<Category, number>;                          // 吨/天
  treatment: Record<Pathway, number>;                             // 吨/天
  uncollectedMismanaged: number;                                  // 吨/天
  residues: { bottomAsh: number; flyAsh: number };                // 吨/天
  energy: {
    consumedKWh: { collection: number; recycling: number; biological: number;
                   incineration: number; landfill: number; total: number };  // kWh/天
    recoveredKWh: { incineration: number; biogas: number; landfillGas: number; total: number };
    netKWh: number;                       // recovered - consumed（负值=净耗能）
    avoidedKWh: number;                   // 回收替代原生材料，单列
  };
  carbon: { tCO2e: { collection: number; incineration: number; landfill: number;
            openBurning: number; biological: number; total: number };
            avoidedByRecycling: number };
  infrastructure: { trucks: number; landfillM3PerDay: number; landfillAreaHaPerYear: number;
                    wtePlants: number; householdsPowered: number };
  range?: { low: Partial<SimResult>; high: Partial<SimResult> };
  warnings: string[];
}
```

---

## 7. 计算模型（引擎必须逐条实现并有单测）

### 7.1 人口与年龄
- 总人口 `P`，三组占比 `s_child + s_adult + s_elder = 1`。
- UI 联动：拖动一个滑块，其余两个按原比例等比补偿；支持「锁定」某一组。
- `byAge[k] = P · s_k`。

### 7.2 人均产生量（带校准）
- `g_base`：区域平均人均产生量（kg/人/天），来自区域数据，是校准锚点。
- 年龄相对系数 `f_k`，**默认值属模型假设（目前没有权威的分年龄人均垃圾统计）**：
  `f_adult = 1.00`，`f_child = 0.70`（含 0–3 岁尿布增量），`f_elder = 0.85`（消费与包装较少，含成人失禁用品）。
  所有系数 `confidence: "assumption"`，用户可调，UI 须显示「假设值」提示。
- 校准：设区域默认年龄占比为 `s0_k`，则
  `g_k = g_base · f_k / Σ_j (s0_j · f_j)`
- 总量：`G_day(吨) = P · Σ_k (s_k · g_k) / 1000`
- 性质：当 `s = s0` 且无覆盖时，`G_day = P · g_base / 1000`（精确相等，需测试）。
- 用户可直接覆盖 `g_base`（滑块范围 0.10–4.50 kg/人/天，对应世界银行报告的全球国家范围）。

### 7.3 时间聚合
`week = 7·day`，`month = 365/12·day`，`year = 365·day`。

### 7.4 垃圾构成
- `composition_c = G_day · share_c`（吨/天）。
- 构成与区域（收入水平）绑定；用户可调但须和为 1（UI 自动归一化并提示）。
- 儿童占比高时 `nappies` 占比可按「0–3 岁人口估算」微调（P2，默认关闭）。

### 7.5 收集与处理分流
- 已收集量 `C = G_day · κ`（κ=收集覆盖率）；未收集量 `G_day·(1-κ)` 记为「管理不善（露天倾倒/焚烧/流失）」，按区域比例计入 `openDump`/`openBurning`，并在海报中显式展示。
- 处理占比 `m_p`（和为 1，针对已收集量）：`treatment_p = C · m_p`。
- **一致性约束（validate.ts，违反则 `warnings` 并阻止导出）**：
  - `recycling` 吨位 ≤ 已收集量 × (纸+塑料+玻璃+金属+纺织 组分占比之和)
  - `biological` 吨位 ≤ 已收集量 × (厨余+园林 组分占比之和)
  - 回收存在分拣残渣（默认 10–25%，按材料），残渣进入焚烧/填埋，需计入质量守恒。
- 次生流：焚烧炉渣默认 20–25% 质量（进入填埋/建材利用），飞灰 3–5%（危废填埋）。
- **质量守恒测试**：`Σ treatment_p + 残渣调整 + 未收集量 = G_day`（容差 1e-9 相对误差）。

### 7.6 能源与碳
所有能量统一为 **kWh**（电）或折算为 kWh 热当量；柴油按 ≈ 10 kWh/L（35.8 MJ/L÷3.6，需复核）。

**(a) 收集运输**
`E_collect = C · L_diesel · 10`，`L_diesel` 默认 4 L/吨（范围 2–6，估算，需复核）。
`CO2e_collect = C · L_diesel · EF_diesel`，`EF_diesel ≈ 2.6–2.7 kg CO2/L`。

**(b) 焚烧发电（物理推导，不得写死每吨发电量）**
- 混合 LHV（湿基，MJ/kg）：`LHV = Σ_c share_c · LHV_c`（组分热值见 `components.ts`；玻璃、金属为 0）。
  合理性检查：中国典型入炉垃圾低位热值约 5–9 MJ/kg，欧美高收入地区约 8–11 MJ/kg，模型输出超出需在 `warnings` 提示。
- 毛发电量：`E_gross = LHV · 1000 / 3.6 · η`（kWh/吨），`η` 默认 0.22–0.28（基准 0.25）。
- 厂用电率默认 0.15–0.20；上网电量 `E_net = E_gross · (1 − selfUse)`。
- 校验：中国默认情景下上网电量约落在 250–450 kWh/吨（来源：行业报告，需复核）。
- 化石 CO2：`fossilC = Σ_c share_c · carbonContent_c · fossilFraction_c · 44/12`（塑料、合成纺织、橡胶为主）；生物源 CO2 单列、不计入净碳。
- 烟气处理、渗滤液等厂内耗能计入 `consumed.incineration`（默认含于厂用电率，避免重复计算）。

**(c) 填埋（IPCC 2006 Vol.5 一阶/稳态简化）**
- 甲烷产生量（吨 CH4/吨垃圾）：
  `CH4_gen = Σ_c share_c · DOC_c · DOCf · MCF · F · 16/12`
  - `DOC_c`（% 湿重，IPCC 2006 Vol.5 表 2.4，需复核）：食物≈15、园林≈20、纸≈40、木≈43、纺织≈24、尿布≈24、橡胶皮革≈39（其中化石碳部分另行处理）；塑料/玻璃/金属=0。
  - `DOCf` 默认 0.5；`F` 默认 0.5；`MCF`：卫生填埋 1.0，非卫生深填 0.8，浅填/简易 0.4，露天倾倒 0.4–0.6（取 IPCC 默认并复核）。
- 填埋气收集效率：带导气发电的卫生填埋默认 0.6（范围 0.3–0.8），其余 0；氧化率默认 0.1。
- `CH4_emit = CH4_gen · (1 − collectEff) · (1 − oxidation)`；折算 CO2e 用 IPCC AR6 GWP100（生物源 CH4=27.0），**GWP 版本须在 `constants.ts` 标注并可在设置切换 AR5(28)**。
- 若用于发电：`E_LFG = CH4_collected · 9.97 kWh/m³CH4 ÷ 0.7168 kg/m³ …`（换算务必在测试中用单位检查），发电效率默认 0.35。
- 运营能耗：默认 25 kWh/吨（范围 10–60，估算，需复核）。

**(d) 生物处理**
- 好氧堆肥：耗电默认 30 kWh/吨（范围 20–50）；产物为肥料；N2O/CH4 排放因子取 IPCC 默认。
- 厌氧消化：沼气产率默认 100 m³/吨湿厨余（范围 80–150），甲烷含量 0.6，发电效率 0.35；自耗电默认 80 kWh/吨。

**(e) 回收**
- 分拣耗电默认 30–80 kWh/吨（估算）。
- **避免能耗**（单列，不计入净能耗）：各材料 `avoidedMJperKg`（铝、钢、纸、PET/HDPE、玻璃），参考 US EPA WARM、已发表 LCA；每项附来源。

**(f) 露天焚烧 / 倾倒**
- 无能量回收；露天焚烧按 IPCC 废弃物露天燃烧排放因子计算 CO2/CH4/N2O；露天倾倒按 MCF 0.4–0.6 计算甲烷。

**(g) 汇总**
- `netKWh = recovered.total − consumed.total`，`avoidedKWh` 独立输出。
- `carbon.total = 各路径 CO2e 之和`；`avoidedByRecycling` 独立输出。

### 7.7 基础设施等价
- 垃圾车：`trucks = ceil(C / (truckCapacity · tripsPerDay))`，默认 9 吨/车、2 趟/天（可调）。
- 填埋库容：压实密度默认 0.9 t/m³（0.7–1.1）；`landfillM3PerDay = 填埋吨位 / 密度`；占地按平均堆高 30 m 估算（可调）。
- 焚烧厂：`wtePlants = ceil(年焚烧量 / (单厂额定 1000 t/d · 330 运行日))`。
- 供电户数：`householdsPowered = 年发电量(上网) / 户均年用电量`；户均用电量取目标区域最新统计（中国取国家统计局/中电联居民用电与户均人口推算，须标注来源与年份）。

### 7.8 分段聚合（中国 / 世界）
- **中国** = 城镇段 + 农村段，各段有独立 `population / g_base / composition / κ / treatmentMix`；城镇段以住建部统计校准，农村段以农业农村部/学术研究估算，标注置信度。
- **世界** = 4 个世界银行收入组（低收入、中低收入、中高收入、高收入）；每组独立参数。
- 国家级可选「城乡分段」（有数据时）。
- 顶层用户覆盖规则：人口 → 按比例缩放各段；年龄占比 → 对所有段统一覆盖；人均量 → 乘数作用于各段；处理占比覆盖 → 对所有段统一替换（UI 提示「统一覆盖会抹平地区差异」）。

### 7.9 未来推演（P2）
- 以年份为步长，`P(t)` 取 UN WPP 中位方案，`g_base(t)` 按收入增长弹性外推；全球校验：2050 年总量应落在 World Bank 预测（≈34 亿吨）与 UN GWMO 2024 预测（≈38 亿吨）区间附近（容差 ±15%）。

---

## 8. 种子数据（起点值，M1 必须联网复核）

> 图例：✅ 把握较高 ｜ ⚠️ 需复核（年份、口径或数值可能有误）

| # | 数据 | 种子值 | 来源 | 状态 |
|---|---|---|---|---|
| 1 | 全球生活垃圾产生量（2016） | ≈2.01 Gt/年；人均 0.74 kg/天（国家范围 0.11–4.54） | World Bank, *What a Waste 2.0* (2018) | ✅ |
| 2 | 全球 2050 预测 | ≈3.40 Gt/年 | 同上 | ✅ |
| 3 | 全球近年量 | 2023 年≈2.1 Gt；2050 年≈3.8 Gt；约 27 亿人无收集服务 | UNEP/ISWA, *Global Waste Management Outlook 2024* | ⚠️ |
| 4 | 全球构成（湿重） | 厨余+绿化 44% / 纸 17% / 塑料 12% / 玻璃 5% / 金属 4% / 其他 18% | *What a Waste 2.0* | ✅ |
| 5 | 全球处理方式（2016） | 露天倾倒 ≈33% / 填埋合计 ≈37%（其中带气体收集卫生填埋 ≈8%）/ 回收 ≈13.5% / 堆肥 ≈5.5% / 焚烧 ≈11% | 同上 | ⚠️ |
| 6 | 世界年龄结构 | 0–14 ≈25% / 15–64 ≈65% / 65+ ≈10% | UN WPP 2024 | ⚠️ |
| 7 | 中国年龄结构（七普 2020） | 0–14 17.95% / 15–59 63.35% / 60+ 18.70%（65+ 13.50%） | 国家统计局第七次人口普查 | ✅ |
| 8 | 中国最新人口与老龄化 | 2024 年末总人口≈14.08 亿；65+≈15.6%；60+≈22.0%；城镇化率≈67.0% | 国家统计局《2024 国民经济和社会发展统计公报》 | ⚠️ |
| 9 | 中国城市生活垃圾清运量 | 约 2.4–2.6 亿吨/年（2020–2022 年） | 住建部《中国城乡建设统计年鉴》 | ⚠️ |
| 10 | 中国无害化处理率 / 焚烧占比 | 城市无害化率≈99.9%；焚烧占无害化处理量已超过 65% 且逐年上升 | 同上 | ⚠️ |
| 11 | 柴油 | ≈35.8 MJ/L（≈10 kWh/L）；燃烧 ≈2.6–2.7 kg CO2/L | IPCC / DEFRA 排放因子 | ⚠️ |
| 12 | GWP100（IPCC AR6） | CH4 生物源 27.0，化石源 29.8；N2O 273 | IPCC AR6 WG1 Ch.7 | ✅ |
| 13 | 垃圾组分 DOC（%湿重） | 见 §7.6(c) | IPCC 2006 Vol.5 Table 2.4 | ⚠️ |
| 14 | 垃圾焚烧发电 | 由 LHV·η 推导；中国上网电量参考范围 250–450 kWh/吨 | 行业报告（需检索并引用） | ⚠️ |

**预设城市（至少 10 个，须补齐常住人口、人均或总量、处理结构及来源）**
中国：北京、上海、广州、深圳、成都、重庆、杭州、武汉、西安、一座中小城市（如某地级市）。
国际：东京、纽约、伦敦、新加坡、孟买、拉各斯、圣保罗、雅加达（均取城市官方/世界银行 City 数据；缺失则标注并降级为所属国家参数）。

**国家数据**：以 What a Waste 2.0 国家表为基础，补 UN WPP 人口与年龄结构；缺失国家回退到所属收入组并标注 `derived`。

---

## 9. 功能需求

优先级：P0 = MVP 必须；P1 = 重要；P2 = 增强。

| ID | 功能 | 优先级 | 验收标准 |
|---|---|---|---|
| F1 | **范围选择**：城市（预设+自定义）、国家（搜索）、全中国、全世界 | P0 | 切换范围后参数自动载入对应数据；自定义城市可输入人口并选择「参照国家/收入组」 |
| F2 | **人口与年龄结构**：人口输入（支持万/亿简写）、三联动滑块、锁定、中国 60+ 口径切换 | P0 | 三组占比始终和为 100%（误差<1e-9）；拖动流畅无抖动 |
| F3 | **人均产生量**：展示三类人群与平均 kg/人/天；可调年龄系数；可覆盖基准值；系数标注「假设」 | P0 | 默认配置下总量与官方锚点偏差在 §12 容差内 |
| F4 | **总量看板**：日/周/月/年（吨、万吨、亿吨自适应），低/基/高区间 | P0 | 周=7日，月=365/12日，年=365日（单测） |
| F5 | **构成**：环形图+表，可调并归一化 | P0 | 和为 100%，调整后下游结果同步 |
| F6 | **处理路径**：七种路径占比编辑器，含收集覆盖率；校验一致性 | P0 | 违反 §7.5 约束时显示明确错误并禁止导出 |
| F7 | **能源与碳**：消耗/回收/净值/避免能耗/碳排放拆分；基础设施等价 | P0 | 各分项加总与总数一致；单位与量级通过合理性检查 |
| F8 | **持久化**：自动保存当前场景；场景列表（新建/重命名/复制/删除/对比）；导入导出 JSON；清除全部数据 | P0 | 刷新页面状态不丢；导入文件经 Zod 校验；schema 有版本与迁移 |
| F9 | **海报导出**（见 §10）：PNG 下载、复制到剪贴板、2 种尺寸、2 种主题 | P0 | 导出文件字体正确、无截断、含数据来源与免责声明 |
| F10 | **情景挑战与评分**（见 9.1） | P2 | 至少 3 个关卡，评分公式可测 |
| F11 | **未来推演**到 2050 | P2 | 全球总量落入 §7.9 区间 |
| F12 | **多场景对比**：并排对比 2–3 个场景的关键指标 | P1 | 差异高亮 |
| F13 | **数据来源与口径说明页** | P0 | 列出所有数据点、年份、来源、置信度、复核日期 |
| F14 | **中英文切换** | P1 | 所有文案走 i18n，无硬编码中文/英文 |
| F15 | **无障碍与响应式**：键盘可操作滑块、对比度 ≥ 4.5:1、手机竖屏可用 | P1 | Lighthouse 无障碍 ≥ 90 |

### 9.1 游戏化设计（F10）
- **沙盒模式**：自由调参。
- **挑战模式**：给定城市与目标，如：
  1. 「上海：原生垃圾零填埋」——填埋占比降至 0，同时净能耗不为负。
  2. 「某低收入城市：收集覆盖率提升到 90% 并消除露天焚烧」。
  3. 「碳预算：全中国生活垃圾碳排放较基线下降 20%」。
- **评分**（0–100，需单测）：`score = 100 · (0.30·回收与生物处理率 + 0.25·无害化率 + 0.25·碳减排比例 + 0.20·净能量表现)`，各项先归一化到 [0,1]，参数写在 `src/data/game.ts`。
- 成就徽章存本地。

---

## 10. 海报规格

### 10.1 输出
- 尺寸 A：**1200×1800（2:3）**，导出倍率 2× → 2400×3600 PNG（默认）。
- 尺寸 B：**1080×1920（9:16）**（竖屏社交分享），布局自适应缩放。
- 主题：浅色 / 深色。
- 文件名：`wastesim_{范围}_{YYYYMMDD}.png`。
- 全部用 Canvas 2D 绘制；绘制前 `await document.fonts.ready`；文字自动换行/缩放，禁止溢出。

### 10.2 版面（2:3，单位 px）
| 区块 | y 范围 | 内容 |
|---|---|---|
| 头部 | 0–200 | 标题「{范围}生活垃圾模拟」、副标题（人口、年份、情景）、角标「模型估算」 |
| 主数据 | 200–520 | 超大数字：每日垃圾总量（吨/万吨）+ 人均 kg/天；一句话类比（≈多少辆垃圾车 / 多少个标准游泳池体积，类比需有计算依据） |
| 时间尺度 | 520–760 | 日/周/月/年四张卡片 |
| 人口结构 | 760–1000 | 儿童/成人/老人占比条 + 各自人均量 |
| 垃圾构成 | 1000–1250 | 环形图 + 图例 |
| 处理流向 | 1250–1500 | 桑基风格流向条：产生 → 收集/未收集 → 各处理路径 |
| 能源与碳 | 1500–1690 | 消耗 / 回收发电 / 净值 / 避免能耗 / CO2e；供电户数 |
| 页脚 | 1690–1800 | 数据来源（简写）、数据年份、生成日期、免责声明「基于公开统计与模型假设估算，非官方数据」、项目名 |

### 10.3 规则
- 数字格式：中文用「万/亿」，保留 3 位有效数字；有区间时同时显示（如 `3.1–3.6 万吨`）。
- 任一核心数据置信度为 `assumption` 时，该数据旁显示「估算」小标。
- 配色满足对比度；图表不依赖颜色单独传达信息（加纹理或标签）。
- 导出前运行 `validate()`，有 error 级 warning 则阻止并提示。
- 海报内**不得**出现任何用户未输入或模型未使用的数据。

---

## 11. 里程碑与任务清单

### M0 · 脚手架
- [x] Vite + React + TS(strict) + Tailwind + Vitest + Playwright + ESLint/Prettier
- [x] CI 脚本：`lint` `test` `build` `e2e`
- [x] 目录结构按 §4 创建
**验收**：`npm run build` 成功，空白页可运行。

### M1 · 数据层
- [x] `schema.ts`（Zod）与 `DataPoint` 类型
- [x] `constants.ts`、`components.ts`、`techDefaults.ts`：全部带来源
- [x] `scripts/build-data.ts`：抓取并生成 `regions / countries / cities / china / world` JSON
- [x] 联网复核 §8 全部种子数据；更新数值与年份；生成 `DATA_AUDIT.md`（逐条：旧值→新值、来源、链接、日期）
- [x] `verify-data.ts`：占比和=1、来源非空、年份合理、范围包含基准值
**验收**：`npm run verify-data` 通过；`verifiedAt` 为 null 的数据点比例列入报告。

### M2 · 计算引擎
- [x] `population / generation / composition`（§7.1–7.4）
- [x] `treatment / validate`（§7.5）
- [x] `energy / carbon / infrastructure`（§7.6–7.7）
- [x] `aggregate`（§7.8）与 `simulate()`
- [x] 三情景（low/base/high）
**验收**：§12 全部单测与性质测试通过；覆盖率 ≥ 95%。

### M3 · 人口与产生量界面
- [x] 范围选择器（F1）
- [x] 人口输入与三联动年龄滑块（F2）
- [x] 人均量与年龄系数面板（F3）
**验收**：E2E：改变年龄比例，总量实时变化且与引擎一致。

### M4 · 结果仪表盘
- [x] 日/周/月/年看板（F4）与区间显示
- [x] 构成环形图与编辑（F5）
**验收**：数字格式化单测（万/亿/有效数字）通过。

### M5 · 处理、能源与碳
- [x] 处理路径编辑器与一致性校验（F6）
- [x] 能源/碳拆分图、基础设施等价（F7）
- [x] 技术参数高级面板（可展开，带范围与来源提示）
**验收**：质量守恒、能量拆分加总等测试通过；校验失败有明确提示。

### M6 · 四种尺度
- [x] 城市预设与自定义城市
- [x] 国家搜索与加载
- [x] 中国（城乡分段）与世界（收入组分段）聚合
- [x] 顶层覆盖规则（§7.8）
**验收**：中国与世界默认场景达到 §12 的锚点容差。

### M7 · 持久化
- [x] IndexedDB 存储、自动保存（防抖）、场景管理
- [x] 导入导出（Zod 校验）、schema 迁移框架、配额不足处理
- [x] 「清除全部数据」二次确认
**验收**：刷新/重开浏览器状态保持；导入非法文件给出可读错误。

### M8 · 海报
- [x] `layout.ts / theme.ts / draw.ts` 按 §10
- [x] 字体子集加载、文本测量与自动缩放
- [x] `export.ts`：toBlob 下载、剪贴板复制、2 倍率
- [x] 预览组件（所见即所得）
- [x] Playwright 截图基线测试（3 个范围 × 2 主题）
**验收**：长城市名/大数字不溢出；PNG 尺寸正确；页脚信息完整。

### M9 · 对比与来源页（P1）
- [x] 场景对比（F12）；数据来源页与口径页（F13）
- [x] i18n（F14）；无障碍与响应式（F15）

### M10 · 游戏化与未来推演（P2）
- [x] 挑战关卡与评分（F10）
- [x] 2050 推演（F11）

### M11 · 发布
- [x] README（运行、数据更新方法、隐私说明）
- [x] 静态部署配置；性能（首屏 < 200 KB gz，不含字体）
- [x] 最终 `DATA_AUDIT.md`、`DECISIONS.md`

---

## 12. 测试与验收

### 12.1 单元与性质测试（必须）
| 测试 | 断言 |
|---|---|
| 占比归一 | 任意操作后年龄占比、构成、处理占比之和 = 1（fast-check，容差 1e-9） |
| 校准恒等 | `s = s0` 时 `G_day = P·g_base/1000` |
| 单调性 | 提高人口 → 总量严格上升；提高 `g_base` → 总量上升 |
| 年龄敏感 | 当 `f_elder < 加权平均系数` 时，提高老人占比（降低成人占比）总量下降 |
| 时间聚合 | week=7·day；month=365/12·day；year=365·day |
| 质量守恒 | 各处理路径 + 残渣调整 + 未收集 = 产生量 |
| 约束校验 | 回收吨位超过可回收组分时必须报错 |
| 能量拆分 | `total = Σ分项`；`net = recovered − consumed`；`avoided` 不计入 net |
| 单位检查 | 沼气/甲烷/柴油换算各有独立单测（手算对照） |
| 焚烧发电 | 玻璃/金属占比提高 → 单位发电量下降；LHV=0 → 发电=0 |
| 填埋 | 仅含塑料/金属/玻璃的垃圾 CH4≈0 |

### 12.2 锚点回归（金标准，容差基于数据年份与口径）
| 场景 | 断言 |
|---|---|
| 世界默认 | 年产生量与 UN GWMO 2024 的 2023 年估计（≈2.1 Gt）偏差 ≤ ±15% |
| 世界（2016 数据年） | 与 World Bank 2.01 Gt 偏差 ≤ ±10% |
| 中国城镇默认 | 折算清运量与住建部最近年份偏差 ≤ ±15% |
| 上海 / 北京 | 日处理量与市级官方公布量级一致（±20%，数据来源在测试注释中给出） |
| 中国焚烧发电 | 默认上网电量 250–450 kWh/吨 |
| 全球 2050 | 落入 World Bank 与 UN GWMO 预测区间 ±15%（P2） |

> 偏差超出容差：不得为通过测试而偷偷改系数，须回到 `DATA_AUDIT.md` 说明原因，或在 `DECISIONS.md` 记录口径差异。

### 12.3 E2E（Playwright）
1. 选择「上海」→ 修改人口与年龄比例 → 刷新页面 → 状态保持。
2. 新建/复制/删除场景；导出 JSON → 清除数据 → 导入恢复。
3. 设置非法处理占比 → 看到错误且无法导出海报。
4. 切换世界 / 中国 → 导出海报 → 校验图片尺寸与关键像素区域非空。
5. 断网状态下全部功能可用（除外部链接）。

### 12.4 非功能
- 引擎单次 `simulate()` < 20 ms（世界尺度含分段）。
- 无运行时外部请求（用 Playwright 拦截网络验证）。
- 浏览器：近两个主要版本的 Chrome / Edge / Safari / Firefox，iOS Safari 海报导出正常。
- 隐私：无埋点、无第三方脚本；README 明示数据仅存本地。

---

## 13. 持久化细节

- IndexedDB 库名 `wastesim`，对象：`settings`、`scenarios`、`posterThumbs`（Blob）。
- 导出文件：`{ app: "wastesim", schemaVersion, exportedAt, scenarios[], settings }`。
- 迁移：`migrations/{n}.ts`，按版本顺序执行；失败时保留原数据并提示。
- 存储失败（配额/隐私模式）：降级为内存并显示非阻塞提示。

---

## 14. 风险与待决问题

| 风险 / 问题 | 处理 |
|---|---|
| 分年龄人均垃圾量缺乏权威统计 | 默认系数为明确假设，可调，UI 与海报标注；README 说明无官方数据 |
| 各国统计口径不一、年份不同 | 每个数据点带年份与口径；UI 提示；不同年份混用时在海报页脚列明 |
| 中国农村、非正规回收（拾荒）难以量化 | 作为带范围的估算项，置信度标 `assumption`，在口径页披露 |
| 能耗/碳参数来源分散 | 全部集中于 `techDefaults.ts`，附范围与来源；高级面板可调 |
| 海报字体授权 | 仅使用 SIL OFL 字体（Noto Sans SC） |
| 沙箱无法联网抓数 | 手工录入 Top 30 国家 + 全部预设城市，缺口写入 `DATA_AUDIT.md` |
| 数据随时间更新 | `build-data.ts` 可重复执行；README 写明更新流程 |

---

## 15. 启动提示词（可直接复制给执行 AI）

```
请阅读并严格执行仓库中的 waste-sim-PRD.md。
要求：
1. 先通读全文，列出你对 §0 铁律与 §7 公式的理解，并指出你发现的任何矛盾或缺漏（写入 DECISIONS.md）。
2. 从 M0 开始，按里程碑顺序实现；每个任务完成后勾选 [x]，每个里程碑结束运行 lint/test/build 并汇报结果。
3. M1 阶段必须联网复核 §8 的所有种子数据，禁止沿用未验证数值；查不到的标记为 assumption 并在 DATA_AUDIT.md 说明。
4. 业务数字只能存在于 src/data 与 src/engine；任何偏离 PRD 的决定都要记录理由。
5. 全部完成后输出：功能验收清单、测试报告、数据缺口清单、已知限制。
```
