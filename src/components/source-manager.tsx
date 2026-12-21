import { useEffect, useMemo, useRef, useState } from "react"
import { useAtom, useAtomValue } from "jotai"
import { useNavigate } from "@tanstack/react-router"
import { Check, ExternalLink, LogIn, LogOut, Minus, Plus, RotateCcw, Search, Star, X } from "lucide-react"
import { Homepage, Version } from "@shared/consts"
import pinyin from "@shared/pinyin.json"
import { sources } from "@shared/sources"
import type { SourceID } from "@shared/types"
import { focusSourcesAtom, focusTagIdAtom, sourceManagerOpenAtom } from "~/atoms"
import {
  MAX_TAGS,
  type SourceTag,
  getCatalogSourceIds,
  sourcePrefsAtom,
} from "~/atoms/sourcePrefs"
import { FilterTabs } from "~/components/signalboard/filter-tabs"
import { SourceIcon } from "~/components/source-icon"
import { Button } from "~/components/ui/button"
import { sourceAccentStyle } from "~/lib/source-accent"
import { useCreateTag } from "~/hooks/useCreateTag"
import { useLogin } from "~/hooks/useLogin"
import { useFocus } from "~/hooks/useFocus"
import { cn } from "~/lib/utils"

/** Filter id of the sources that belong to no tag at all. */
const UNTAGGED_FILTER = "untagged"

interface Row {
  id: SourceID
  name: string
  title?: string
  desc?: string
  hidden: boolean
  tagIds: string[]
  keywords: string
}

/**
 * "More" dialog: one place to manage tags, to add / remove sources and to
 * assign sources to tags.
 *
 * Tag membership is multi-select - a source can live in several tags at once -
 * so every row carries one toggle per tag. The tag list above lets the user
 * rename, delete and create tags; at most MAX_TAGS tags are kept.
 */
export function SourceManager() {
  const [open, setOpen] = useAtom(sourceManagerOpenAtom)
  const [prefs, setPrefs] = useAtom(sourcePrefsAtom)
  const { loggedIn, login, logout, userInfo, enableLogin } = useLogin()
  const navigate = useNavigate()
  const focusSources = useAtomValue(focusSourcesAtom)
  const { toggleFocus, isFocused } = useFocus()

  const [query, setQuery] = useState("")
  const [tagFilter, setTagFilter] = useState("all")
  const [onlyHidden, setOnlyHidden] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const focusTagId = useAtomValue(focusTagIdAtom)
  const [, setFocusTagId] = useAtom(focusTagIdAtom)

  const tags = prefs.tags
  const { createTag, atLimit } = useCreateTag()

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
    const timer = window.setTimeout(() => {
      // A freshly created tag keeps the focus on its name field.
      const active = document.activeElement
      if (active instanceof HTMLInputElement && active.dataset.tagId) return
      inputRef.current?.focus()
    }, 30)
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
        hidden: prefs.hidden.includes(id),
        tagIds: tags.filter(tag => (prefs.tagMembership[tag.id] ?? []).includes(id)).map(tag => tag.id),
        keywords: keywordParts.join(" ").toLowerCase(),
      }
    })
  }, [prefs, tags])

  const counts = useMemo(() => {
    const result: Record<string, number> = {}
    for (const tag of tags) {
      result[tag.id] = rows.filter(row => row.tagIds.includes(tag.id)).length
    }
    return result
  }, [rows, tags])

  const hiddenCount = prefs.hidden.length

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (tagFilter === UNTAGGED_FILTER) {
        if (row.tagIds.length > 0) return false
      } else if (tagFilter !== "all" && !row.tagIds.includes(tagFilter)) {
        return false
      }
      if (onlyHidden && !row.hidden) return false
      if (needle && !row.keywords.includes(needle)) return false
      return true
    })
  }, [onlyHidden, query, rows, tagFilter])

  const untaggedCount = rows.filter(row => row.tagIds.length === 0).length

  const tabs = [
    { id: "all", label: "全部来源", count: rows.length },
    { id: UNTAGGED_FILTER, label: "未归类", count: untaggedCount },
    ...tags.map(tag => ({ id: tag.id, label: tag.name, count: counts[tag.id] ?? 0 })),
  ]

  // A tag that was just created gets its name field focused, so it can be
  // renamed without hunting for the right row.
  useEffect(() => {
    if (!open || !focusTagId) return
    const input = document.querySelector(`[data-tag-id="${focusTagId}"]`)
    if (input instanceof HTMLInputElement) {
      input.focus()
      input.select()
    }
    setFocusTagId(null)
  }, [focusTagId, open, setFocusTagId])

  const renameTag = (tagId: string, name: string) => {
    const next = name.trim()
    if (!next) return
    setPrefs(prev => ({
      ...prev,
      tags: prev.tags.map(tag => (tag.id === tagId ? { ...tag, name: next } : tag)),
    }))
  }

  const deleteTag = (tagId: string) => {
    setPrefs((prev) => {
      const tagMembership = { ...prev.tagMembership }
      delete tagMembership[tagId]
      const order = { ...prev.order }
      delete order[tagId]
      return {
        ...prev,
        tags: prev.tags.filter(tag => tag.id !== tagId),
        tagMembership,
        order,
      }
    })
    setTagFilter(current => (current === tagId ? "all" : current))
  }

  const toggleSourceTag = (sourceId: SourceID, tagId: string) => {
    setPrefs((prev) => {
      const current = prev.tagMembership[tagId] ?? []
      const next = current.includes(sourceId)
        ? current.filter(item => item !== sourceId)
        : [...current, sourceId]
      return {
        ...prev,
        tagMembership: { ...prev.tagMembership, [tagId]: next },
        // Tagging a source brings it back onto the boards if it was removed.
        hidden: next.includes(sourceId)
          ? prev.hidden.filter(item => item !== sourceId)
          : prev.hidden,
      }
    })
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
    setPrefs(prev => ({
      ...prev,
      hidden: [],
      order: {},
    }))
  }

  const hasCustomPrefs = prefs.hidden.length > 0
    || Object.values(prefs.order).some(list => list.length > 0)
    || tags.some(tag => !(prefs.tagMembership[tag.id] ?? []).length)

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
              管理标签，并把新闻源分配到一个或多个标签。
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
          <div className="flex items-center justify-between gap-2">
            <span className="text-label font-medium text-ink">标签</span>
            <span className="text-micro tnum text-muted">
              {tags.length}
              {" "}
              /
              {" "}
              {MAX_TAGS}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            {tags.map(tag => (
              <div key={tag.id} className="flex items-center gap-2">
                <TagNameInput tag={tag} onCommit={name => renameTag(tag.id, name)} />
                <span className="w-14 shrink-0 text-right text-micro tnum text-muted">
                  {counts[tag.id] ?? 0}
                  {" "}
                  个源
                </span>
                <button
                  type="button"
                  onClick={() => deleteTag(tag.id)}
                  title={`删除标签 ${tag.name}`}
                  aria-label={`删除标签 ${tag.name}`}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-control text-muted transition-[color,background-color,transform] duration-fast ease-out hover:bg-soft hover:text-ink"
                >
                  <X className="size-3.5 stroke-[1.5]" aria-hidden />
                </button>
              </div>
            ))}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => createTag()}
                disabled={atLimit}
                title={atLimit ? `标签数量已达上限（${MAX_TAGS} 个）` : "新建一个标签"}
                className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-page px-2.5 text-label text-ink-2 transition-[color,background-color,border-color,transform] duration-fast ease-out hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-line disabled:hover:text-ink-2"
              >
                <Plus className="size-3.5 stroke-[1.5]" aria-hidden />
                新建标签
              </button>
              {atLimit
                ? (
                    <span className="text-micro text-muted">
                      已达上限（
                      {MAX_TAGS}
                      {" "}
                      个），先删除一个标签再新建
                    </span>
                  )
                : null}
            </div>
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
              value={tagFilter}
              onValueChange={setTagFilter}
              label="标签筛选"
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
                          {row.desc
                            ? (
                                <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-micro text-muted">
                                  <span className="truncate">{row.desc}</span>
                                </div>
                              )
                            : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 pl-9 sm:pl-0">
                        <div
                          role="group"
                          aria-label={`${row.name} 的标签`}
                          className="flex flex-wrap items-center gap-1"
                        >
                          {tags.map((tag) => {
                            const checked = row.tagIds.includes(tag.id)
                            return (
                              <button
                                key={tag.id}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                onClick={() => toggleSourceTag(row.id, tag.id)}
                                title={(checked ? "从 " : "加入 ") + tag.name}
                                className={cn(
                                  "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-pill border px-2 text-micro transition-colors duration-fast ease-out",
                                  checked
                                    ? "border-accent/30 bg-accent/10 text-ink"
                                    : "border-line bg-card text-muted hover:border-line-strong hover:text-ink-2",
                                )}
                              >
                                {checked ? <Check className="size-2.5 stroke-[2]" aria-hidden /> : null}
                                {tag.name}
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
            <span>标签与显示偏好保存在本机</span>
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

/**
 * Tag name field. The draft is kept locally so the tag is not renamed while
 * the user is still typing (an empty name would drop the tag).
 */
function TagNameInput({ tag, onCommit }: { tag: SourceTag, onCommit: (name: string) => void }) {
  const [value, setValue] = useState(tag.name)

  useEffect(() => {
    setValue(tag.name)
  }, [tag.name])

  const commit = () => {
    const next = value.trim()
    if (next && next !== tag.name) onCommit(next)
    else setValue(tag.name)
  }

  return (
    <input
      value={value}
      onChange={event => setValue(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault()
          commit()
        }
      }}
      aria-label={`标签名称 ${tag.name}`}
      data-tag-id={tag.id}
      className="h-8 min-w-0 flex-1 rounded-control border border-line bg-page px-2.5 text-dense text-ink focus:border-accent/40 focus:outline-none"
    />
  )
}
