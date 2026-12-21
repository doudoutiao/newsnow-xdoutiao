import { useEffect, useMemo, useState } from "react"
import type { DragEvent } from "react"
import { useAtom, useAtomValue } from "jotai"
import { RefreshCw } from "lucide-react"
import { useTitle } from "react-use"
import type { SourceID } from "@shared/types"
import { currentColumnIDAtom, focusSourcesAtom, sourceManagerOpenAtom } from "~/atoms"
import { getTagSourceIds, sourcePrefsAtom } from "~/atoms/sourcePrefs"
import { SourceBlock } from "~/components/board/source-block"
import { SourceGridSkeleton } from "~/components/board/source-block-skeleton"
import { BoardHeader } from "~/components/signalboard/board-header"
import { EmptyState, ErrorState, StaleOverlay } from "~/components/signalboard/empty-state"
import { type FilterTab, FilterTabs } from "~/components/signalboard/filter-tabs"
import { RefreshProgress } from "~/components/signalboard/refresh-progress"
import { StaggerGrid } from "~/components/signalboard/stagger-grid"
import { Button } from "~/components/ui/button"
import { brandTitle } from "~/config/brand"
import {
  FOCUS_BOARD,
  boardScopeId,
  getBoardGroups,
  getTagBoardMeta,
  orderBoardSources,
  resolveBoardScope,
} from "~/config/boards"
import { useBoardSources } from "~/hooks/useBoardSources"
import { useCreateTag } from "~/hooks/useCreateTag"
import { formatUpdated, sourceDisplayName } from "~/lib/signal"
import { type DropEdge, SOURCE_DRAG_MIME, reorderVisibleSourceIds } from "~/lib/source-order"
import { cn } from "~/lib/utils"

/**
 * 📌 One board page: board header + group pills + a source-block grid
 * (one card per source, in the original NewsNow layout). Shared by the
 * favorite board and the user tag boards.
 *
 * A board only ever loads the sources of its own scope: a tag board asks for
 * the sources of that tag, never the whole catalog. A tag without sources
 * therefore renders an onboarding state and issues no request at all.
 *
 * Cards can be dragged by their handle to reorder within a board; the order is
 * saved per board id in sourcePrefs.order. Dropping a card on a top-bar tag
 * pill adds that source to the tag (handled in Topbar).
 */
export function BoardPage({ column }: { column: string }) {
  const [, setCurrentColumnID] = useAtom(currentColumnIDAtom)
  useEffect(() => {
    setCurrentColumnID(column)
  }, [column, setCurrentColumnID])

  const [, setSourceManagerOpen] = useAtom(sourceManagerOpenAtom)
  const [prefs, setPrefs] = useAtom(sourcePrefsAtom)
  const focusSources = useAtomValue(focusSourcesAtom)
  const { createTag } = useCreateTag({ openManager: true })

  const scope = useMemo(() => resolveBoardScope(column, prefs), [column, prefs])

  const meta = useMemo(() => {
    if (!scope) return null
    if (scope.kind === "focus") return FOCUS_BOARD
    return getTagBoardMeta(scope.tag)
  }, [scope])

  const boardId = scope ? boardScopeId(scope) : column

  useTitle(brandTitle(meta?.title))

  // 📌 The favorite star is the single switch for "shows up on a board": a tag
  // 📌 board lists the sources that belong to the tag AND are favorited, and
  // 📌 unfavoriting a source takes it off every board at once.
  const favoriteIds = useMemo(() => new Set(focusSources), [focusSources])

  const memberIds = useMemo<SourceID[]>(
    () => (scope && scope.kind === "tag" ? getTagSourceIds(scope.tag.id, prefs) : []),
    [scope, prefs],
  )

  const sourceIds = useMemo<SourceID[]>(() => {
    if (!scope) return []
    if (scope.kind === "focus") return orderBoardSources("focus", focusSources, prefs)
    const visible = memberIds.filter(id => favoriteIds.has(id))
    return orderBoardSources(scope.tag.id, visible, prefs)
  }, [scope, prefs, memberIds, favoriteIds, focusSources])

  const groups = useMemo(() => (scope ? getBoardGroups(scope, sourceIds) : []), [scope, sourceIds])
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

  // 📌 Drag reorder state: id being dragged and the card/edge currently hovered.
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
    // 📌 "copyMove" so a card can also be dropped on a top-bar tag pill, which
    // 📌 copies the source into that tag instead of moving it.
    event.dataTransfer.effectAllowed = "copyMove"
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
    setPrefs(prev => ({ ...prev, order: { ...prev.order, [boardId]: nextFull } }))
  }

  const handleDragEnd = () => {
    setDragId(null)
    setDropTarget(null)
  }

  const tabs: FilterTab[] = useMemo(() => [{
    id: "all",
    label: "全部",
    count: data.items.length,
  }, ...groups.map(group => ({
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

  if (!scope || !meta) {
    return (
      <section className="w-full">
        <EmptyState
          title="标签不存在"
          description="这个标签可能已经被删除，去「更多」里重新创建一个吧。"
          actionLabel="打开更多"
          onAction={() => setSourceManagerOpen(true)}
          secondaryActionLabel="新建标签"
          onSecondaryAction={() => createTag()}
        />
      </section>
    )
  }

  // 📌 Two empty states for a tag board: the tag holds no source at all, or it
  // 📌 holds sources that are not favorited yet.
  const emptyCopy = scope.kind === "focus"
    ? {
        title: "还没有收藏的来源",
        description: "在任意源卡片上点星标即可收藏。收藏过的源会出现在这里，也会出现在它所属的标签看板上。",
        actionLabel: "打开更多",
        secondaryActionLabel: "新建标签",
      }
    : memberIds.length === 0
      ? {
          title: `「${scope.tag.name}」标签下还没有源`,
          description: "在「更多」里给源勾选这个标签，勾选即加入并自动收藏，这个看板就会出现它的最新条目。",
          actionLabel: "添加源",
          secondaryActionLabel: "新建标签",
        }
      : {
          title: `「${scope.tag.name}」标签下的源还没收藏`,
          description: "只有收藏过的源才会上看板。在「更多」里点星标收藏，收藏后就会出现在这里。",
          actionLabel: "打开更多",
          secondaryActionLabel: "新建标签",
        }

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
                title={emptyCopy.title}
                description={emptyCopy.description}
                actionLabel={emptyCopy.actionLabel}
                onAction={() => setSourceManagerOpen(true)}
                secondaryActionLabel={emptyCopy.secondaryActionLabel}
                onSecondaryAction={() => createTag()}
              />
            )
          : allFailed
            ? (
                <ErrorState
                  description={
                    data.errorMessage
                      ? `无法拉取最新信号：${data.errorMessage}。请确认小豆条资讯台服务已启动后重试。`
                      : "无法拉取最新信号。请确认小豆条资讯台服务已启动后重试。"
                  }
                  onRetry={data.reload}
                />
              )
            : loading
              ? <SourceGridSkeleton count={Math.min(10, sourceIds.length)} />
              : visibleSourceIds.length === 0
                ? (
                    <EmptyState
                      title="当前分组暂无来源"
                      description="这个分组下没有可显示的来源，切换到其他分组看看。"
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
