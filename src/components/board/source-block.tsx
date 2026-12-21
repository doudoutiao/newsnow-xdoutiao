import type { DragEvent, ReactNode } from "react"
import { AlertTriangle, GripVertical, RefreshCw, Star } from "lucide-react"
import { sources } from "@shared/sources"
import type { SourceID } from "@shared/types"
import type { SignalItem } from "~/components/signalboard/types"
import { SourceIcon } from "~/components/source-icon"
import { Button } from "~/components/ui/button"
import { Skeleton } from "~/components/ui/skeleton"
import { cn } from "~/lib/utils"
import type { SourceState } from "~/hooks/useBoardSources"
import { useFocusWith } from "~/hooks/useFocus"
import { formatRelativeTime } from "~/lib/signal"
import { sourceAccentStyle } from "~/lib/source-accent"
import type { DropEdge } from "~/lib/source-order"

export interface SourceBlockDrag {
  dragging: boolean
  dropEdge: DropEdge | null
  onDragStart: (event: DragEvent<HTMLElement>) => void
  onDragOver: (event: DragEvent<HTMLElement>) => void
  onDragLeave: (event: DragEvent<HTMLElement>) => void
  onDrop: (event: DragEvent<HTMLElement>) => void
  onDragEnd: () => void
}

export interface SourceBlockProps {
  id: SourceID
  state: SourceState
  onRefresh: (id: SourceID) => void
  drag?: SourceBlockDrag
}

function statusText(state: SourceState): string {
  if (state.isPending && state.items.length === 0) return "加载中…"
  if (state.isError && state.items.length === 0) return "获取失败"
  if (state.isError) return "更新失败，显示上次数据"
  if (state.updatedTime) return `${formatRelativeTime(state.updatedTime)}更新`
  return state.items.length > 0 ? "已更新" : "暂无更新"
}

/**
 * 📌 Source block: one source per card in the board grid.
 * Header carries source identity, update state, a per-source refresh action,
 * the upstream favorite toggle and the drag handle; the body lists this
 * source's own items (hottest = ranked,
 * others = timeline). Every card wears its own monochromatic accent derived
 * from the source id: tinted card body, tinted header band, accent top bar,
 * tinted borders and dividers, icon frame, status dot, tag and rank badges.
 */
export function SourceBlock({ id, state, onRefresh, drag }: SourceBlockProps) {
  const source = sources[id]
  const { isFocused, toggleFocus } = useFocusWith(id)
  const items = state.items
  const isHottest = source?.type === "hottest"
  const currentState = state.isError && items.length === 0
    ? "error"
    : state.isPending && items.length === 0
      ? "loading"
      : items.length === 0
        ? "empty"
        : "ready"

  return (
    <article
      data-source-id={id}
      data-source-state={currentState}
      data-dragging={drag?.dragging ? "true" : undefined}
      data-drop={drag?.dropEdge ?? undefined}
      aria-busy={state.isFetching || undefined}
      style={sourceAccentStyle(id)}
      onDragOver={drag?.onDragOver}
      onDragLeave={drag?.onDragLeave}
      onDrop={drag?.onDrop}
      className={cn(
        "source-card source-block group relative flex h-[480px] min-w-0 flex-col overflow-hidden rounded-card border shadow-card",
        "transition-[transform,border-color,box-shadow] duration-hover ease-out",
        "hover:-translate-y-0.5 hover:shadow-lift",
      )}
    >
      <div aria-hidden className="h-[3px] w-full shrink-0 bg-src/80" />
      <header className="source-card-head flex items-start justify-between gap-2 border-b px-space-4 pb-space-3 pt-space-3">
        <div className="flex min-w-0 items-center gap-space-3">
          <SourceIcon id={id} name={source?.name ?? id} />
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-1.5">
              {source?.home
                ? (
                    <a
                      href={source.home}
                      target="_blank"
                      rel="noreferrer"
                      title={source.desc}
                      className="truncate text-panel font-semibold tracking-[-0.01em] text-ink transition-colors duration-fast ease-out hover:text-src-ink"
                    >
                      {source.name}
                    </a>
                  )
                : (
                    <span className="truncate text-panel font-semibold tracking-[-0.01em] text-ink">
                      {source?.name ?? id}
                    </span>
                  )}
              {source?.title
                ? (
                    <span className="source-block-pill max-w-[8em] shrink-0 truncate rounded-pill border border-src/50 bg-card px-1.5 py-0.5 text-micro text-src-ink">
                      {source.title}
                    </span>
                  )
                : null}
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-label text-ink-2">
              <span
                aria-hidden
                className={cn("size-1.5 shrink-0 rounded-full", state.isError ? "bg-warn" : "bg-src")}
              />
              <span className={cn("truncate", state.isError && "text-warn")}>{statusText(state)}</span>
              {items.length > 0
                ? (
                    <span className="shrink-0 text-micro tnum text-ink-2">
                      ·
                      {items.length}
                      {" "}
                      条
                    </span>
                  )
                : null}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onRefresh(id)}
            disabled={state.isFetching}
            title={`刷新 ${source?.name ?? id}`}
            aria-label={`刷新 ${source?.name ?? id}`}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-control text-ink-2 transition-[color,background-color,transform] duration-fast ease-out hover:bg-src/25 hover:text-src-ink disabled:opacity-50"
          >
            <RefreshCw className={cn("size-3.5 stroke-[1.5]", state.isFetching && "animate-spin")} aria-hidden />
          </button>
          {/* 📌 Upstream NewsNow favorite toggle: same slot, same fill/outline pair. */}
          <button
            type="button"
            onClick={toggleFocus}
            aria-pressed={isFocused}
            data-source-favorite
            title={isFocused ? `取消收藏 · 从看板移除 ${source?.name ?? id}` : `收藏 · 显示到看板 ${source?.name ?? id}`}
            aria-label={isFocused ? `取消收藏 ${source?.name ?? id}` : `收藏 ${source?.name ?? id}`}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-control text-src-ink transition-[color,background-color,transform] duration-fast ease-out hover:bg-src/25"
          >
            <Star className={cn("size-4 stroke-[1.5]", isFocused && "fill-current")} aria-hidden />
          </button>
          {drag
            ? (
                <button
                  type="button"
                  draggable
                  onDragStart={drag.onDragStart}
                  onDragEnd={drag.onDragEnd}
                  title={`拖动排序 ${source?.name ?? id}`}
                  aria-label={`拖动排序 ${source?.name ?? id}`}
                  className="inline-flex size-7 cursor-grab items-center justify-center rounded-control text-ink-2 transition-[color,background-color,transform] duration-fast ease-out hover:bg-src/25 hover:text-src-ink active:cursor-grabbing"
                >
                  <GripVertical className="size-3.5 stroke-[1.5]" aria-hidden />
                </button>
              )
            : null}
        </div>
      </header>

      {items.length === 0
        ? (
            <div className="min-h-0 flex-1">
              <SourceBodyState state={state} onRetry={() => onRefresh(id)} />
            </div>
          )
        : (
            <div className="min-h-0 flex-1 overflow-y-auto px-space-2 pb-space-3 pt-space-2">
              {isHottest ? <HottestList items={items} /> : <TimelineList items={items} />}
            </div>
          )}
    </article>
  )
}

function SourceBodyState({ state, onRetry }: { state: SourceState, onRetry: () => void }) {
  if (state.isPending || (state.isFetching && !state.isError)) {
    return (
      <div className="flex flex-col gap-4 px-space-4 py-space-4" aria-label="加载中">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-14" />
            </div>
            <Skeleton className="h-4 w-[94%]" />
            {index % 2 === 0 ? <Skeleton className="h-4 w-[68%]" /> : null}
          </div>
        ))}
      </div>
    )
  }

  if (state.isError) {
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-2.5 px-6 py-8 text-center">
        <span className="grid size-9 place-items-center rounded-control border border-down/30 bg-down/10 text-down">
          <AlertTriangle className="size-4 stroke-[1.4]" aria-hidden />
        </span>
        <span className="text-base font-medium text-ink">获取失败</span>
        <p className="max-w-[32ch] text-label leading-relaxed text-ink-2">
          {state.errorMessage || "该来源暂时无法拉取。"}
        </p>
        <Button variant="default" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5 stroke-[1.5]" aria-hidden />
          重试
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-1.5 px-6 py-8 text-center">
      <span className="text-base font-medium text-ink-2">暂无条目</span>
      <p className="text-label text-ink-2">该来源当前没有返回内容</p>
    </div>
  )
}

function ItemLink({
  item,
  className,
  children,
}: {
  item: SignalItem
  className?: string
  children: ReactNode
}) {
  if (item.url) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        title={item.hover}
        className={className}
      >
        {children}
      </a>
    )
  }
  return <div title={item.hover} className={className}>{children}</div>
}

function HottestList({ items }: { items: SignalItem[] }) {
  return (
    <ol className="flex flex-col gap-0.5">
      {items.map((item, index) => (
        <li key={item.id}>
          <ItemLink
            item={item}
            className="group/item flex items-start gap-2.5 rounded-inner px-2 py-2 transition-colors duration-fast ease-out hover:bg-src/[0.12]"
          >
            <span className="mt-px grid size-5 shrink-0 place-items-center rounded-md bg-src/25 text-micro tnum text-ink">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium leading-[1.55] text-ink">
                {item.title}
              </span>
              {item.extra || (item.diff !== undefined && item.diff !== 0)
                ? (
                    <span className="mt-1 flex items-center gap-1.5 text-label text-ink-2">
                      {item.extra ? <span className="truncate">{item.extra}</span> : null}
                      {item.diff !== undefined && item.diff !== 0
                        ? (
                            <span
                              className={cn(
                                "shrink-0 text-micro tnum",
                                item.diff > 0 ? "text-up" : "text-down",
                              )}
                            >
                              {item.diff > 0 ? `+${item.diff}` : item.diff}
                            </span>
                          )
                        : null}
                    </span>
                  )
                : null}
            </span>
          </ItemLink>
        </li>
      ))}
    </ol>
  )
}

function TimelineList({ items }: { items: SignalItem[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((item) => {
        const hasMeta = Boolean(item.createdAt || item.extra)
        return (
          <li key={item.id} className="border-b source-card-line last:border-b-0">
            <ItemLink
              item={item}
              className="group/item block rounded-inner px-2 py-2.5 transition-colors duration-fast ease-out hover:bg-src/[0.12]"
            >
              {hasMeta
                ? (
                    <span className="flex items-center gap-1.5 text-label text-ink-2">
                      {item.createdAt
                        ? <span className="shrink-0">{formatRelativeTime(item.createdAt)}</span>
                        : null}
                      {item.extra ? <span className="truncate text-micro">{item.extra}</span> : null}
                    </span>
                  )
                : null}
              <span
                className={cn(
                  "block text-[13.5px] font-medium leading-[1.55] text-ink",
                  hasMeta && "mt-1",
                )}
              >
                {item.title}
              </span>
              {item.md
                ? (
                    <span className="mt-1.5 line-clamp-2 block text-label leading-[1.6] text-ink-2">
                      {item.md}
                    </span>
                  )
                : null}
            </ItemLink>
          </li>
        )
      })}
    </ul>
  )
}
