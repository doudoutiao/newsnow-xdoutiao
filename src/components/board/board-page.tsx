import { useEffect, useMemo, useState } from "react"
import type { DragEvent } from "react"
import { useAtom, useAtomValue } from "jotai"
import { RefreshCw } from "lucide-react"
import { useTitle } from "react-use"
import { fixedColumnIds, metadata } from "@shared/metadata"
import type { ColumnID, FixedColumnID, SourceID } from "@shared/types"
import { currentColumnIDAtom, sourceManagerOpenAtom } from "~/atoms"
import { primitiveMetadataAtom } from "~/atoms/primitiveMetadataAtom"
import {
  applySourceOrder,
  getBoardSourceIds,
  isCategoryBoardColumn,
  sourcePrefsAtom,
} from "~/atoms/sourcePrefs"
import { SourceBlock } from "~/components/board/source-block"
import { SourceGridSkeleton } from "~/components/board/source-block-skeleton"
import { BoardHeader } from "~/components/signalboard/board-header"
import { EmptyState, ErrorState, StaleOverlay } from "~/components/signalboard/empty-state"
import { type FilterTab, FilterTabs } from "~/components/signalboard/filter-tabs"
import { RefreshProgress } from "~/components/signalboard/refresh-progress"
import { StaggerGrid } from "~/components/signalboard/stagger-grid"
import { Button } from "~/components/ui/button"
import { getBoardGroups, getBoardMeta } from "~/config/boards"
import { useBoardSources } from "~/hooks/useBoardSources"
import { formatUpdated, sourceDisplayName } from "~/lib/signal"
import { type DropEdge, SOURCE_DRAG_MIME, reorderVisibleSourceIds } from "~/lib/source-order"
import { cn } from "~/lib/utils"

/**
 * One board page: board header + category pills + a source-block grid
 * (one card per source, in the original NewsNow layout). Shared by AI / Finance /
 * Other and by legacy column URLs.
 *
 * Cards can be dragged by their handle to reorder within a board; the order is
 * saved per column in sourcePrefs.order. Dropping a card on a top-bar board tab
 * moves it to that category (handled in Topbar).
 */
export function BoardPage({ column }: { column: ColumnID }) {
  const fallbackName = metadata[column]?.name ?? column
  const meta = getBoardMeta(column, fallbackName)

  useTitle(`NewsNow | ${meta.title}`)

  const [, setCurrentColumnID] = useAtom(currentColumnIDAtom)
  useEffect(() => {
    setCurrentColumnID(column)
  }, [column, setCurrentColumnID])

  const [, setSourceManagerOpen] = useAtom(sourceManagerOpenAtom)
  const [prefs, setPrefs] = useAtom(sourcePrefsAtom)
  const primitiveMetadata = useAtomValue(primitiveMetadataAtom)

  const sourceIds = useMemo<SourceID[]>(() => {
    if (isCategoryBoardColumn(column)) return getBoardSourceIds(column, prefs)
    if (!(fixedColumnIds as readonly string[]).includes(column)) {
      return applySourceOrder(column, metadata[column].sources, prefs)
    }
    return applySourceOrder(column, primitiveMetadata.data[column as FixedColumnID] ?? [], prefs)
  }, [column, prefs, primitiveMetadata])

  const groups = useMemo(() => getBoardGroups(column, sourceIds), [column, sourceIds])
  const data = useBoardSources(sourceIds)

  const [activeTab, setActiveTab] = useState("all")

  useEffect(() => {
    if (activeTab !== "all" && !groups.some(group => group.id === activeTab)) setActiveTab("all")
  }, [activeTab, groups])

  const activeGroup = groups.find(group => group.id === activeTab)
  const visibleSourceIds = useMemo(() => {
    if (!activeGroup) return sourceIds
    const allowed = new Set<SourceID>(activeGroup.sourceIds)
    return sourceIds.filter(id => allowed.has(id))
  }, [activeGroup, sourceIds])

  // Drag reorder state: id being dragged and the card/edge currently hovered.
  const [dragId, setDragId] = useState<SourceID | null>(null)
  const [dropTarget, setDropTarget] = useState<{ id: SourceID, edge: DropEdge } | null>(null)

  useEffect(() => {
    setDragId(null)
    setDropTarget(null)
  }, [column, activeTab])

  const hasSourceDrag = (event: DragEvent<HTMLElement>) =>
    Array.from(event.dataTransfer.types).includes(SOURCE_DRAG_MIME)

  const edgeFromEvent = (event: DragEvent<HTMLElement>): DropEdge => {
    const rect = event.currentTarget.getBoundingClientRect()
    return event.clientX < rect.left + rect.width / 2 ? "before" : "after"
  }

  const handleDragStart = (id: SourceID, event: DragEvent<HTMLElement>) => {
    event.dataTransfer.setData(SOURCE_DRAG_MIME, id)
    event.dataTransfer.setData("text/plain", id)
    event.dataTransfer.effectAllowed = "move"
    setDragId(id)
    setDropTarget(null)
  }

  const handleDragOver = (id: SourceID, event: DragEvent<HTMLElement>) => {
    if (!hasSourceDrag(event)) return
    if (dragId === id) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    const edge = edgeFromEvent(event)
    setDropTarget(prev => (prev && prev.id === id && prev.edge === edge ? prev : { id, edge }))
  }

  const handleDragLeave = (id: SourceID, event: DragEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null
    if (next && event.currentTarget.contains(next)) return
    setDropTarget(prev => (prev?.id === id ? null : prev))
  }

  const handleDrop = (id: SourceID, event: DragEvent<HTMLElement>) => {
    if (!hasSourceDrag(event)) return
    event.preventDefault()
    const fromId = (dragId ?? event.dataTransfer.getData(SOURCE_DRAG_MIME)) as SourceID
    setDragId(null)
    setDropTarget(null)
    if (!fromId || fromId === id) return
    const edge = dropTarget?.id === id ? dropTarget.edge : edgeFromEvent(event)
    const nextFull = reorderVisibleSourceIds(sourceIds, visibleSourceIds, fromId, id, edge)
    if (nextFull === sourceIds) return
    setPrefs(prev => ({ ...prev, order: { ...prev.order, [column]: nextFull } }))
  }

  const handleDragEnd = () => {
    setDragId(null)
    setDropTarget(null)
  }

  // The catch-all group ("all") is the board itself, so it never becomes a
  // second pill next to the "全部" pill - that would duplicate the tab key.
  const tabs: FilterTab[] = useMemo(() => [{
    id: "all",
    label: "全部",
    count: data.items.length,
  }, ...groups.filter(group => group.id !== "all").map(group => ({
    id: group.id,
    label: group.label,
    count: group.sourceIds.reduce((sum, id) => sum + (data.stateById.get(id)?.items.length ?? 0), 0),
  }))], [data.items.length, data.stateById, groups])

  const hasSources = sourceIds.length > 0
  const allFailed = hasSources && !data.loading && !data.refreshing && data.failed.length === sourceIds.length
  const stale = data.items.length > 0 && data.failed.length === sourceIds.length
  const loading = data.loading && data.items.length === 0
  const updatedText = formatUpdated(data.fetchedAt, data.refreshing)

  const headerExtra = (
    <>
      <Button
        variant="default"
        size="sm"
        className="h-[30px]"
        onClick={data.refresh}
        disabled={data.refreshing || !hasSources}
        title="刷新当前看板的来源"
      >
        <RefreshCw className={cn("size-3.5 stroke-[1.5]", data.refreshing && "animate-spin")} aria-hidden />
        {data.refreshing ? "刷新中" : "刷新"}
      </Button>

      {data.failed.length > 0 && data.items.length > 0
        ? (
            <span
              title={data.failed.map(source => `${sourceDisplayName(source.id)}：${source.message}`).join("\n")}
              className="inline-flex h-[30px] cursor-help items-center gap-1.5 rounded-pill border border-warn/30 bg-warn/10 px-3 text-dense text-warn"
            >
              {data.failed.length}
              {" "}
              个来源拉取失败
            </span>
          )
        : null}
    </>
  )

  return (
    <section className="w-full">
      <RefreshProgress active={data.refreshing} />
      <BoardHeader
        eyebrow={meta.eyebrow}
        title={meta.title}
        question={meta.question}
        updated={updatedText}
        live={hasSources && !allFailed && !stale}
      >
        {headerExtra}
        {tabs.length > 1
          ? <FilterTabs tabs={tabs} value={activeTab} onValueChange={setActiveTab} />
          : null}
      </BoardHeader>

      <StaleOverlay stale={stale}>
        {!hasSources
          ? (
              <EmptyState
                title="当前看板暂无来源"
                description="可以在「更多」里把来源归入这个看板，或恢复默认分类。"
                actionLabel="打开更多"
                onAction={() => setSourceManagerOpen(true)}
              />
            )
          : allFailed
            ? (
                <ErrorState
                  description={
                    data.errorMessage
                      ? `无法拉取最新信号：${data.errorMessage}。请确认 NewsNow 服务已启动后重试。`
                      : "无法拉取最新信号。请确认 NewsNow 服务已启动后重试。"
                  }
                  onRetry={data.reload}
                />
              )
            : loading
              ? <SourceGridSkeleton count={Math.min(10, sourceIds.length)} />
              : visibleSourceIds.length === 0
                ? (
                    <EmptyState
                      title="当前分类暂无来源"
                      description="这个分类下没有可显示的来源，可以查看全部来源。"
                      actionLabel="查看全部"
                      onAction={() => setActiveTab("all")}
                    />
                  )
                : (
                    <StaggerGrid>
                      {visibleSourceIds.map((id) => {
                        const state = data.stateById.get(id)
                        if (!state) return null
                        return (
                          <SourceBlock
                            key={id}
                            id={id}
                            state={state}
                            onRefresh={data.refreshOne}
                            drag={{
                              dragging: dragId === id,
                              dropEdge: dropTarget?.id === id ? dropTarget.edge : null,
                              onDragStart: event => handleDragStart(id, event),
                              onDragOver: event => handleDragOver(id, event),
                              onDragLeave: event => handleDragLeave(id, event),
                              onDrop: event => handleDrop(id, event),
                              onDragEnd: handleDragEnd,
                            }}
                          />
                        )
                      })}
                    </StaggerGrid>
                  )}
      </StaleOverlay>
    </section>
  )
}
