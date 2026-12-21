/**
 * 📌 Signal board data model
 * ---------------------------------------------------------------------------
 * Components consume the normalized SignalItem, mapped from the real NewsNow
 * API response (NewsItem: title / url / pubDate / extra.{hover,date,info})
 * by src/lib/signal.ts:
 *   title     headline (long titles are the norm; readability comes first)
 *   url       original link (array-shaped urls are normalized upstream)
 *   md        summary text (mapped from extra.hover; there is no top-level md field)
 *   extra     extra info (mapped from extra.info: points, price change, etc.)
 *   createdAt publish timestamp (from pubDate / extra.date; 0 means unknown)
 */

export interface SignalItem {
  id: string
  title: string
  /** 📌 Original article link */
  url?: string
  md?: string
  extra?: string
  /** 📌 Rank change for hottest sources (positive = moved up) */
  diff?: number
  image?: string
  hover?: string
  createdAt: number
  /** 📌 Category tag (current board group name), used in card metadata and filtering */
  category?: string
  /** 📌 Display name of the source site */
  source?: string
  /** 📌 NewsNow SourceID, used for per-source filtering and stats */
  sourceId?: string
  /** 📌 Whether this item is estimated (estimates must be labeled) */
  estimated?: boolean
}
