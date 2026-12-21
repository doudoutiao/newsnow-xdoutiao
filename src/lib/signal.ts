import { sources } from "@shared/sources"
import type { NewsItem, SourceID, SourceResponse } from "@shared/types"
import type { SignalItem } from "~/components/signalboard/types"

/**
 * 📌 NewsNow raw data -> SignalItem normalization and display formatting.
 * Fields are mapped from the real API response without rewriting content.
 */

const SECONDS_THRESHOLD = 1e11
const SUMMARY_MAX = 280

export function parseTimestamp(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null
    return value < SECONDS_THRESHOLD ? Math.round(value * 1000) : Math.round(value)
  }
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed)
      if (!Number.isFinite(n) || n <= 0) return null
      return n < SECONDS_THRESHOLD ? n * 1000 : n
    }
    const parsed = Date.parse(trimmed)
    return Number.isNaN(parsed) ? null : parsed
  }
  return null
}

export function normalizeUrl(value: unknown): string {
  if (typeof value === "string") {
    const trimmed = value.trim()
    return /^https?:\/\//i.test(trimmed) ? trimmed : ""
  }
  if (Array.isArray(value)) {
    const entries = value.filter(
      (entry): entry is Record<string, unknown> => typeof entry === "object" && entry !== null,
    )
    const pick
      = entries.find(entry => entry.rel === "alternate" && typeof entry.href === "string")
        ?? entries.find(entry => entry.type === "text/html" && typeof entry.href === "string")
        ?? entries.find(entry => typeof entry.href === "string")
    const href = typeof pick?.href === "string" ? pick.href.trim() : ""
    return /^https?:\/\//i.test(href) ? href : ""
  }
  return ""
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": "\"",
  "&#39;": "'",
  "&#x27;": "'",
  "&nbsp;": " ",
}

function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|#x27|nbsp);/g, match => ENTITIES[match] ?? match)
}

export function cleanInline(value: unknown): string {
  if (typeof value !== "string") return ""
  return decodeEntities(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
}

function cleanSummary(hover: unknown, title: string): string | undefined {
  let text = cleanInline(hover)
  if (!text) return undefined

  // 📌 Some flash sources repeat the headline as a leading "【…】" prefix; strip it when duplicated.
  const bracket = text.match(/^【([^】]{2,})】\s*/)
  if (bracket) {
    const inside = bracket[1].trim()
    if (
      title.startsWith(inside.slice(0, 12))
      || inside.startsWith(title.slice(0, 12))
      || title.includes(inside)
    ) {
      text = text.slice(bracket[0].length).trim()
    }
  }

  if (!text || text === title) return undefined
  if (text.length > SUMMARY_MAX) text = `${text.slice(0, SUMMARY_MAX)}…`
  return text
}

function rawId(item: NewsItem): string {
  const id = item.id as unknown
  if (typeof id === "string" && id.trim()) return id.trim()
  if (typeof id === "number" && Number.isFinite(id)) return String(id)
  if (Array.isArray(id)) {
    const first = id.find(
      entry => entry && typeof entry === "object" && typeof (entry as { href?: unknown }).href === "string",
    ) as { href?: string } | undefined
    if (first?.href) return first.href
  }
  return ""
}

export const SOURCE_ITEM_LIMIT = 10

/**
 * 📌 Keep only the newest N items for one source block, newest first.
 * Items without a publish timestamp (e.g. hottest lists) keep their API order
 * after the dated ones, so ranking order is preserved when no time is given.
 */
export function latestSignalItems(items: SignalItem[], limit: number = SOURCE_ITEM_LIMIT): SignalItem[] {
  if (items.length === 0) return items
  return [...items]
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, Math.max(0, limit))
}

export function sourceDisplayName(id: SourceID): string {
  const source = sources[id]
  if (!source) return id
  return source.title ? `${source.name} · ${source.title}` : source.name
}

/** 📌 Single source response -> SignalItem[] (normalize fields only, never rewrite content) */
export function toSignalItems(response: SourceResponse, sourceId: SourceID): SignalItem[] {
  const label = sourceDisplayName(sourceId)
  const items: SignalItem[] = []
  const seen = new Set<string>()

  for (const raw of response.items ?? []) {
    if (!raw || typeof raw !== "object") continue
    const title = cleanInline(raw.title)
    if (!title) continue

    const url = normalizeUrl(raw.url) || normalizeUrl(raw.mobileUrl)
    const dedupeKey = url || title
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)

    const createdAt = parseTimestamp(raw.pubDate) ?? parseTimestamp(raw.extra?.date) ?? 0
    const info = raw.extra?.info
    const extra = typeof info === "string" ? cleanInline(info) : ""
    const rawDiff = (raw.extra as { diff?: unknown } | undefined)?.diff
    const diff = typeof rawDiff === "number" && Number.isFinite(rawDiff) && rawDiff !== 0 ? rawDiff : undefined

    items.push({
      id: `${sourceId}:${rawId(raw) || url || title}`,
      title,
      url,
      md: cleanSummary(raw.extra?.hover, title),
      extra: extra || undefined,
      diff,
      hover: typeof raw.extra?.hover === "string" ? raw.extra.hover : undefined,
      createdAt,
      source: label,
      sourceId,
      estimated: false,
    })
  }

  return items
}

/** 📌 Compact relative time for source cards: just now, N minutes/hours/days ago, or month/day */
export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  if (!timestamp) return ""
  const diff = now - timestamp
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return "刚刚"
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 30 * day) return `${Math.floor(diff / day)} 天前`
  const date = new Date(timestamp)
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`
}

export function formatUpdated(updatedTime: number | null, refreshing: boolean): string | undefined {
  if (!updatedTime) return refreshing ? "拉取中…" : undefined
  if (refreshing) return "刷新中…"
  const d = new Date(updatedTime)
  if (Number.isNaN(d.getTime())) return undefined
  const hh = String(d.getHours()).padStart(2, "0")
  const mm = String(d.getMinutes()).padStart(2, "0")
  return `${hh}:${mm} 更新`
}
