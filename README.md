# info board by xdoutiao

> A personal news board organized by tags and fetched on demand: only the sources on the screen you are looking at, one screen for the signals that actually changed today.

**小豆条资讯台** · [简体中文](./README.zh-CN.md) · MIT License

<img src="./docs/screenshots/brand-topbar-dark.png" alt="Top bar brand, dark theme" width="420" />
<img src="./docs/screenshots/brand-topbar-light.png" alt="Top bar brand, light theme" width="420" />

## What this is

info board by xdoutiao is a self-hosted personal news board. You define a few tags, drop the sources you care about into them, and the board fetches only what belongs to the screen you are on:

- the top bar holds your own tags only, there is no global "everything" board;
- opening a tag requests the sources of that tag, not the whole catalogue;
- the favorite star is the switch that decides whether a source shows up on a board at all.

Upstream is [newsnext/newsnow](https://github.com/newsnext/newsnow) (MIT, by ourongxing). This fork rebuilds the front end on top of it - tag navigation, per-tag fetching, favorites as the on/off switch, one color per source. Fetching, caching and the deployment base are inherited from upstream.

## Features

### Custom tags

- Up to **10 tags**. Three renameable tags (AI / Finance / Other) ship with the app, and you can create, rename and delete your own.
- A source can belong to **several tags** at once: tick the tags in the "More" dialog, or drag a source card onto a tag in the top bar.
- Tags can be dragged into a new order; the order is kept on the machine.

### Fetching on demand

- A tag board only requests the sources of that tag. A tag without sources issues no request at all and shows the onboarding guide.
- Every source shows its **latest 10 items**.
- The source grid follows the container width (`auto-fill` + `minmax(min(276px, 100%), 1fr)`): four columns at 1280px, more on a wider window or when the browser is zoomed out.
- Every source gets its own color (Adobe Color "Monochromatic" harmony), with both the dark and the light theme tuned for contrast.

### The favorite star is the "show it on a board" switch

- A tag board only lists the sources that belong to the tag **and** are favorited.
- Unfavoriting a source removes it from **every tag board** and from the favorite board (`/c/focus`) at once; favoriting it again brings it back.
- Adding a source to a tag favorites it as well, and it shows up on that board right away.
- Favorites live in the localStorage key `metadata` under `data.focus`.

### Ordering, theme and devices

- Both the top bar tags and the source cards on a board can be **dragged into a new order**, kept on the machine (native HTML5 drag and drop, no extra dependency).
- One click switches between the dark and the light theme, without a flash on reload: an inline script applies the saved theme before the first paint.
- **PWA**: installable on a desktop, and it works fine on a phone. **Touch drag and drop is not supported** (HTML5 drag and drop has no touch equivalent), so manage tags from the list in the "More" dialog on mobile.

### The "More" dialog

Search sources (name, title or pinyin), filter by tag, add or remove sources from tags, favorite a source, reset the preferences. Shortcut: `⌘ / Ctrl + K`.

<img src="./docs/screenshots/favorite-board-before-dark.png" alt="The AI tag board lists only the sources of that tag that are favorited" />

<img src="./docs/screenshots/favorite-board-after-dark.png" alt="After unfavoriting, the same tag board is empty" />

<img src="./docs/screenshots/source-manager-favorite-dark.png" alt="The More dialog: manage tags, search sources, assign tags, favorite a source" />

<img src="./docs/screenshots/tag-order-before-dark.png" alt="Before dragging the tag order" width="420" />
<img src="./docs/screenshots/tag-order-after-dark.png" alt="After dragging the AI tag to the end" width="420" />

## Getting started

### Local development

Needs Node.js 20+ and pnpm (the repo ships a `pnpm-lock.yaml`).

```bash
corepack enable        # prepares pnpm from the packageManager field in package.json
pnpm install
pnpm dev               # http://localhost:5173
```

`pnpm dev` runs `presource` first (fetches the icons and regenerates `shared/sources.json`), then starts Vite. The Nitro API is served under `/api` on the same address.

Common commands:

```bash
pnpm build       # build output lands in dist/output
pnpm start       # run the built server with node (needs .env.server)
pnpm typecheck   # tsc --noEmit over the node and the app tsconfig
pnpm lint        # eslint
pnpm test        # vitest
```

The server environment variables have a template, `example.env.server`:

```bash
cp example.env.server .env.server
```

The board works without filling in the GitHub credentials.

### Docker

The repo ships a `Dockerfile` (build stage: `pnpm install && pnpm run build`, runtime stage: `node:20.12.2-alpine` listening on `0.0.0.0:4444`) plus a compose file that builds it locally:

```bash
docker compose -f docker-compose.local.yml up --build
# → http://localhost:4444
```

Note: the default `docker-compose.yml` pulls the upstream image `ghcr.io/ourongxing/newsnow:latest`, not this fork. Use `docker-compose.local.yml` to run your own build.

## Adding your own source

A source has two halves and **the ids must match exactly**, otherwise `/api/s` treats it as invalid:

1. **Declare it** in `originSources` in `shared/pre-sources.ts`; the key is the source id.

   ```ts
   export const originSources = {
     "my-source": {
       name: "My source",
       title: "Latest updates",
       type: "realtime", // "hottest" = a ranked list, "realtime" = a timeline
       category: "ai", // the default tag it is seeded into: ai / finance / other
       color: "blue",
       home: "https://example.com",
       interval: Time.Default,
     },
   } as const satisfies Record<string, OriginSource>
   ```

2. **Fetch it** in a new `server/sources/<id>.ts` that exports `defineSource(...)` and returns `NewsItem[]`. On the server, `defineSource`, `myFetch` and `sources` are auto-imported, no import needed.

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

3. **Icon**: put it at `public/icons/<id>.png`. `pnpm presource` downloads the icon once from the `home` url (and skips it when the file already exists).

Run `pnpm presource` once after your change (`pnpm dev` and `pnpm build` run it for you) so that `shared/sources.json` is regenerated.

The sources this fork added live in a single file, `server/sources/signal.ts`, with their ids prefixed by `signal-` (for example `signal-arxiv-ai`, `signal-openai`, `signal-cnbc`) so they never collide with the upstream ids. Follow the same pattern to add more official RSS feeds or blogs.

## Data and privacy

- **The preferences stay on your machine.** Tags, tag membership, favorites and the drag order are stored in the browser localStorage:
  - `newsnow-source-prefs` → the tag list, the tag-to-source membership, the removed sources and the per-board order;
  - `metadata` → the favorite list (`data.focus`);
  - `newsnow-theme` → the dark or light theme.
- **No account.** Tags, membership, favorites and ordering do not depend on a login. Clearing the browser data wipes them; the "More" dialog can also reset the preferences.
- **The board preferences are not sent anywhere.** They live in the browser and are not part of any request to the server.
- The upstream template still carries a Google Analytics snippet in `index.html`. Delete that block if you do not want any statistics in your own deployment.
- The upstream GitHub login and sync endpoints are still in the server code, but this fork has no entry point for them in the UI; leaving `G_CLIENT_ID` and `G_CLIENT_SECRET` empty changes nothing.

## Roadmap

Still in discussion:

- **Source list**: keep curating the catalogue and the grouping.
- **MCP output**: expose the board data through MCP.
- **Deployment shape**: settle on how to self-host it (Docker, Cloudflare Pages, ...).

## License and credits

This project is released under the **MIT License**, the full text is in [LICENSE](./LICENSE).

- Upstream: [newsnext/newsnow](https://github.com/newsnext/newsnow) by **ourongxing**, MIT licensed. The upstream copyright notice and license text are kept unchanged in [LICENSE](./LICENSE); the modifications of this fork are recorded in [NOTICE](./NOTICE).
- This fork (**doudoutiao**) rebuilds the front end on top of upstream: custom tags in the top bar with drag ordering, fetching per tag, the favorite star as the switch that puts a source on a board, one color per source with a dark and a light theme, and the repo-wide normalization of comments to English with a purpose emoji.
- Thanks to the upstream author and to all contributors.

## Conventions

- Comments are written in English and start with one emoji that states their purpose: 📌 general note, ⚠️ caveat, 🐛 bug fix, 🔍 debugging, 🧪 test, 🔧 configuration, 🚧 todo, 🎨 styling, ⚡ performance.
- Commit messages are written in English, one feature per commit.
