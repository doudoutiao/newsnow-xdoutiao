# 小豆条资讯台

> 按标签组织、按需取数的个人资讯看板：只拉你当前这一屏要看的源，一屏看完今天真正变化的信号。

**info board by xdoutiao** · [English](./README.md) · MIT License

<img src="./docs/screenshots/brand-topbar-dark.png" alt="顶栏品牌，深色主题" width="420" />
<img src="./docs/screenshots/brand-topbar-light.png" alt="顶栏品牌，浅色主题" width="420" />

## 这是什么

「小豆条资讯台」是一个自部署的个人资讯看板。你先定义几个标签，再把想看的信源放进标签里，看板只负责把你当前这一屏要的东西拉回来：

- 顶栏只有你自己建的标签，没有「全部」这种全量视图；
- 打开哪个标签，就只请求这个标签下的源，不拉整份目录；
- 收藏星标是「这个源要不要上看板」的总开关。

上游是 [newsnext/newsnow](https://github.com/newsnext/newsnow)（MIT，作者 ourongxing）。本 fork 在其基础上重做了前端 UI，顶栏标签、按标签取数、收藏即上看板、每源一色的看板都是这里改的；抓取、缓存与部署底座沿用上游。

## 核心功能

### 自定义标签

- 最多 **10 个标签**。内置 AI / 金融 / 其他三个可改名标签，也可以直接新建、重命名、删除。
- 一个源可以同时属于**多个标签**：在「更多」面板里逐个勾选，或者把看板里的源卡片拖到顶栏的标签上。
- 标签可以拖动排序，顺序记在本机。

### 按需取数

- 标签看板只请求该标签下的源；标签下没有源时一个请求都不会发，直接显示引导页。
- 每个源只展示**最新 10 条**。
- 源网格按容器宽度自适应（`auto-fill` + `minmax(min(276px, 100%), 1fr)`）：1280px 宽是 4 列，更宽的窗口或把浏览器缩小会变多列。
- 每个源一种颜色（Adobe Color 同色相 Monochromatic），深浅两套主题各自调过对比度。

### 收藏星标 = 是否上看板

- 标签看板只显示「属于该标签 **且** 已收藏」的源。
- 取消收藏，这个源立刻从**所有标签看板**和收藏看板（`/c/focus`）里一起消失；重新收藏才回来。
- 把源加进某个标签会自动收藏它，并马上出现在那个标签的看板上。
- 收藏状态存在本机 localStorage 的 `metadata` → `data.focus`。

### 排序、主题与端

- 顶栏标签、看板里的源卡片都能**拖动排序**，顺序记在本机（原生 HTML5 drag & drop，没有引入额外依赖）。
- 深浅主题一键切换，刷新不闪烁：首屏之前先用内联脚本套用本机保存的主题。
- **PWA**：可以装到桌面，手机上也能正常看。**触摸拖拽排序不支持**（HTML5 drag & drop 在触摸设备上没有对应实现），移动端请用「更多」面板里的标签列表来管理。

### 「更多」面板

搜索信源（名称 / 标题 / 拼音）、按标签筛选、把源加入或移出标签、收藏星标、恢复默认偏好。快捷键 `⌘ / Ctrl + K` 打开。

<img src="./docs/screenshots/favorite-board-before-dark.png" alt="AI 标签看板：只列出属于该标签且已收藏的源" />

<img src="./docs/screenshots/favorite-board-after-dark.png" alt="取消收藏后，同一个标签的看板变空" />

<img src="./docs/screenshots/source-manager-favorite-dark.png" alt="更多面板：管理标签、搜索源、给源分配标签、收藏星标" />

<img src="./docs/screenshots/tag-order-before-dark.png" alt="拖动标签排序之前" width="420" />
<img src="./docs/screenshots/tag-order-after-dark.png" alt="把 AI 标签拖到末尾之后" width="420" />

## 快速开始

### 本地开发

需要 Node.js 20+ 和 pnpm（仓库用 `pnpm-lock.yaml`）。

```bash
corepack enable        # 按 package.json 里的 packageManager 字段准备 pnpm
pnpm install
pnpm dev               # http://localhost:5173
```

`pnpm dev` 会先跑 `presource`（抓图标 + 生成 `shared/sources.json`），再起 Vite；Nitro 的接口挂在同一个地址的 `/api` 下。

常用命令：

```bash
pnpm build       # 构建产物在 dist/output
pnpm start       # 以 node 服务方式跑构建产物（需要 .env.server）
pnpm typecheck   # tsc --noEmit，跑 node 与 app 两份 tsconfig
pnpm lint        # eslint
pnpm test        # vitest
```

服务端环境变量有模板 `example.env.server`：

```bash
cp example.env.server .env.server
```

不填 GitHub 登录参数也能正常用看板功能。

### Docker

仓库里带 `Dockerfile`（构建阶段 `pnpm install && pnpm run build`，运行阶段 `node:20.12.2-alpine`，监听 `0.0.0.0:4444`）和本地构建用的 compose 文件：

```bash
docker compose -f docker-compose.local.yml up --build
# → http://localhost:4444
```

注意：默认的 `docker-compose.yml` 拉的是上游镜像 `ghcr.io/ourongxing/newsnow:latest`，不是这个 fork。要跑自己的代码，请用 `docker-compose.local.yml`。

## 加自己的信源

一个信源由两部分组成，**id 必须完全一致**，否则 `/api/s` 会把它当成无效源：

1. **声明**：在 `shared/pre-sources.ts` 的 `originSources` 里加一项，键就是源 id。

   ```ts
   export const originSources = {
     "my-source": {
       name: "我的信源",
       title: "最新更新",
       type: "realtime", // "hottest" = 榜单，"realtime" = 时间线
       category: "ai", // 默认落在哪个默认标签：ai / finance / other
       color: "blue",
       home: "https://example.com",
       interval: Time.Default,
     },
   } as const satisfies Record<string, OriginSource>
   ```

2. **抓取**：新建 `server/sources/<id>.ts`，导出 `defineSource(...)`，返回 `NewsItem[]`。服务端里 `defineSource`、`myFetch`、`sources` 都是自动导入的，不用手写 import。

   ```ts
   export default defineSource(async () => {
     const res = await myFetch("https://example.com/feed.json")
     return res.items.map((item: any) => ({
       id: item.id,
       title: item.title,
       url: item.url,
       extra: { date: item.timestamp },
     }))
   })
   ```

3. **图标**：放到 `public/icons/<id>.png`。`pnpm presource` 会按 `home` 自动抓一次图标（已经存在就跳过）。

改完跑一次 `pnpm presource`（`pnpm dev` 和 `pnpm build` 都会先跑它），`shared/sources.json` 会重新生成。

本 fork 自己加的信号源都集中在 `server/sources/signal.ts` 一个文件里，id 统一用 `signal-` 前缀（比如 `signal-arxiv-ai`、`signal-openai`、`signal-cnbc`），避免和上游 id 冲突。想再添官方 RSS 或博客源，照这个文件的写法往里加就行。

## 数据与隐私

- **偏好全在本机**：标签、标签归属、收藏、拖拽顺序都存在浏览器 localStorage：
  - `newsnow-source-prefs` → 标签列表、标签-源归属、被移出的源、各看板的排序；
  - `metadata` → 收藏列表（`data.focus`）；
  - `newsnow-theme` → 深浅主题。
- **不需要账号**：标签、归属、收藏、排序都不依赖登录。浏览器数据清掉就没了，也可以在「更多」面板里「恢复默认」。
- **看板偏好不会外传**：这些偏好只留在浏览器里，不会跟着请求发到服务端。
- 上游模板在 `index.html` 里留了一段 Google Analytics 统计脚本。自建部署如果不想统计，删掉那一段即可。
- 上游的 GitHub 登录 / 同步接口还在服务端代码里，但本 fork 的界面没有入口；不配 `G_CLIENT_ID` / `G_CLIENT_SECRET` 也不影响使用。

## 路线图

还在讨论范围内的几件事：

- **源清单调整**：继续梳理信源清单与分组。
- **MCP 出口**：把看板数据以 MCP 的形式接出去。
- **部署形态**：确定自部署方式（Docker / Cloudflare Pages 等）。

## 许可证与致谢

本项目以 **MIT License** 发布，许可证全文见 [LICENSE](./LICENSE)。

- 上游项目：[newsnext/newsnow](https://github.com/newsnext/newsnow)，作者 **ourongxing**，MIT 协议。上游的版权声明与许可证原文在 [LICENSE](./LICENSE) 中原样保留；本 fork 的修改说明记在 [NOTICE](./NOTICE)。
- 本 fork（**doudoutiao**）在上游基础上重做了前端 UI：顶栏自定义标签与标签拖排、按标签按需取数、收藏星标作为「是否上看板」的总开关、每源一色的看板与深浅主题，以及全仓注释的英文 emoji 规范化。
- 感谢上游作者与所有贡献者。

## 开发约定

- 代码注释一律英文，并以一个 emoji 开头标明用途：📌 一般说明、⚠️ 注意、🐛 修复、🔍 排查、🧪 测试、🔧 配置、🚧 待办、🎨 样式、⚡ 性能。
- 提交信息一律英文；每个功能点单独提交并推送到 origin。
