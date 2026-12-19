# WasteSim · 城市循环行动

在城市、国家、中国与世界四个尺度模拟生活垃圾。可以在沙盒调整人口、年龄、垃圾构成与分流策略，也可以挑战上海零填埋、拉各斯收运覆盖率和中国碳预算三个任务。

## 海报示例

上海默认情景每天产生约 3.46 万吨生活垃圾，约等重于 3.30 亿个汉堡。新版海报把收运人班和焚烧厂定员分开呈现，计算依据可在海报预览中展开查看。支持两种尺寸、深浅主题、PNG 下载和剪贴板复制。[换算口径与数据来源](DATA_AUDIT.md#海报类比)

![上海默认场景的浅色海报，展示汉堡等重、收运人班和焚烧厂定员](e2e/poster.spec.ts-snapshots/city-light-chromium.png)

## 本地运行

需要 Node.js 22 和 npm。Windows PowerShell 如禁用 npm 的脚本入口，可使用 `npm.cmd`。

```sh
npm ci
npm run dev
```

预览生产构建时运行：

```sh
npm run build
npm run preview
```

首次在 HTTPS 或 localhost 打开生产站点后，等待浏览器完成缓存即可离线重开、切换范围和导出。开发服务跳过离线缓存。

## 发布到 GitHub Pages

1. 将项目源码推送到 GitHub 仓库。在仓库的 **Settings → Pages → Build and deployment** 中，将 **Source** 选为 **GitHub Actions**。 [GitHub Pages 配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
2. 在 **Actions → Deploy to GitHub Pages → Run workflow** 选仓库默认分支运行首次发布。此后推送到默认分支也会自动发布。 [发布工作流](.github/workflows/pages.yml)
3. 发布完成后，从工作流的 `github-pages` 环境或 **Settings → Pages** 打开实际站点地址。

工作流先运行数据校验、lint、单测和生产构建，再将 `dist/` 上传为 Pages 产物。Vite 使用相对路径，支持用户站点根目录和仓库项目站点子目录。Cloudflare Pages 等静态托管也可使用 `npm run build`，输出目录为 `dist`。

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
