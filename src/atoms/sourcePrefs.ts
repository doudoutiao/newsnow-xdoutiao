import { atom } from "jotai"
import { sources } from "@shared/sources"
import type { SourceCategory, SourceID } from "@shared/types"

/**
 * 📌 Per-source local preferences: user-defined tags, per-tag source membership,
 * the hidden list and the per-board drag order.
 * ---------------------------------------------------------------------------
 * Everything lives in localStorage under "newsnow-source-prefs", so it stays
 * on the machine.
 *
 * A fresh install starts empty on purpose: the three default tags exist, but
 * no source is in them yet. The first screen is therefore an onboarding guide
 * instead of a wall of cards, and the user decides what belongs where.
 *
 * The legacy shape (a single `categories` map with ai / finance / other) is
 * migrated on first read: the three old boards become the three default tags
 * and the saved category assignments become tag membership, so nothing the
 * user configured is lost.
 */

/** 📌 Maximum number of tags a user can keep. */
export const MAX_TAGS = 10

/** 📌 Group set a tag uses to render its internal filter pills. */
export type TagGroupSet = "ai" | "finance" | "other"

export interface SourceTag {
  /** 📌 Stable id, used in routes and storage; never shown to the user. */
  id: string
  /** 📌 User-editable display name. */
  name: string
  /** 📌 Optional group set for the tag's internal pills. */
  groups?: TagGroupSet
}

export interface SourcePrefs {
  /** 📌 User tags, in display order. */
  tags: SourceTag[]
  /** 📌 Tag id -> source ids of that tag. A source may live in several tags. */
  tagMembership: Record<string, SourceID[]>
  /** 📌 Sources the user removed from the boards. */
  hidden: SourceID[]
  /** 📌 Drag order per board, keyed by board id (tag id or "focus"). */
  order: Record<string, SourceID[]>
}

export const EMPTY_SOURCE_PREFS: SourcePrefs = {
  tags: [],
  tagMembership: {},
  hidden: [],
  order: {},
}

/**
 * 📌 The three boards of the previous design, kept as the default tags. Their ids
 * match the legacy column ids they replace, so saved drag orders carry over.
 */
export const DEFAULT_TAGS: SourceTag[] = [
  { id: "ai", name: "AI", groups: "ai" },
  { id: "finance", name: "金融", groups: "finance" },
  { id: "other", name: "其他", groups: "other" },
]

/** 📌 Legacy category -> default tag id. */
const CATEGORY_TO_TAG: Record<SourceCategory, string> = {
  ai: "ai",
  finance: "finance",
  other: "other",
}

/** 📌 Legacy board column -> default tag id, for the saved drag order. */
const LEGACY_COLUMN_TO_TAG: Record<string, string> = {
  tech: "ai",
  finance: "finance",
  other: "other",
}

const STORAGE_KEY = "newsnow-source-prefs"

interface LegacyPrefs {
  categories?: Partial<Record<SourceID, SourceCategory>>
  hidden?: SourceID[]
  order?: Record<string, SourceID[]>
}

function isKnownSource(id: string): id is SourceID {
  return Boolean((sources as Record<string, unknown>)[id])
}

/** 📌 Every tag starts out without any source. */
function emptyMembership(tags: SourceTag[]): Record<string, SourceID[]> {
  const membership: Record<string, SourceID[]> = {}
  for (const tag of tags) membership[tag.id] = []
  return membership
}

/**
 * 📌 Seed the tag membership from the category each source ships with.
 *
 * Only the legacy migration uses this: users who still carry the old
 * category shape keep exactly the sources they used to see. A fresh install
 * starts empty, so the first screen is a guide rather than a full board.
 */
function seedMembershipFromCategory(tags: SourceTag[]): Record<string, SourceID[]> {
  const membership = emptyMembership(tags)
  for (const [id, source] of Object.entries(sources) as [SourceID, (typeof sources)[SourceID]][]) {
    if (source.redirect) continue
    const tagId = CATEGORY_TO_TAG[source.category ?? "other"]
    if (!membership[tagId]) continue
    membership[tagId].push(id)
  }
  return membership
}

/**
 * 📌 Migrate the legacy category prefs into the tag model: the old boards become
 * the default tags, saved category assignments become tag membership and the
 * saved drag orders move to the matching tag ids.
 */
function migrateLegacyPrefs(stored: LegacyPrefs): SourcePrefs {
  const tags = DEFAULT_TAGS.map(tag => ({ ...tag }))
  const tagMembership = seedMembershipFromCategory(tags)

  for (const [id, category] of Object.entries(stored.categories ?? {})) {
    if (!isKnownSource(id) || !category) continue
    for (const tag of tags) {
      tagMembership[tag.id] = tagMembership[tag.id].filter(item => item !== id)
    }
    const tagId = CATEGORY_TO_TAG[category]
    if (tagMembership[tagId] && !tagMembership[tagId].includes(id)) {
      tagMembership[tagId].push(id)
    }
  }

  const order: Record<string, SourceID[]> = {}
  for (const [key, ids] of Object.entries(stored.order ?? {})) {
    if (!key || !Array.isArray(ids)) continue
    order[LEGACY_COLUMN_TO_TAG[key] ?? key] = ids
  }

  return { tags, tagMembership, hidden: stored.hidden ?? [], order }
}

/** 📌 Validate and repair a stored preferences object. */
function normalizePrefs(input: unknown): SourcePrefs {
  const raw = (input ?? {}) as Partial<SourcePrefs>

  const tags: SourceTag[] = []
  const seenTagIds = new Set<string>()
  for (const candidate of Array.isArray(raw.tags) ? raw.tags : []) {
    if (tags.length >= MAX_TAGS) break
    const id = typeof candidate?.id === "string" ? candidate.id.trim() : ""
    const name = typeof candidate?.name === "string" ? candidate.name.trim() : ""
    if (!id || !name || seenTagIds.has(id)) continue
    seenTagIds.add(id)
    const groups = candidate?.groups
    tags.push({
      id,
      name,
      ...(groups === "ai" || groups === "finance" || groups === "other" ? { groups } : {}),
    })
  }

  const tagMembership: Record<string, SourceID[]> = {}
  const rawMembership = (raw.tagMembership ?? {}) as Record<string, unknown>
  for (const tag of tags) {
    const list = Array.isArray(rawMembership[tag.id]) ? rawMembership[tag.id] as unknown[] : []
    const ids: SourceID[] = []
    for (const candidate of list) {
      if (typeof candidate !== "string" || !isKnownSource(candidate)) continue
      if (ids.includes(candidate)) continue
      ids.push(candidate)
    }
    tagMembership[tag.id] = ids
  }

  const hidden: SourceID[] = []
  for (const candidate of Array.isArray(raw.hidden) ? raw.hidden : []) {
    if (typeof candidate !== "string" || !isKnownSource(candidate)) continue
    if (hidden.includes(candidate)) continue
    hidden.push(candidate)
  }

  const order: Record<string, SourceID[]> = {}
  const rawOrder = (raw.order ?? {}) as Record<string, unknown>
  for (const [key, list] of Object.entries(rawOrder)) {
    if (!key || !Array.isArray(list)) continue
    const ids: SourceID[] = []
    for (const candidate of list) {
      if (typeof candidate !== "string" || !isKnownSource(candidate)) continue
      if (ids.includes(candidate)) continue
      ids.push(candidate)
    }
    if (ids.length > 0) order[key] = ids
  }

  return { tags, tagMembership, hidden, order }
}

/** 📌 Read the stored preferences, migrating the legacy shape on first read. */
export function readSourcePrefs(): SourcePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      // 📌 Fresh install: the default tags exist but stay empty on purpose.
      return {
        ...EMPTY_SOURCE_PREFS,
        tags: DEFAULT_TAGS.map(tag => ({ ...tag })),
        tagMembership: emptyMembership(DEFAULT_TAGS),
      }
    }
    const stored = JSON.parse(raw)
    if (stored && Array.isArray(stored.tags)) return normalizePrefs(stored)
    return normalizePrefs(migrateLegacyPrefs(stored ?? {}))
  } catch {
    return {
      ...EMPTY_SOURCE_PREFS,
      tags: DEFAULT_TAGS.map(tag => ({ ...tag })),
      tagMembership: emptyMembership(DEFAULT_TAGS),
    }
  }
}

const basePrefsAtom = atom(readSourcePrefs())

export const sourcePrefsAtom = atom(
  get => get(basePrefsAtom),
  (get, set, update: SourcePrefs | ((prev: SourcePrefs) => SourcePrefs)) => {
    const prev = get(basePrefsAtom)
    const next = normalizePrefs(update instanceof Function ? update(prev) : update)
    set(basePrefsAtom, next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ⚠️ Keep memory-only state when localStorage is unavailable.
    }
  },
)

/**
 * 📌 Sources of one tag.
 *
 * Membership is only half of the story: a source also has to be favorited to
 * show up on a board, and that second half is decided by the favorite list,
 * not here.
 */
export function getTagSourceIds(tagId: string, prefs: SourcePrefs): SourceID[] {
  return (prefs.tagMembership[tagId] ?? []).filter((id) => {
    const source = sources[id]
    return Boolean(source) && !source.redirect
  })
}

/** 📌 All selectable (non-redirect) sources, used by the "More" dialog. */
export function getCatalogSourceIds(): SourceID[] {
  return (Object.entries(sources) as [SourceID, (typeof sources)[SourceID]][])
    .filter(([, source]) => !source.redirect)
    .map(([id]) => id)
}

/** 📌 Ids of the tags a source belongs to. */
export function getSourceTagIds(sourceId: SourceID, prefs: SourcePrefs): string[] {
  return prefs.tags
    .filter(tag => (prefs.tagMembership[tag.id] ?? []).includes(sourceId))
    .map(tag => tag.id)
}

/** 📌 Whether a source is a member of a tag. */
export function isSourceInTag(sourceId: SourceID, tagId: string, prefs: SourcePrefs): boolean {
  return (prefs.tagMembership[tagId] ?? []).includes(sourceId)
}

/** 📌 Apply a saved per-board drag order: saved ids first, then the new ids. */
export function applySourceOrder(boardId: string, ids: SourceID[], prefs: SourcePrefs): SourceID[] {
  const saved = prefs.order[boardId]
  if (!saved?.length) return ids
  const allowed = new Set(ids)
  const seen = new Set<SourceID>()
  const ordered: SourceID[] = []
  for (const id of saved) {
    if (allowed.has(id) && !seen.has(id)) {
      seen.add(id)
      ordered.push(id)
    }
  }
  for (const id of ids) {
    if (!seen.has(id)) ordered.push(id)
  }
  return ordered
}

/** 📌 A fresh tag id that does not collide with the existing ones. */
export function createTagId(tags: SourceTag[]): string {
  const used = new Set(tags.map(tag => tag.id))
  let id = ""
  do {
    id = `t-${Math.random().toString(36).slice(2, 8)}`
  } while (used.has(id))
  return id
}
