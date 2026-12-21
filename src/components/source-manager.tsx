import { useEffect, useMemo, useRef, useState } from "react"
import { useAtom, useAtomValue } from "jotai"
import { useNavigate } from "@tanstack/react-router"
import { ExternalLink, LogIn, LogOut, Minus, Plus, RotateCcw, Search, Star, X } from "lucide-react"
import { Homepage, Version } from "@shared/consts"
import pinyin from "@shared/pinyin.json"
import { sources } from "@shared/sources"
import type { SourceCategory, SourceID } from "@shared/types"
import { focusSourcesAtom, sourceManagerOpenAtom } from "~/atoms"
import {
  EMPTY_SOURCE_PREFS,
  getCatalogSourceIds,
  getEffectiveCategory,
  sourcePrefsAtom,
} from "~/atoms/sourcePrefs"
import { FilterTabs } from "~/components/signalboard/filter-tabs"
import { SourceIcon } from "~/components/source-icon"
import { Button } from "~/components/ui/button"
import { sourceAccentStyle } from "~/lib/source-accent"
import { useLogin } from "~/hooks/useLogin"
import { useFocus } from "~/hooks/useFocus"
import { cn } from "~/lib/utils"

const CATEGORIES: SourceCategory[] = ["ai", "finance", "other"]
const CATEGORY_LABELS: Record<SourceCategory, string> = {
  ai: "AI",
  finance: "金融",
  other: "其他",
}
const CATEGORY_DOT: Record<SourceCategory, string> = {
  ai: "bg-accent",
  finance: "bg-money",
  other: "bg-muted",
}

interface Row {
  id: SourceID
  name: string
  title?: string
  desc?: string
  category: SourceCategory
  hidden: boolean
  keywords: string
}

/**
 * "More" dialog: one place to add / remove sources and move them between
 * the three boards (AI / Finance / Other). Classification changes are stored
 * as local overrides on top of shared/sources.json and take effect immediately.
 */
export function SourceManager() {
  const [open, setOpen] = useAtom(sourceManagerOpenAtom)
  const [prefs, setPrefs] = useAtom(sourcePrefsAtom)
  const { loggedIn, login, logout, userInfo, enableLogin } = useLogin()
  const navigate = useNavigate()
  const focusSources = useAtomValue(focusSourcesAtom)
  const { toggleFocus, isFocused } = useFocus()

  const [query, setQuery] = useState("")
  const [categoryTab, setCategoryTab] = useState<"all" | SourceCategory>("all")
  const [onlyHidden, setOnlyHidden] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Global Cmd/Ctrl+K shortcut toggles the dialog, keeping the old search shortcut.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen(current => !current)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [setOpen])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
      window.clearTimeout(timer)
    }
  }, [open, setOpen])

  const rows = useMemo<Row[]>(() => {
    return getCatalogSourceIds().map((id) => {
      const source = sources[id]
      const keywordParts = [
        id,
        source.name,
        source.title ?? "",
        (pinyin as Record<string, string>)[id] ?? "",
      ]
      return {
        id,
        name: source.name,
        title: source.title,
        desc: source.desc,
        category: getEffectiveCategory(id, prefs),
        hidden: prefs.hidden.includes(id),
        keywords: keywordParts.join(" ").toLowerCase(),
      }
    })
  }, [prefs])

  const counts = useMemo(() => {
    const result: Record<SourceCategory, number> = { ai: 0, finance: 0, other: 0 }
    for (const row of rows) result[row.category] += 1
    return result
  }, [rows])

  const hiddenCount = prefs.hidden.length

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (categoryTab !== "all" && row.category !== categoryTab) return false
      if (onlyHidden && !row.hidden) return false
      if (needle && !row.keywords.includes(needle)) return false
      return true
    })
  }, [categoryTab, onlyHidden, query, rows])

  const tabs = [
    { id: "all", label: "全部", count: rows.length },
    { id: "ai", label: "AI", count: counts.ai },
    { id: "finance", label: "金融", count: counts.finance },
    { id: "other", label: "其他", count: counts.other },
  ]

  const assignCategory = (id: SourceID, category: SourceCategory) => {
    setPrefs(prev => ({
      ...prev,
      categories: { ...prev.categories, [id]: category },
      // Assigning a category also brings a removed source back onto its board.
      hidden: prev.hidden.filter(item => item !== id),
    }))
  }

  const toggleHidden = (id: SourceID) => {
    setPrefs(prev => ({
      ...prev,
      hidden: prev.hidden.includes(id)
        ? prev.hidden.filter(item => item !== id)
        : [...prev.hidden, id],
    }))
  }

  const resetPrefs = () => {
    setPrefs(EMPTY_SOURCE_PREFS)
  }

  const hasCustomPrefs = Object.keys(prefs.categories).length > 0
    || prefs.hidden.length > 0
    || Object.values(prefs.order).some(list => list.length > 0)

  if (!open) return null

  return (
    <div
      className="sb-backdrop-enter fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-sm sm:p-8"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false)
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="source-manager-title"
        className="sb-panel-enter my-auto flex max-h-[min(88vh,840px)] w-full max-w-[780px] flex-col overflow-hidden rounded-card border border-line bg-card shadow-pop"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-space-5 pb-space-4 pt-space-5">
          <div className="min-w-0">
            <h2 id="source-manager-title" className="text-title font-semibold tracking-[-0.01em] text-ink">
              更多
            </h2>
            <p className="mt-1 text-dense text-muted">
              添加或管理新闻源，并把它们归入 AI、金融、其他三类看板之一。
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate({ to: "/c/$column", params: { column: "focus" } })
              }}
              title="查看收藏的来源"
              aria-label="查看收藏的来源"
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-card px-2.5 text-label text-ink-2 transition-[color,background-color,border-color,transform] duration-fast ease-out hover:border-line-strong hover:text-ink"
            >
              <Star className="size-3.5 stroke-[1.5]" aria-hidden />
              收藏
              <span className="text-micro tnum text-muted">{focusSources.length}</span>
            </button>
            <button
              type="button"
              aria-label="关闭"
              onClick={() => setOpen(false)}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-muted transition-[color,background-color,transform] duration-fast ease-out hover:bg-soft hover:text-ink"
            >
              <X className="size-4 stroke-[1.5]" aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-space-3 border-b border-line px-space-5 py-space-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 stroke-[1.5] text-muted"
              aria-hidden
            />
            <input
              ref={inputRef}
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="搜索来源名称、标题或拼音…"
              aria-label="搜索来源"
              className="h-9 w-full rounded-control border border-line bg-page pl-9 pr-3 text-dense text-ink placeholder:text-muted focus:border-accent/40 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <FilterTabs
              tabs={tabs}
              value={categoryTab}
              onValueChange={id => setCategoryTab(id as "all" | SourceCategory)}
              label="来源分类筛选"
              size="sm"
            />
            <button
              type="button"
              onClick={() => setOnlyHidden(value => !value)}
              aria-pressed={onlyHidden}
              title="只查看已从看板移出的来源"
              className={cn(
                "inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-pill border px-2.5 text-label transition-colors duration-fast ease-out",
                onlyHidden
                  ? "border-accent/25 bg-accent/[0.09] text-ink"
                  : "border-line bg-card text-muted hover:border-line-strong hover:text-ink-2",
              )}
            >
              已移出
              <span className="text-micro tnum text-muted">{hiddenCount}</span>
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-space-5 py-space-3">
          {filteredRows.length === 0
            ? (
                <p className="py-10 text-center text-dense text-muted">
                  没有匹配的来源
                </p>
              )
            : (
                <ul className="flex flex-col gap-1.5">
                  {filteredRows.map(row => (
                    <li
                      key={row.id}
                      style={sourceAccentStyle(row.id)}
                      className="flex flex-col gap-2 rounded-inner border border-line bg-page/40 px-3 py-2.5 transition-[border-color,background-color] duration-fast ease-out hover:border-src/50 hover:bg-src/[0.06] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <SourceIcon id={row.id} name={row.name} className="size-7 rounded-md text-micro" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-dense font-medium text-ink">{row.name}</span>
                            {row.title
                              ? (
                                  <span className="truncate text-label text-muted">{row.title}</span>
                                )
                              : null}
                            {row.hidden
                              ? (
                                  <span className="rounded bg-ink/[0.06] px-1.5 py-0.5 text-micro text-muted">
                                    已移出
                                  </span>
                                )
                              : null}
                          </div>
                          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-micro text-muted">
                            <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", CATEGORY_DOT[row.category])} />
                            <span className="shrink-0">{CATEGORY_LABELS[row.category]}</span>
                            {row.desc
                              ? (
                                  <span className="truncate">
                                    ·
                                    {row.desc}
                                  </span>
                                )
                              : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
                        <div
                          role="group"
                          aria-label={`${row.name} 的分类`}
                          className="flex items-center rounded-pill border border-line bg-card p-0.5"
                        >
                          {CATEGORIES.map((category) => {
                            const active = row.category === category
                            return (
                              <button
                                key={category}
                                type="button"
                                aria-pressed={active}
                                onClick={() => assignCategory(row.id, category)}
                                className={cn(
                                  "h-6 rounded-pill px-2 text-micro transition-colors duration-fast ease-out",
                                  active
                                    ? category === "finance"
                                      ? "bg-money/10 text-ink"
                                      : category === "ai"
                                        ? "bg-accent/10 text-ink"
                                        : "bg-soft text-ink"
                                    : "text-muted hover:text-ink-2",
                                )}
                              >
                                {CATEGORY_LABELS[category]}
                              </button>
                            )
                          })}
                        </div>

                        <Button
                          variant={row.hidden ? "accent" : "ghost"}
                          size="sm"
                          className="h-7 px-2.5 text-micro"
                          onClick={() => toggleHidden(row.id)}
                          title={row.hidden ? "添加回看板" : "从看板移出"}
                        >
                          {row.hidden
                            ? <Plus className="size-3 stroke-[1.6]" aria-hidden />
                            : <Minus className="size-3 stroke-[1.6]" aria-hidden />}
                          {row.hidden ? "添加" : "移出"}
                        </Button>

                        {/* Upstream NewsNow favorite toggle, as in its source list. */}
                        <button
                          type="button"
                          onClick={() => toggleFocus(row.id)}
                          aria-pressed={isFocused(row.id)}
                          data-source-favorite
                          title={isFocused(row.id) ? `取消收藏 ${row.name}` : `收藏 ${row.name}`}
                          aria-label={isFocused(row.id) ? `取消收藏 ${row.name}` : `收藏 ${row.name}`}
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-control text-src-ink transition-colors duration-fast ease-out hover:bg-src/15"
                        >
                          <Star className={cn("size-4 stroke-[1.5]", isFocused(row.id) && "fill-current")} aria-hidden />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-space-5 py-space-3 text-label text-muted">
          <div className="flex flex-wrap items-center gap-2">
            <span>分类与显示偏好保存在本机</span>
            {hasCustomPrefs
              ? (
                  <button
                    type="button"
                    onClick={resetPrefs}
                    className="inline-flex items-center gap-1 rounded-control px-2 py-1 text-label text-muted transition-colors duration-fast ease-out hover:bg-soft hover:text-ink-2"
                  >
                    <RotateCcw className="size-3 stroke-[1.5]" aria-hidden />
                    恢复默认
                  </button>
                )
              : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={Homepage}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-label text-muted transition-colors duration-fast ease-out hover:bg-soft hover:text-ink-2"
            >
              <ExternalLink className="size-3.5 stroke-[1.5]" aria-hidden />
              GitHub
            </a>
            <span className="text-micro text-muted">
              v
              {Version}
            </span>
            {enableLogin
              ? (
                  loggedIn
                    ? (
                        <button
                          type="button"
                          onClick={logout}
                          className="inline-flex items-center gap-1.5 rounded-control border border-line px-2.5 py-1 text-label text-ink-2 transition-colors duration-fast ease-out hover:border-line-strong hover:text-ink"
                        >
                          <LogOut className="size-3.5 stroke-[1.5]" aria-hidden />
                          {userInfo.name ? `退出 ${userInfo.name}` : "退出登录"}
                        </button>
                      )
                    : (
                        <button
                          type="button"
                          onClick={login}
                          className="inline-flex items-center gap-1.5 rounded-control border border-line px-2.5 py-1 text-label text-ink-2 transition-colors duration-fast ease-out hover:border-line-strong hover:text-ink"
                        >
                          <LogIn className="size-3.5 stroke-[1.5]" aria-hidden />
                          GitHub 登录
                        </button>
                      )
                )
              : null}
          </div>
        </div>
      </div>
    </div>
  )
}
