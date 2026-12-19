# WasteSim 数据审计

复核日期为 2026-12-19。可复核的来源与模型选项分别保留。统计口径有居民源、广义市政固废、清运和无害化处理之分。国际来源往往含商业或公共服务废物，界面和海报应显示该代理口径。

## §8 逐条复核

| # | 原种子 → 复核结论与采用值 | 来源 |
| --- | --- | --- |
| 1 | 2016 年 2.01 Gt、0.74 kg/人日、0.11–4.54 → 保留。模型点与历史分段对照，报告人均四舍五入有独立口径。 | [World Bank What a Waste 2.0 第 2 章](https://openknowledge.worldbank.org/bitstream/handle/10986/30317/9781464813290.pdf#page=37) |
| 2 | 2050 年约 3.40 Gt → 保留，标为 World Bank 基准情景的预测量。 | [World Bank What a Waste 2.0 第 2 章](https://openknowledge.worldbank.org/bitstream/handle/10986/30317/9781464813290.pdf#page=37) |
| 3 | 2023 年 2.1 Gt、2050 年 3.8 Gt、27 亿无收集 → 发布页确认前两项。报告执行摘要用 2020 作模型基线。采用发布页的 2023 锚点，保留年份冲突注记。无收集服务人数缺单一参照年，登记报告年；它不等同于吨位覆盖率。 | [UNEP 发布页](https://www.unep.org/en/publications/report/global-waste-management-outlook-2024)，[ISWA 执行摘要](https://www.iswa.org/wp-content/uploads/2024/07/ISWA-UNEP-GWMO2024-Exec-Summary-A4.pdf#page=4)，[报告第 23 页](https://library.sprep.org/sites/default/files/2024-04/global_waste_management_outlook_2024.pdf#page=23) |
| 4 | 44/17/12/5/4/18% → 前五项保留；原 18% 拆为木材 2%、橡胶皮革 2%、其余 14%。未单列的园林与厨余合并，尿布及纺织仍可能在其他类。 | [World Bank 图 2.8–2.9](https://openknowledge.worldbank.org/bitstream/handle/10986/30317/9781464813290.pdf#page=49) |
| 5 | 倾倒约 33%、填埋约 37%、其中带集气约 8% → 33%、36.7%、7.7%。其余核对回收 13.5%、堆肥 5.5%、焚烧 11%、其他不足 1%。来源分母是报告废物去向，模型根据收集覆盖与未收集量重算收集路径。 | [World Bank 图 2.12–2.13](https://openknowledge.worldbank.org/bitstream/handle/10986/30317/9781464813290.pdf#page=54) |
| 6 | 25/65/10% → WPP 2024 修订版的 2024 年中位预测，约 24.71/65.08/10.21%。当前世界情景与 UNEP 发布页年份对齐，使用 2023 年的年龄组人口计算。 | [UN DESA WPP](https://population.un.org/wpp/)，[年序列与年龄组](https://ourworldindata.org/grapher/population-by-age-group-with-projections) |
| 7 | 2020 七普 17.95/63.35/18.70%，65+ 13.50% → 全部保留。65+ 口径成人份额由其余两组推导。 | [国家统计局 七普第五号公报](https://www.stats.gov.cn/sj/zxfb/202302/t20230203_1901085.html?xxgkhide=1) |
| 8 | 2024 粗略数 → 官方 140828 万人、60+ 22.0%、65+ 15.6%、城镇化 67.00%。默认更新为 2025 年末 140489 万人、城镇 95380 万、乡村 45109 万，分龄使用同年 1% 抽样调查的 0–14 岁、60+、65+ 口径。 | [2024 统计公报](https://www.stats.gov.cn/sj/zxfb/202502/t20250228_1958817.html)，[2025 统计公报](https://www.stats.gov.cn/sj/zxfbhjd/202602/t20260228_1962662.html)，[2025 人口抽样](https://www.stats.gov.cn/sj/zxfbhjd/202605/t20260522_1963788.html) |
| 9 | 2020–2022 年约 2.4–2.6 亿吨 → 分别约 2.351、2.487、2.444 亿吨。默认锚点改为 2025 年鉴转录 2.625422 亿吨；生态环境部公报发布时的相关口径会有小幅差异。 | [住建部年鉴目录](https://www.mohurd.gov.cn/gongkai/fdzdgknr/sjfb/tjxx/jstjnj/index.html)，[历年转录](https://www.chinairn.com/qgndsj/moref12f8.shtml)，[2025 年鉴转录](https://scl.hbzhan.com/news/202394.html) |
| 10 | 约 99.9%、焚烧超过 65% → 2020 年焚烧约 62%；2022 年约 80%；2025 年转录的处理量约 2.625193 亿吨，占清运约 99.99%，焚烧占处理约 86.29%。无害化处理率和收运率分别处理。 | [2020 统计简报](https://www.cecc-china.org/index/other/detail.html?id=26333)，[2022 年综述](https://www.engineering.org.cn/sscae/CN/1160105941255381798)，[2025 年转录](https://scl.hbzhan.com/news/202394.html) |
| 11 | 35.8 MJ/L、2.6–2.7 kg CO₂/L → 美国能源部 128488 Btu/美制加仑，折合约 35.81 MJ/L；英国 DUKES 柴油 2.628 kg CO₂/L。柴油消耗 4 L/t 保留为可调 assumption。 | [AFDC](https://afdc.energy.gov/fuels/equivalency-methodology)，[DUKES 2024 附录](https://assets.publishing.service.gov.uk/media/6846b54c5e9253957280613d/DUKES_2024_Annexes_A-J.pdf#page=12) |
| 12 | CH₄ 27.0/29.8 和 N₂O 273 → 保留，明示 AR6 GWP100。AR5 使用 CH₄ 28/30、N₂O 265。 | [IPCC AR6 WGI 表 7.15](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-7/)，[IPCC AR5 WGI 第 8 章](https://www.ipcc.ch/site/assets/uploads/2018/02/WG1AR5_Chapter08_FINAL.pdf) |
| 13 | 食物 15、园林 20、纸 40、木 43、纺织和尿布 24% → 保留湿基。橡胶和皮革表内括号标示的 39% 为难降解，按脚注从模型甲烷的 DOC 中排除，保留其碳含量计算。塑料、玻璃和金属的 DOC 为零。 | [IPCC 2006 表 2.4 与注 5](https://archive.ipcc-nggip.iges.or.jp/public/2006gl/pdf/5_Volume5/V5_2_Ch2_Waste_Data.pdf#page=14)，[第 3 章 MCF](https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol5.html) |
| 14 | 250–450 kWh/吨 → 保留为 PRD 验收参考区间，未核实它是全国统计区间。9 家上市公司的 2024 年中样本均值为 316.03 kWh/吨；历史炉型和个别公司超出范围。模型值用湿基低位热值及电效率推导，分项 LHV 与效率作为 assumption。 | [样本源](https://www.vzkoo.com/read/2025052895d25e5b7e6dd583c483e3c6.html)，[中国产业发展促进会生物质能产业分会](https://beipa.org.cn/2032.html)，[历史炉型能效对比](https://ishare.ifeng.com/c/s/7mhHvAsG0iO) |

## 模型参数与地区缺口

- IPCC 露天焚烧使用湿重 CH₄、干重 N₂O 和单独的化石碳氧化因子。堆肥和厌氧发酵使用 IPCC 的工艺因子。 [IPCC EFDB](https://www.ipcc-nggip.iges.or.jp/efdb/find_ef.php?ipcc_code=4.c.2&ipcc_level=2)，[IPCC 2006 废物卷](https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol5.html)
- 回收替代使用美国产品结构的 WARM 因子。塑料在模拟中用 PET 代理，金属用钢代理，因实际铝/钢及塑料树脂份额缺失。纺织品未加入未证实的统一避免因子。 [US EPA WARM v16](https://www.epa.gov/system/files/documents/2024-01/warm_management_practices_v16_dec.pdf)
- 分龄产生系数、分拣残渣去向、垃圾车参数、收运及处理耗能、湿基组分 LHV、焚烧灰分及沼气工程参数为可调假设。组分 LHV 的敏感性参考已发表的区域研究。 [天津市 LCA](https://stxb.ijournals.cn/stxb/article/html/stxb201508231759)，[北京市朝阳区组分研究](https://files.sciengine.com/pdfs/1673-9108/FB4DA22361AB4F72A66E257B5E6CBAA8.pdf)
- 中国城市清运量是城镇段的校准代理，城市行政统计范围与城镇常住人口统计范围有差别。农村采用较旧的全国估算人均量及显式假设的收运和处理份额。其他处理暂映射为生物处理。中国户均用电按城乡居民生活用电与家庭户数推算。 [世界银行农村诊断](https://openknowledge.worldbank.org/bitstreams/0f2590e4-0fdb-5f6f-997a-0d736e6cfaaf/download#page=13)，[国家能源局](https://www.nea.gov.cn/20260121/715f79826488476a9162da7c8bd77c80/c.html)，[国家统计局](https://www.stats.gov.cn/sj/zxfbhjd/202605/t20260522_1963788.html)
- 中国城市中，北京和广州的路径采用处理能力代理，杭州采用披露回收利用率与余量代理，重庆的未明确分项用代理补足。成都使用公开转载公报锚点及不同年份人口，武汉、西安、雅安路径引用所属模型区域。上海、深圳有分项处置依据，已按可处理组分做模型调整。见 `cities.json` 的各字段链接及注记。
- 国际城市中，伦敦、孟买、拉各斯、圣保罗、雅加达使用可找到的 World Bank 城市行。纽约、东京和新加坡有人口来源，缺乏与模型口径一致的城市级废物流分项时使用所属国家参数。拉各斯的城市行无可用路径分项。
- World Bank 旧国家/城市表由公开归档镜像取得，行内多数观测年份缺失。镜像复核到的数值保存报告参考年，使用 `assumption` / `verifiedAt: null`，避免把报告年当观测年份。无值字段回退到同收入组或同国参数，溯源注记保留原置信度，可信公开代理标为 `derived`。人口和分龄由 WPP 经 OWID 导出。 [World Bank 数据目录](https://datacatalog.worldbank.org/search/dataset/0039597/what-a-waste-global-database)，[旧版表公开归档](https://github.com/envirodatascience/final-project-trashpandas)，[WPP 时间序列](https://ourworldindata.org/grapher/population-by-age-group-with-projections)
- 缺少可比较的户均用电时不计算供电户数。组分未公开拆分时以已记录的大类代理。分段的 World Bank 历史收入分类与人口数据收入分类不一定相同，人口按比例对齐世界总人口，吨位按历史收入组份额分配到当年锚点。

## M1 校验

生成 246 个区域、国家和城市档案，其中 215 个国家或地区、18 个预设城市。按核验脚本口径，2,344 个数据点中有 710 个未复核（30.29%）。此计数按使用位置统计，包含同一代理在多地区中的应用及模型参数。

## 发布数据复验

补齐 WPP 年度人口中位序列，并登记任务与未来推演参数后，校验计数为 731/8,487 未复核（8.61%），区域档案仍为 246 个。比例下降主要来自增加已核对的人口序列，旧地区观测和工艺假设的缺口仍在。城市预测套用所属国家 WPP 相对增长，中国城乡套用国家人口增长率。收入增速及其废弃物弹性为显式情景假设，2050 的基准预测约 31.72 亿吨，低高分别约 21.24 与 56.73 亿吨，报告预测区间用于基准验收。

## 海报类比

- 汉堡的参考重量为每个 105 克。用每日产生的垃圾湿重除以这份重量，得到等重的汉堡数量。 [麦当劳法国 2024 菜单](https://eu-assets.contentstack.com/v3/assets/blt5004e64d3579c43f/blt0ac3dcc958094077/67c7266bd21651e550ce41d3/Guide_Offre_McDo_2024_Complet-Accessible-072024_%281%29.pdf#page=29)
- 清运按模型车数乘两人一班。两人班组参考手工清运案例，应用到所有地区时标为假设。一个人班对应一人工作一班。 [哈利法克斯环卫报告附录 D](https://cdn.halifax.ca/sites/default/files/documents/city-hall/regional-council/200623rc61.pdf#page=20)
- 焚烧厂定员按实际年入炉量比例折算。参考唐山丰润项目，日处理能力 1,000 吨，年生产 333 天，项目定员 70 人。该等价量使用单个项目作参照，范围限于焚烧。 [丰润项目环评](https://znjjhj.com/ueditor/php/upload/file/20220824/1661337367442773.pdf#page=148)
- 新增类比后，校验计数为 732/8,492 未复核（8.62%）。新增的未复核项为应用于各地区的清运班组假设。

