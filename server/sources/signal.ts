import * as cheerio from "cheerio"
import type { NewsItem } from "@shared/types"

/**
 * 📌 Signal sources added for this fork (2026-12 rework)
 * ---------------------------------------------------------------------------
 * They all live in this file and every source id is prefixed with `signal-`, so
 * they never collide with the upstream ids; the id must match the key in
 * shared/pre-sources.ts exactly, otherwise /api/s treats the source as invalid.
 *
 * AI board (column: tech)
 *   signal-arxiv-ai     the latest arXiv cs.AI papers
 *   signal-openai        the official OpenAI news
 *   signal-anthropic     the official Anthropic newsroom (no official RSS, the list page is parsed)
 *   signal-hn-show       Hacker News Show HN
 *   signal-ruanyifeng    the web log of Ruan Yifeng
 *
 * Finance board (column: finance)
 *   signal-cnbc          the CNBC headlines
 *   signal-marketwatch   the MarketWatch headlines
 *   signal-investing     the Investing.com news flashes (blocked with 403 from mainland China, a node outside the mainland fetches them fine)
 */

// 📌 ===== AI / tech =====

// 📌 The official arXiv RSS (http://export.arxiv.org/rss/cs.AI) returns an empty feed on weekends,
// 📌 so the official API is used instead (also Atom); it has the newest papers every day.
const arxivAI = defineRSSSource("https://export.arxiv.org/api/query?search_query=cat:cs.AI&sortBy=submittedDate&sortOrder=descending&max_results=30")

// 📌 The official OpenAI news RSS
const openai = defineRSSSource("https://openai.com/news/rss.xml")

// 📌 The web log of Ruan Yifeng (Atom)
const ruanyifeng = defineRSSSource("https://www.ruanyifeng.com/blog/atom.xml")

// 📌 Hacker News Show HN: the official HN /show.rss is blocked with 403 in some networks,
// 📌 hnrss.org supports a q= filter, which is equivalent to the Show HN filter.
const hnShow = defineRSSSource("https://hnrss.org/newest?q=show&points=100")

// 📌 The official Anthropic blog has no usable RSS (/engineering/rss.xml and /news/rss.xml both return 404),
// 📌 so its newsroom list page is parsed instead (server rendered, the title and the link are right there).
const anthropic = defineSource(async () => {
  const response: any = await myFetch("https://www.anthropic.com/news")
  const $ = cheerio.load(response)
  const seen = new Set<string>()
  const news: NewsItem[] = []

  $("a[href^='/news/']").each((_, el) => {
    const $el = $(el)
    const path = $el.attr("href") ?? ""
    const title = $el.find("h3").first().text().trim()
    if (!title || seen.has(path)) return
    seen.add(path)
    news.push({
      id: path,
      title,
      url: `https://www.anthropic.com${path}`,
    })
  })

  if (!news.length) throw new Error("Cannot fetch anthropic news")
  return news
})

// 📌 ===== Finance =====

// 📌 The CNBC headlines (official RSS)
const cnbc = defineRSSSource("https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114")

// 📌 The MarketWatch headlines (official RSS, Dow Jones content)
const marketwatch = defineRSSSource("https://feeds.content.dowjones.io/public/rss/mw_topstories")

// 📌 The Investing.com news flashes (official RSS; Cloudflare blocks mainland China IPs with 403, other nodes are fine)
const investing = defineRSSSource("https://www.investing.com/rss/news.rss")

// 📌 ===== Official model vendor news =====

// 📌 Alibaba Tongyi Qianwen (Qwen): the official blog (GitHub Pages, Jekyll Atom feed)
const qwen = defineRSSSource("https://qwenlm.github.io/blog/index.xml")

// 📌 Google Gemini: the official RSS of the AI category on blog.google
const gemini = defineRSSSource("https://blog.google/technology/ai/rss/")

// 📌 Moonshot Kimi: the site has no RSS, the official blog list page is parsed (server rendered)
const kimi = defineSource(async () => {
  const response: any = await myFetch("https://www.kimi.com/en/blog/")
  const $ = cheerio.load(response)
  const seen = new Set<string>()
  const news: NewsItem[] = []

  $("a[href^='/en/blog/']").each((_, el) => {
    const $el = $(el)
    const path = $el.attr("href") ?? ""
    if (path === "/en/blog/" || seen.has(path)) return
    const title = $el.text().trim()
    if (!title) return
    seen.add(path)
    news.push({
      id: path,
      title,
      url: `https://www.kimi.com${path}`,
    })
  })

  if (!news.length) throw new Error("Cannot fetch kimi blog")
  return news
})

// 📌 MiniMax: the site has no RSS, the official news list page is parsed (server rendered)
const minimax = defineSource(async () => {
  const response: any = await myFetch("https://www.minimaxi.com/news")
  const $ = cheerio.load(response)
  const seen = new Set<string>()
  const news: NewsItem[] = []

  $("a[href^='/blog/'], a[href^='/news/']").each((_, el) => {
    const $el = $(el)
    const path = $el.attr("href") ?? ""
    if (seen.has(path)) return
    const title = $el.text().trim()
    if (!title) return
    seen.add(path)
    news.push({
      id: path,
      title,
      url: `https://www.minimaxi.com${path}`,
    })
  })

  if (!news.length) throw new Error("Cannot fetch minimax news")
  return news
})

// 📌 ByteDance Seed: the blog list page is rendered on the client only (SSR has no title),
// 📌 so the official sitemap.xml is used to get the /blog/ entries and their update time; the title is derived from the slug.
const seed = defineSource(async () => {
  const xml: any = await myFetch("https://seed.bytedance.com/sitemap.xml", { responseType: "text" })
  const news: NewsItem[] = []

  for (const block of String(xml).match(/<url>[\s\S]*?<\/url>/g) ?? []) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1]
    if (!loc || !loc.includes("/blog/")) continue
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1]
    const slug = loc.split("/blog/")[1] ?? ""
    const title = slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())
    if (!title) continue
    news.push({
      id: loc,
      title,
      url: loc,
      pubDate: lastmod ? Date.parse(lastmod) : undefined,
    })
  }

  if (!news.length) throw new Error("Cannot fetch seed sitemap")
  return news.sort((a, b) => Number(b.pubDate ?? 0) - Number(a.pubDate ?? 0))
})

export default defineSource({
  "signal-arxiv-ai": arxivAI,
  "signal-openai": openai,
  "signal-anthropic": anthropic,
  "signal-hn-show": hnShow,
  "signal-ruanyifeng": ruanyifeng,
  "signal-cnbc": cnbc,
  "signal-marketwatch": marketwatch,
  "signal-investing": investing,
  "signal-qwen": qwen,
  "signal-gemini": gemini,
  "signal-kimi": kimi,
  "signal-minimax": minimax,
  "signal-seed": seed,
})
