# 小豆条资讯台

**小豆条资讯台：一屏看完今天的 AI 与金融信号 —— 看完再拖成你想要的顺序。**

*info board by xdoutiao*

English | [简体中文](./README.zh-CN.md) | [日本語](./README.ja-JP.md)

![小豆条资讯台 深色主题的 AI 看板](./docs/screenshots/ai-board-dark.png)

小豆条资讯台 把几十个实时信源汇聚成一张网格，**一个信源一块卡片，一块卡片一种颜色**。早上不再逐个打开十几个聚合站点，而是一页看完今天真正发生变化的内容 —— 已按 **你自己的标签** 归类，已裁到最新条目，已排成适合你屏幕的网格。

它是一个「先读」的界面，不是信息瀑布：目标是**一分钟扫完一天**，而不是无限往下翻。

## 功能特性

- **多信源聚合** —— 后端抓取并缓存几十个 AI、金融与综合信源，看板秒开，不用每次访问都去撞站点。
- **每源最新 10 条** —— 每块卡片只保留该源最新的 10 条（`SOURCE_ITEM_LIMIT`），卡片是源摘要而不是信息流倾倒。
- **每源单色相配色** —— 每个源按 id 派生一种稳定颜色，读名字之前就能先认出是哪块。
- **拖拽排序** —— 抓住卡片上的手柄即可拖动，顺序保存在本地，也可以跨看板拖拽；顶栏的标签胶囊同样可以拖动排序。
- **auto-fill 自适应网格** —— 列数跟随容器宽度（`auto-fill`，最小列宽 276px）：1280px 下 4 列，窄屏自动降列，窗口缩小时自动增列。
- **日夜双主题** —— 完整第二套配色，夜里可读，顶栏一键切换。
- **自定义标签导航** —— 顶栏是你自己的标签胶囊，可拖动排序；其余入口收进 **更多**。
- **收藏即上看板** —— 星标是「是否上这个看板」的总开关：只有收藏过的源才会出现在它所属的标签看板上，取消收藏立刻下架。
- **添加与管理信源** —— 在 **更多** 弹窗里搜索信源、把它归入某个标签（归入即自动收藏），或收藏 / 取消收藏任意一个源。
- **单源与整板刷新** —— 可以只刷新一块卡片，也可以刷新整个看板，刷新过程有进度提示。
- **窄屏可用** —— 手机上收成单列，可读不糊。

## 截图

| 小豆条资讯台 · AI | 小豆条资讯台 · 金融 |
| :---: | :---: |
| ![小豆条资讯台 · AI（深色）](./docs/screenshots/ai-board-dark.png) | ![小豆条资讯台 · 金融（深色）](./docs/screenshots/finance-board-dark.png) |

| 小豆条资讯台 · 其他 | 信源管理 |
| :---: | :---: |
| ![小豆条资讯台 · 其他（深色）](./docs/screenshots/other-board-dark.png) | ![信源管理（深色）](./docs/screenshots/source-manager-dark.png) |

| 浅色主题 | 移动端 |
| :---: | :---: |
| ![小豆条资讯台 · AI（浅色）](./docs/screenshots/ai-board-light.png) | ![移动端 小豆条资讯台 · AI](./docs/screenshots/ai-board-mobile-dark.png) |

<details>
<summary>更多截图</summary>

| 小豆条资讯台 · 金融（浅色） | 小豆条资讯台 · 其他（浅色） |
| :---: | :---: |
| ![小豆条资讯台 · 金融（浅色）](./docs/screenshots/finance-board-light.png) | ![小豆条资讯台 · 其他（浅色）](./docs/screenshots/other-board-light.png) |

| 信源管理（浅色） | 加载状态 |
| :---: | :---: |
| ![信源管理（浅色）](./docs/screenshots/source-manager-light.png) | ![加载状态](./docs/screenshots/ai-board-loading-dark.png) |

</details>

## 快速开始

**环境要求：** Node.js 24。内置的 `better-sqlite3` 为 Node 24 ABI 提供预编译包；更高的主版本需要从源码编译原生模块。

```bash
npm install
npm run dev
```

然后打开 **http://localhost:5173/**。

`npm run dev` 不只是 `vite dev`，它会先跑 `presource` 脚本：

```json
"dev": "npm run presource && cross-env NODE_OPTIONS=--use-env-proxy vite dev"
```

`presource`（`tsx ./scripts/favicon.ts && tsx ./scripts/source.ts`）会抓取信源元数据、重新生成 `shared/sources.json` 与 `shared/updated-sources.ts`，并写出站点图标 —— 也就是说每次启动开发服务都会从最新信源表重建源清单。随后开发服务器在 **5173** 端口提供页面。

仓库同时提供 `pnpm-lock.yaml`，`pnpm install && pnpm dev` 同样可用。

> 开发脚本设置了 `--use-env-proxy`，因此 `HTTP_PROXY` / `HTTPS_PROXY` 会生效。某个源在受限网络下超时，通常是网络原因而不是代码问题。

### 可选环境变量文件

需要缓存、GitHub 登录或数据库时，把 `example.env.server` 复制为 `.env.server`：

```bash
cp example.env.server .env.server
```

不填凭据也能正常用 —— 只是登录与缓存被关闭。

## 管理信源

**在界面里：** 打开 **更多** → 搜索信源 → 勾选标签（勾选即自动收藏，源会直接出现在那个看板上），或点星标收藏 / 取消收藏任意一个源。偏好保存在浏览器本地。

**在代码里：** 一个源分两半 —— 元数据在 `shared/pre-sources.ts`，抓取逻辑在 `server/sources/<id>.ts`。完整说明见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 构建与部署

```bash
npm run build
```

静态产物在 `dist/output/public`，服务端产物在 `dist/output/server`。

- **Docker：** `docker compose up`（见 `docker-compose.yml`）。
- **Cloudflare Pages：** 构建命令 `npm run build`，输出目录 `dist/output/public`；把 `example.wrangler.toml` 复制为 `wrangler.toml` 并填入 D1 数据库 id。

## 路线图

- 定时预热缓存，打开看板时内容已经是新的。
- 在抓取到的条目上叠加一层 AI 处理。

## 致谢

小豆条资讯台 基于 [**newsnext/newsnow**](https://github.com/newsnext/newsnow)（**ourongxing** 的优雅新闻阅读器）开发，沿用其 MIT 协议。上游 MIT 原文与原版权声明完整保留在 [LICENSE](./LICENSE)，本仓库的改动由 [**doudoutiao**](https://github.com/doudoutiao) 做出。

本仓库以 `doudoutiao/newsnow-xdoutiao` 的名字独立发布，不是上游项目的 fork。

## License

[MIT](./LICENSE) —— 原版权 © 2024 ourongxing 保留；改动 © 2026 doudoutiao。

## 本地化

- **English** — [README.md](./README.md)（主入口）
- **简体中文** —— 本文件
- **日本語** —— [README.ja-JP.md](./README.ja-JP.md)（指向英文版 README）
