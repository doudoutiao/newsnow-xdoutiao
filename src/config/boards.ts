import { sources } from "@shared/sources"
import type { ColumnID, SourceID } from "@shared/types"
import { COLUMN_TO_CATEGORY, type CategoryBoardColumn } from "~/atoms/sourcePrefs"

/**
 * Three-board configuration: AI (tech column) / Finance (finance column) /
 * Other (every remaining source).
 * ---------------------------------------------------------------------------
 * Only these three entries are exposed in the top navigation. Category filter
 * groups are a presentation-layer grouping: AI / Finance reuse the groups
 * verified with real data in SignalBoard; Other groups by the legacy `column`
 * field (domestic / international / sports), and any unmatched source falls
 * into an extra "More sources" group so no source is ever lost.
 */

/**
 * Board columns that can be rendered as a board page: the three top-level
 * boards plus the upstream "focus" column, which lists the favorited sources.
 */
export type BoardColumnId = CategoryBoardColumn | "focus"

export interface BoardMeta {
  id: BoardColumnId
  navLabel: string
  eyebrow: string
  title: string
  question: string
  sourceVariant: "accent" | "money"
  itemSourceVariant: "accent" | "money" | "neutral"
}

export const BOARDS: Record<CategoryBoardColumn, BoardMeta & { id: CategoryBoardColumn }> = {
  tech: {
    id: "tech",
    navLabel: "AI",
    eyebrow: "AI · 科技",
    title: "AI 信号台",
    question: "过去 24 小时，哪些 AI 方向的信号值得先看？",
    sourceVariant: "accent",
    itemSourceVariant: "accent",
  },
  finance: {
    id: "finance",
    navLabel: "金融",
    eyebrow: "金融 · 市场",
    title: "金融信号台",
    question: "今天哪些市场信号发生了变化，变化来自哪里？",
    sourceVariant: "money",
    itemSourceVariant: "money",
  },
  other: {
    id: "other",
    navLabel: "其他",
    eyebrow: "综合 · 资讯",
    title: "综合信号台",
    question: "除了 AI 与金融，今天还有哪些值得关注的资讯？",
    sourceVariant: "accent",
    itemSourceVariant: "neutral",
  },
}

export const NAV_BOARDS: (BoardMeta & { id: CategoryBoardColumn })[] = [BOARDS.tech, BOARDS.finance, BOARDS.other]

/**
 * Favorites board: the upstream "关注" column, rendered with this project's
 * board layout. Its sources come from the shared primitive metadata atom
 * (localStorage "metadata"), the same place upstream keeps them.
 */
export const FOCUS_BOARD: BoardMeta = {
  id: "focus",
  navLabel: "收藏",
  eyebrow: "收藏 · 关注",
  title: "收藏信号台",
  question: "你收藏的源，最新的信号都在这里。",
  sourceVariant: "accent",
  itemSourceVariant: "accent",
}

export interface SourceGroup {
  id: string
  label: string
  sourceIds: SourceID[]
}

const AI_GROUPS: SourceGroup[] = [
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
  {
    id: "research",
    label: "论文研究",
    sourceIds: ["signal-arxiv-ai", "aihot"],
  },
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

const FINANCE_GROUPS: SourceGroup[] = [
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
  {
    id: "market",
    label: "行情",
    sourceIds: ["xueqiu-hotstock"],
  },
  {
    id: "overseas",
    label: "海外媒体",
    sourceIds: ["signal-cnbc", "signal-marketwatch", "signal-investing"],
  },
]

const OTHER_GROUP_DEFS = [
  { id: "domestic", label: "国内", columns: ["china"] },
  { id: "international", label: "国际", columns: ["world"] },
  { id: "sports", label: "体育", columns: ["sports"] },
  { id: "extra", label: "更多来源", columns: [] },
] as const

/**
 * Filter groups for the current board:
 *  - AI / Finance: fixed groups, with unmatched sources collected into "More sources";
 *  - Other: grouped by legacy column into domestic / international / sports / more sources.
 */
export function getBoardGroups(column: ColumnID, boardSourceIds: SourceID[]): SourceGroup[] {
  const boardSet = new Set(boardSourceIds)
  if (column !== "tech" && column !== "finance" && column !== "other") {
    return boardSourceIds.length
      ? [{ id: "all", label: "全部来源", sourceIds: boardSourceIds }]
      : []
  }

  const groups: SourceGroup[] = []
  const assigned = new Set<SourceID>()

  if (column === "other") {
    for (const def of OTHER_GROUP_DEFS) {
      if (def.id === "extra") continue
      const ids = boardSourceIds.filter((id) => {
        if (assigned.has(id)) return false
        const sourceColumn = sources[id]?.column
        return sourceColumn && (def.columns as readonly string[]).includes(sourceColumn)
      })
      if (ids.length) {
        ids.forEach(id => assigned.add(id))
        groups.push({ id: def.id, label: def.label, sourceIds: ids })
      }
    }
  } else {
    const defs = column === "tech" ? AI_GROUPS : FINANCE_GROUPS
    for (const def of defs) {
      const ids = def.sourceIds.filter(id => boardSet.has(id) && !assigned.has(id))
      if (ids.length) {
        ids.forEach(id => assigned.add(id))
        groups.push({ ...def, sourceIds: ids })
      }
    }
  }

  const leftover = boardSourceIds.filter(id => !assigned.has(id))
  if (leftover.length) {
    groups.push({ id: "extra", label: "更多来源", sourceIds: leftover })
  }

  return groups
}

export function getBoardMeta(column: ColumnID, fallbackName: string): BoardMeta {
  if (column === "tech" || column === "finance" || column === "other") return BOARDS[column]
  if (column === "focus") return FOCUS_BOARD
  return {
    id: column as CategoryBoardColumn,
    navLabel: fallbackName,
    eyebrow: "NewsNow",
    title: fallbackName,
    question: "当前列收录的实时资讯。",
    sourceVariant: "accent",
    itemSourceVariant: "accent",
  }
}

export function categoryOfColumn(column: ColumnID) {
  if (column === "tech" || column === "finance" || column === "other") {
    return COLUMN_TO_CATEGORY[column]
  }
  return undefined
}
