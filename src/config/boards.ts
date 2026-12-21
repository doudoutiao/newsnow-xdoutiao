import { sources } from "@shared/sources"
import type { SourceID } from "@shared/types"
import { type SourcePrefs, type SourceTag, type TagGroupSet, applySourceOrder } from "~/atoms/sourcePrefs"
import { BRAND_ZH } from "~/config/brand"

/**
 * 📌 Board configuration for the tag boards
 * ---------------------------------------------------------------------------
 * The top navigation holds the user's tags only. Every board renders the same
 * layout: a header, optional group pills and the grid of source blocks.
 *
 * A tag may carry a group set, which is what makes the internal pills
 * (model vendors / research papers / ...) follow the tag: the three default
 * tags keep the groups of the boards they replace, while a user-created tag
 * starts flat. Only the groups that actually hold sources of the tag are
 * listed.
 */

export interface BoardMeta {
  /** 📌 Board id: "focus" or a tag id. */
  id: string
  navLabel: string
  eyebrow: string
  title: string
  question: string
  sourceVariant: "accent" | "money"
  itemSourceVariant: "accent" | "money" | "neutral"
}

export interface SourceGroup {
  id: string
  label: string
  sourceIds: SourceID[]
}

interface GroupDef {
  id: string
  label: string
  /** 📌 Static source ids (the AI and finance group sets). */
  sourceIds?: SourceID[]
  /** 📌 Legacy columns to pick up (the "other" group set). */
  columns?: readonly string[]
}

/** 📌 Model vendors, research, developer communities and tech media. */
const AI_GROUPS: GroupDef[] = [
  {
    id: "models",
    label: "模型厂商",
    sourceIds: [
      "signal-openai",
      "signal-anthropic",
      "signal-qwen",
      "signal-gemini",
      "signal-kimi",
      "signal-minimax",
      "signal-seed",
    ],
  },
  { id: "research", label: "论文研究", sourceIds: ["signal-arxiv-ai", "aihot"] },
  {
    id: "community",
    label: "开发者社区",
    sourceIds: [
      "hackernews",
      "signal-hn-show",
      "v2ex-share",
      "github-trending-today",
      "producthunt",
      "juejin",
      "sspai",
      "solidot",
    ],
  },
  {
    id: "media",
    label: "科技媒体",
    sourceIds: ["36kr-quick", "ithome", "pcbeta-windows11", "freebuf", "signal-ruanyifeng"],
  },
]

/** 📌 Flash news, deep dives, quotes and overseas media. */
const FINANCE_GROUPS: GroupDef[] = [
  {
    id: "flash",
    label: "快讯",
    sourceIds: [
      "mktnews-flash",
      "wallstreetcn-quick",
      "cls-telegraph",
      "gelonghui",
      "fastbull-express",
      "jin10",
    ],
  },
  {
    id: "depth",
    label: "深度要闻",
    sourceIds: ["wallstreetcn-news", "wallstreetcn-hot", "cls-depth", "cls-hot", "fastbull-news"],
  },
  { id: "market", label: "行情", sourceIds: ["xueqiu-hotstock"] },
  {
    id: "overseas",
    label: "海外媒体",
    sourceIds: ["signal-cnbc", "signal-marketwatch", "signal-investing"],
  },
]

/** 📌 Domestic, international and sports coverage. */
const OTHER_GROUPS: GroupDef[] = [
  { id: "domestic", label: "国内", columns: ["china"] },
  { id: "international", label: "国际", columns: ["world"] },
  { id: "sports", label: "体育", columns: ["sports"] },
]

const GROUP_SETS: Record<TagGroupSet, GroupDef[]> = {
  ai: AI_GROUPS,
  finance: FINANCE_GROUPS,
  other: OTHER_GROUPS,
}

/** 📌 The upstream favorite board, holding the favorited sources. */
export const FOCUS_BOARD: BoardMeta = {
  id: "focus",
  navLabel: "收藏",
  eyebrow: "收藏 · 关注",
  title: `${BRAND_ZH} · 收藏`,
  question: "你收藏的源，最新的信号都在这里。",
  sourceVariant: "accent",
  itemSourceVariant: "accent",
}

/** 📌 Board meta for a user tag. */
export function getTagBoardMeta(tag: SourceTag): BoardMeta {
  return {
    id: tag.id,
    navLabel: tag.name,
    eyebrow: `${tag.name} · 标签`,
    title: `${BRAND_ZH} · ${tag.name}`,
    question: `「${tag.name}」标签下已收藏的源，最新信号都在这里。`,
    sourceVariant: "accent",
    itemSourceVariant: "accent",
  }
}

export type BoardScope =
  | { kind: "focus" }
  | { kind: "tag", tag: SourceTag }

/**
 * 📌 Resolve a route segment into the board it should render. Only the favorite
 * board and the user's tags are boards; a source that belongs to no tag is
 * not shown on any board, only in the "More" dialog.
 */
export function resolveBoardScope(column: string, prefs: SourcePrefs): BoardScope | null {
  if (column === "focus") return { kind: "focus" }
  const tag = prefs.tags.find(item => item.id === column)
  if (tag) return { kind: "tag", tag }
  return null
}

/** 📌 The drag-order key of a board. */
export function boardScopeId(scope: BoardScope): string {
  switch (scope.kind) {
    case "focus":
      return "focus"
    case "tag":
      return scope.tag.id
  }
}

function resolveGroupSources(def: GroupDef, sourceIds: SourceID[]): SourceID[] {
  if (def.sourceIds) return def.sourceIds.filter(id => sourceIds.includes(id))
  const columns = def.columns
  if (columns) {
    return sourceIds.filter((id) => {
      const source = sources[id]
      return Boolean(source?.column) && columns.includes(source.column as string)
    })
  }
  return []
}

/**
 * 📌 Group pills of a board. The groups follow the tag: a tag with a group set
 * keeps its groups, a tag without one lists its sources flat. Only the groups
 * that hold sources of this tag are listed; sources that belong to no group
 * land in a trailing "more sources" group.
 */
export function getBoardGroups(scope: BoardScope, sourceIds: SourceID[]): SourceGroup[] {
  const defs = scope.kind === "tag" && scope.tag.groups ? GROUP_SETS[scope.tag.groups] : []
  const groups: SourceGroup[] = []
  const assigned = new Set<SourceID>()

  for (const def of defs) {
    const ids = resolveGroupSources(def, sourceIds)
    if (ids.length === 0) continue
    groups.push({ id: def.id, label: def.label, sourceIds: ids })
    ids.forEach(id => assigned.add(id))
  }

  const leftover = sourceIds.filter(id => !assigned.has(id))
  if (defs.length > 0 && leftover.length > 0) {
    groups.push({ id: "extra", label: "更多来源", sourceIds: leftover })
  }

  return groups
}

/** 📌 Apply the saved drag order to a board's source list. */
export function orderBoardSources(boardId: string, ids: SourceID[], prefs: SourcePrefs): SourceID[] {
  return applySourceOrder(boardId, ids, prefs)
}
