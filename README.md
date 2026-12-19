# WasteSim · 城市循环行动

在城市、国家、中国与世界四个尺度模拟生活垃圾。沙盒支持人口、年龄、垃圾构成与分流参数，三个任务提供评分与本地徽章，结果可导出为 PNG 海报。

## 运行

需要 Node.js 22 和 npm。Windows PowerShell 如禁用 npm 的脚本入口，可使用 `npm.cmd`。

```sh
npm ci
npm run dev
npm run build
npm run preview
```

生产输出为 `dist/`。部署到任意 HTTPS 静态站的根目录或子目录，Vite 使用相对资源路径。GitHub Pages 可选择 **GitHub Actions** 作为来源并手动运行发布工作流。Cloudflare Pages 的构建命令为 `npm run build`、产物目录为 `dist`。首次在线打开后，浏览器完成离线缓存即可在同一地址断网重开与导出。开发服务不注册离线缓存。

## 数据更新与检查

```sh
npm run build-data
npm run verify-data
npm run lint
npm run test
npm run test:coverage -- --coverage.include=src/engine/**
npm run build
npx playwright install chromium
npm run e2e
```

`build-data` 下载 World Bank 旧版公开归档和 UN WPP 经 OWID 发布的年龄序列。逐条核实新的统计年鉴和地方公告后，更新 `src/data/observations.ts`、`DATA_AUDIT.md` 及相关来源字段。使用 `npm run build-data -- --cached` 可用已下载的快照重建。应用构建直接消费仓库中的已生成 JSON。更新涉及图表的来源和数值时，同时检查海报视觉基线。Windows 可用环境变量 `WASTESIM_BROWSER_CHANNEL=msedge` 或 `chrome` 选择已安装浏览器。

[数据审计](DATA_AUDIT.md)　[实施决策](DECISIONS.md)　[测试报告](TEST_REPORT.md)　[功能验收](ACCEPTANCE.md)

## 隐私、口径与许可

场景、设置和徽章仅保存在浏览器 IndexedDB，语言等偏好镜像到 localStorage。程序无账号、后端、埋点或第三方脚本。JSON 和 PNG 在本设备生成，只有主动打开来源链接才会访问原始网站。剪贴板复制取决于浏览器和安全上下文权限，PNG 下载也可用。

居民生活垃圾模型借用市政固废或清运统计作为地区代理。分龄产生系数、部分地区的处理路径和工程系数是估算。区间用于展示敏感性，具体数据年份及口径请看来源页。海报字体为自行托管的 Noto Sans SC，许可证见 [SIL OFL](public/fonts/OFL-Noto-Sans-SC.txt)。

