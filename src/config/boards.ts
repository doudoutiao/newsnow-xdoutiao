import { fixedColumnIds, hiddenColumns, metadata } from "@shared/metadata"
import { sources } from "@shared/sources"
import type { ColumnID, SourceID } from "@shared/types"
import { type SourcePrefs, type SourceTag, type TagGroupSet, applySourceOrder } from "~/atoms/sourcePrefs"

/**
 * Board configuration for the tag boards
 * ---------------------------------------------------------------------------
 * The top navigation is the "all" board plus the user's tags. Every board
 * renders the same layout: a header, optional group pills and the grid of
 * source blocks.
 *
 * A tag may carry a group set, which is what makes the internal pills
 * (模型厂商 / 论文研究 / ...) follow the tag: the three default tags keep the
 * groups of the boards they replace, while a user-created tag starts flat.
 */

export interface BoardMeta {
  /** Board id: "all", "focus", a tag id or a legacy column id. */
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
  /** Static source ids (the AI and finance group sets). */
  sourceIds?: SourceID[]
  /** Legacy columns to pick up (the "other" group set). */
  columns?: readonly string[]
}

/** Model vendors, research, developer communities and tech media. */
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

/** Flash news, deep dives, quotes and overseas media. */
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

/** Domestic, international and sports coverage. */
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

/** The board that lists every source, tagged or not. */
export const ALL_BOARD: BoardMeta = {
  id: "all",
  navLabel: "全部",
  eyebrow: "全部 · 来源",
  title: "全部信号台",
  question: "所有源都在这里，按你自己的标签整理。",
  sourceVariant: "accent",
  itemSourceVariant: "neutral",
}

/** The upstream "关注" board, holding the favorited sources. */
export const FOCUS_BOARD: BoardMeta = {
  id: "focus",
  navLabel: "收藏",
  eyebrow: "收藏 · 关注",
  title: "收藏信号台",
  question: "你收藏的源，最新的信号都在这里。",
  sourceVariant: "accent",
  itemSourceVariant: "accent",
}

/** Board meta for a user tag. */
export function getTagBoardMeta(tag: SourceTag): BoardMeta {
  return {
    id: tag.id,
    navLabel: tag.name,
    eyebrow: `${tag.name} · 标签`,
    title: `${tag.name}信号台`,
    question: `「${tag.name}」标签下的源，最新信号都在这里。`,
    sourceVariant: "accent",
    itemSourceVariant: "accent",
  }
}

/** Board meta for the legacy upstream columns that stay routable. */
export function getLegacyBoardMeta(column: ColumnID): BoardMeta {
  const name = metadata[column]?.name ?? column
  return {
    id: column,
    navLabel: name,
    eyebrow: "NewsNow",
    title: name,
    question: "当前列收录的实时资讯。",
    sourceVariant: "accent",
    itemSourceVariant: "accent",
  }
}

export type BoardScope =
  | { kind: "all" }
  | { kind: "focus" }
  | { kind: "tag", tag: SourceTag }
  | { kind: "legacy", column: ColumnID }

/** Resolve a route segment into the board it should render. */
export function resolveBoardScope(column: string, prefs: SourcePrefs): BoardScope | null {
  if (column === "all") return { kind: "all" }
  if (column === "focus") return { kind: "focus" }
  const tag = prefs.tags.find(item => item.id === column)
  if (tag) return { kind: "tag", tag }
  const legacy = [...fixedColumnIds, ...hiddenColumns] as readonly string[]
  if (legacy.includes(column)) return { kind: "legacy", column: column as ColumnID }
  return null
}

/** The drag-order key of a board. */
export function boardScopeId(scope: BoardScope): string {
  switch (scope.kind) {
    case "all":
      return "all"
    case "focus":
      return "focus"
    case "tag":
      return scope.tag.id
    case "legacy":
      return scope.column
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
 * Group pills of a board. The groups follow the tag: a tag with a group set
 * keeps its groups, a tag without one lists its sources flat. Sources that
 * belong to no group land in a trailing "更多来源" group.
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

/** Apply the saved drag order to a board's source list. */
export function orderBoardSources(boardId: string, ids: SourceID[], prefs: SourcePrefs): SourceID[] {
  return applySourceOrder(boardId, ids, prefs)
}
