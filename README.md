# NewsNow Signal

**A daily signal board: read the day's AI and finance signals in one screen — then drag the board into the order you want.**

English | [简体中文](./README.zh-CN.md) | [日本語](./README.ja-JP.md)

![NewsNow Signal AI board in dark theme](./docs/screenshots/ai-board-dark.png)

NewsNow Signal aggregates dozens of live feeds into a single grid where **one feed is one card and one card is one color**. Instead of opening a dozen aggregator tabs every morning, you open one page and see what actually changed today — already grouped into **AI / Finance / Other**, already trimmed to the newest items, already laid out in a grid that fits your screen.

It is a working read-first surface, not a firehose: the point is to scan the day in a minute, not to scroll forever.

## Features

- **Multi-feed aggregation** — dozens of AI, finance, and general-interest feeds fetched server-side and cached, so the board loads fast instead of hitting every site on every visit.
- **Latest 10 items per feed** — each card is capped at the 10 freshest entries of its source (`SOURCE_ITEM_LIMIT`), so a card stays a summary of the source rather than a feed dump.
- **One monochrome hue per feed** — each source gets its own stable color, derived from its id, so you recognize a feed by its block before you read its name.
- **Drag to reorder** — grab the handle on a card and move it; the order persists locally and you can also drag a card across boards.
- **Auto-fill responsive grid** — the grid follows the container width (`auto-fill`, 276px minimum column): 4 columns at 1280px, fewer on narrow screens, more when the window is zoomed out.
- **Light and dark themes** — a full second palette, readable at night, toggleable from the top bar.
- **Three category boards** — AI, Finance, and Other in the top navigation; every other entry point stays behind **More**.
- **Add and manage feeds** — from the **More** dialog you can search feeds, assign each one to a board, or take it off the board entirely.
- **Per-feed and per-board refresh** — refresh one card or the whole board, with progress shown while it runs.
- **Narrow-screen ready** — a single readable column on phones.

## Screenshots

| AI board | Finance board |
| :---: | :---: |
| ![AI board, dark theme](./docs/screenshots/ai-board-dark.png) | ![Finance board, dark theme](./docs/screenshots/finance-board-dark.png) |

| Other board | Source manager |
| :---: | :---: |
| ![Other board, dark theme](./docs/screenshots/other-board-dark.png) | ![Source manager, dark theme](./docs/screenshots/source-manager-dark.png) |

| Light theme | Mobile |
| :---: | :---: |
| ![AI board, light theme](./docs/screenshots/ai-board-light.png) | ![AI board on mobile](./docs/screenshots/ai-board-mobile-dark.png) |

<details>
<summary>More screenshots</summary>

| Finance board, light theme | Other board, light theme |
| :---: | :---: |
| ![Finance board, light theme](./docs/screenshots/finance-board-light.png) | ![Other board, light theme](./docs/screenshots/other-board-light.png) |

| Source manager, light theme | Loading state |
| :---: | :---: |
| ![Source manager, light theme](./docs/screenshots/source-manager-light.png) | ![Loading state](./docs/screenshots/ai-board-loading-dark.png) |

</details>

## Quick start

**Requirements:** Node.js 24. The bundled `better-sqlite3` ships prebuilt binaries for the Node 24 ABI; on newer major versions the native module has to compile from source.

```bash
npm install
npm run dev
```

Then open **http://localhost:5173/**.

`npm run dev` is not just `vite dev` — it first runs the `presource` script:

```json
"dev": "npm run presource && cross-env NODE_OPTIONS=--use-env-proxy vite dev"
```

`presource` (`tsx ./scripts/favicon.ts && tsx ./scripts/source.ts`) fetches source metadata, regenerates `shared/sources.json` and `shared/updated-sources.ts`, and writes the site favicons — so the source list is rebuilt from the live registry on every dev start. The dev server then serves the app on port **5173**.

The repository also ships a `pnpm-lock.yaml`; `pnpm install && pnpm dev` works the same way.

> The dev script sets `--use-env-proxy`, so `HTTP_PROXY` / `HTTPS_PROXY` are honoured. A feed that times out behind a restricted network usually fails for network reasons, not code reasons.

### Optional environment file

Copy `example.env.server` to `.env.server` if you want caching, GitHub login, or a database:

```bash
cp example.env.server .env.server
```

Without credentials the board still works — login and caching are simply disabled.

## Managing feeds

**In the app:** open **More** → search for a feed → assign it to **AI / Finance / Other**, or remove it from the board. Choices are stored locally in your browser.

**In code:** a feed has two halves — metadata in `shared/pre-sources.ts` and the fetch logic in `server/sources/<id>.ts`. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full walkthrough.

## Build and deploy

```bash
npm run build
```

Static output lands in `dist/output/public`, the server bundle in `dist/output/server`.

- **Docker:** `docker compose up` (see `docker-compose.yml`).
- **Cloudflare Pages:** build command `npm run build`, output directory `dist/output/public`; copy `example.wrangler.toml` to `wrangler.toml` and fill in the D1 database id.

## Roadmap

- Rebrand the running UI (the in-app header still carries the upstream product name).
- Scheduled cache warming, so the board is already fresh when you open it.
- An AI processing layer over the fetched items.

## Acknowledgements

NewsNow Signal is built on top of [**newsnext/newsnow**](https://github.com/newsnext/newsnow), the elegant news reader by **ourongxing**, used under its MIT license. The upstream MIT license text and original copyright notice are retained verbatim in [LICENSE](./LICENSE); the changes in this repository were made by [**doudoutiao**](https://github.com/doudoutiao).

This repository is published independently as `doudoutiao/newsnow-xdoutiao`, not as a fork of the upstream project.

## License

[MIT](./LICENSE) — original copyright © 2024 ourongxing retained; modifications © 2026 doudoutiao.

## Localizations

- **English** — this file.
- **简体中文** — [README.zh-CN.md](./README.zh-CN.md)
- **日本語** — [README.ja-JP.md](./README.ja-JP.md) (points back to this English README).
