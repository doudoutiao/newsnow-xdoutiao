import { useEffect, useRef, useState } from "react"
import type { DragEvent } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { useAtom, useAtomValue } from "jotai"
import { Moon, MoreHorizontal, Plus, Sun } from "lucide-react"
import { sources } from "@shared/sources"
import type { SourceID } from "@shared/types"
import { sourceManagerOpenAtom } from "~/atoms"
import { BRAND_EN, BRAND_ZH } from "~/config/brand"
import { MAX_TAGS, sourcePrefsAtom } from "~/atoms/sourcePrefs"
import { Button } from "~/components/ui/button"
import { useCreateTag } from "~/hooks/useCreateTag"
import { useFocus } from "~/hooks/useFocus"
import { useTheme } from "~/hooks/useTheme"
import { SOURCE_DRAG_MIME } from "~/lib/source-order"
import { TAG_DRAG_MIME, type TagDropEdge, moveTagInList, moveTagToEnd } from "~/lib/tag-order"
import { cn } from "~/lib/utils"

/**
 * 📌 Top bar: brand, the user's tag pills, the light/dark theme toggle and the
 * "More" source manager trigger.
 *
 * The navigation holds the tags only - there is no global "all" board, so a
 * fresh install opens on an onboarding guide instead of a full catalog. The
 * new-tag entry next to the pills is highlighted while no tag holds a source.
 *
 * Tag pills are also drop targets: dragging a source card onto a tag adds
 * that source to the tag. A source may live in several tags at once, so the
 * drop only adds the membership and never removes the other ones.
 */
export function Topbar() {
  const { isDark, toggleTheme } = useTheme()
  const [managerOpen, setManagerOpen] = useAtom(sourceManagerOpenAtom)
  const [, setPrefs] = useAtom(sourcePrefsAtom)
  const prefs = useAtomValue(sourcePrefsAtom)
  const tags = prefs.tags
  const pathname = useRouterState({ select: state => state.location.pathname })
  const [dragOverTag, setDragOverTag] = useState<string | null>(null)
  // 📌 Tag reorder drag: the pill being dragged and the pill it would land on.
  const [dragTagId, setDragTagId] = useState<string | null>(null)
  const [tagDropTarget, setTagDropTarget] = useState<{ id: string, edge: TagDropEdge } | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const pointerXRef = useRef(0)
  // 📌 A drag must not open the board: the click that follows a drag is ignored.
  const suppressClickRef = useRef(false)
  const { createTag, atLimit } = useCreateTag({ openManager: true })
  const { focus } = useFocus()

  const pathColumn = pathname.startsWith("/c/") ? pathname.slice(3).split("/")[0] : null
  // 📌 The home route opens the first tag, so that pill stays highlighted there.
  const activeTagId = pathColumn ?? (pathname === "/" ? tags[0]?.id ?? null : null)

  const isActive = (tagId: string) => activeTagId === tagId

  // 📌 While no tag holds a source the app is still empty, so the new-tag entry
  // 📌 is highlighted to make the first step obvious.
  const isEmpty = tags.length === 0
    || tags.every(tag => (prefs.tagMembership[tag.id] ?? []).length === 0)

  const hasSourceDrag = (event: DragEvent<HTMLElement>) =>
    Array.from(event.dataTransfer.types).includes(SOURCE_DRAG_MIME)

  const hasTagDrag = (event: DragEvent<HTMLElement>) =>
    Array.from(event.dataTransfer.types).includes(TAG_DRAG_MIME)

  // 📌 A drag can end outside any pill; listen globally so the highlight never sticks.
  useEffect(() => {
    const clear = () => {
      setDragOverTag(null)
      setDragTagId(null)
      setTagDropTarget(null)
    }
    window.addEventListener("dragend", clear)
    window.addEventListener("drop", clear)
    return () => {
      window.removeEventListener("dragend", clear)
      window.removeEventListener("drop", clear)
    }
  }, [])

  /**
   * 📌 Which side of the hovered pill the dragged tag would be inserted on.
   */
  const tagEdgeFromEvent = (event: DragEvent<HTMLElement>): TagDropEdge => {
    const rect = event.currentTarget.getBoundingClientRect()
    return event.clientX < rect.left + rect.width / 2 ? "before" : "after"
  }

  const handleTagDragStart = (tagId: string, event: DragEvent<HTMLAnchorElement>) => {
    event.dataTransfer.setData(TAG_DRAG_MIME, tagId)
    event.dataTransfer.setData("text/plain", tagId)
    event.dataTransfer.effectAllowed = "move"
    setDragTagId(tagId)
    setTagDropTarget(null)
  }

  const handleTagDragEnd = () => {
    suppressClickRef.current = true
    window.setTimeout(() => {
      suppressClickRef.current = false
    }, 400)
    setDragTagId(null)
    setTagDropTarget(null)
  }

  const handleTagDragOver = (tagId: string, event: DragEvent<HTMLAnchorElement>) => {
    // 📌 A pill dragged over another pill reorders the tag list.
    if (hasTagDrag(event)) {
      event.preventDefault()
      event.dataTransfer.dropEffect = "move"
      pointerXRef.current = event.clientX
      const edge = tagEdgeFromEvent(event)
      setTagDropTarget(prev => (prev && prev.id === tagId && prev.edge === edge ? prev : { id: tagId, edge }))
      return
    }
    if (!hasSourceDrag(event)) return
    if (tagId === activeTagId) {
      event.dataTransfer.dropEffect = "none"
      setDragOverTag(null)
      return
    }
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
    setDragOverTag(prev => (prev === tagId ? prev : tagId))
  }

  const handleTagDragLeave = (tagId: string, event: DragEvent<HTMLAnchorElement>) => {
    const next = event.relatedTarget as Node | null
    if (next && event.currentTarget.contains(next)) return
    setDragOverTag(null)
    setTagDropTarget(prev => (prev?.id === tagId ? null : prev))
  }

  const handleTagDrop = (tagId: string, event: DragEvent<HTMLAnchorElement>) => {
    // 📌 A pill dropped on another pill moves it in the tag list.
    if (hasTagDrag(event)) {
      event.preventDefault()
      const fromId = (dragTagId ?? event.dataTransfer.getData(TAG_DRAG_MIME)) as string
      const edge = tagDropTarget?.id === tagId ? tagDropTarget.edge : tagEdgeFromEvent(event)
      setDragTagId(null)
      setTagDropTarget(null)
      if (!fromId || fromId === tagId) return
      setPrefs((prev) => {
        const tags = moveTagInList(prev.tags, fromId, tagId, edge)
        if (tags === prev.tags) return prev
        return { ...prev, tags }
      })
      return
    }
    if (!hasSourceDrag(event)) return
    event.preventDefault()
    setDragOverTag(null)
    const id = event.dataTransfer.getData(SOURCE_DRAG_MIME) as SourceID
    if (!id || !(sources as Record<string, unknown>)[id]) return
    const added = !(prefs.tagMembership[tagId] ?? []).includes(id)
    setPrefs((prev) => {
      const current = prev.tagMembership[tagId] ?? []
      if (current.includes(id)) return prev
      return {
        ...prev,
        tagMembership: {
          ...prev.tagMembership,
          [tagId]: [...current, id],
        },
      }
    })
    // 📌 A source that joins a tag is favorited as well, so it shows up on that
    // 📌 board right away.
    if (added) focus(id)
  }

  /**
   * 📌 Dropping a pill on the empty space of the tag bar moves it to the end.
   */
  const handleNavDragOver = (event: DragEvent<HTMLElement>) => {
    if (!hasTagDrag(event)) return
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    pointerXRef.current = event.clientX
  }

  const handleNavDrop = (event: DragEvent<HTMLElement>) => {
    if (!hasTagDrag(event)) return
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    const fromId = (dragTagId ?? event.dataTransfer.getData(TAG_DRAG_MIME)) as string
    setDragTagId(null)
    setTagDropTarget(null)
    if (!fromId) return
    setPrefs((prev) => {
      const tags = moveTagToEnd(prev.tags, fromId)
      if (tags === prev.tags) return prev
      return { ...prev, tags }
    })
  }

  // 📌 Auto-scroll the tag bar while a pill is dragged near its edges, so a long
  // 📌 tag list can be reordered without leaving the bar.
  useEffect(() => {
    if (!dragTagId) return
    const nav = navRef.current
    if (!nav) return
    let frame = 0
    const step = () => {
      const rect = nav.getBoundingClientRect()
      const x = pointerXRef.current
      if (x < rect.left + 56) nav.scrollLeft -= 14
      else if (x > rect.right - 56) nav.scrollLeft += 14
      frame = window.requestAnimationFrame(step)
    }
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [dragTagId])

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1640px] items-center justify-between gap-2 px-space-4 sm:px-space-6 lg:px-space-8">
        <Link to="/" className="flex min-w-0 shrink items-center gap-space-3" aria-label={`${BRAND_ZH} 首页`}>
          <span
            aria-hidden
            className="grid size-7 shrink-0 place-items-center rounded-control border border-line bg-soft text-accent"
          >
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="M3 13h4l3-8 4 16 3-8h4" />
            </svg>
          </span>
          <span className="hidden min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-ink sm:inline">{BRAND_ZH}</span>
          <span className="hidden truncate text-label text-muted lg:inline">{BRAND_EN}</span>
        </Link>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
          <nav
            ref={navRef}
            aria-label="标签切换"
            className="flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1"
            onDragOver={handleNavDragOver}
            onDrop={handleNavDrop}
          >
            {tags.map((tag) => {
              const active = isActive(tag.id)
              const dropActive = dragOverTag === tag.id
              const dragging = dragTagId === tag.id
              const dropEdge = tagDropTarget?.id === tag.id ? tagDropTarget.edge : null
              return (
                <Link
                  key={tag.id}
                  to="/c/$column"
                  params={{ column: tag.id }}
                  aria-current={active ? "page" : undefined}
                  draggable
                  data-tag-id={tag.id}
                  data-dragging={dragging ? "true" : undefined}
                  data-drop-edge={dropEdge ?? undefined}
                  onDragStart={event => handleTagDragStart(tag.id, event)}
                  onDragEnd={handleTagDragEnd}
                  onClick={(event) => {
                    // 📌 Dragging a pill reorders the tag list, it never opens a board.
                    if (!suppressClickRef.current) return
                    event.preventDefault()
                    event.stopPropagation()
                    suppressClickRef.current = false
                  }}
                  onDragOver={event => handleTagDragOver(tag.id, event)}
                  onDragLeave={event => handleTagDragLeave(tag.id, event)}
                  onDrop={event => handleTagDrop(tag.id, event)}
                  className={cn(
                    "tag-pill whitespace-nowrap rounded-pill px-2.5 py-1.5 text-label transition-colors duration-fast ease-out sm:px-3 sm:text-dense",
                    dragging ? "cursor-grabbing" : "",
                    active
                      ? "bg-soft text-ink"
                      : dropEdge
                        ? "bg-accent/10 text-ink"
                        : dropActive
                          ? "bg-accent/15 text-ink ring-1 ring-accent/40"
                          : "text-muted hover:bg-soft/70 hover:text-ink-2",
                  )}
                >
                  {tag.name}
                </Link>
              )
            })}
          </nav>

          <Button
            type="button"
            variant={isEmpty ? "accent" : "outline"}
            size="sm"
            onClick={() => createTag()}
            disabled={atLimit}
            title={atLimit ? `标签数量已达上限（${MAX_TAGS} 个）` : "新建一个标签"}
            className={cn(
              "h-8 shrink-0 gap-1.5",
              isEmpty ? "px-3 text-dense font-medium" : "px-2.5 text-label",
            )}
          >
            <Plus className="size-3.5 stroke-[1.5]" aria-hidden />
            新建标签
          </Button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            data-theme-toggle
            aria-label={isDark ? "切换到浅色模式" : "切换到深色模式"}
            title={isDark ? "切换到浅色模式" : "切换到深色模式"}
            className="inline-flex size-8 items-center justify-center rounded-control text-muted transition-[color,background-color,transform] duration-fast ease-out hover:bg-soft hover:text-ink"
          >
            {isDark
              ? <Sun className="size-4 stroke-[1.5]" aria-hidden />
              : <Moon className="size-4 stroke-[1.5]" aria-hidden />}
          </button>

          <button
            type="button"
            onClick={() => setManagerOpen(true)}
            data-source-manager-trigger
            aria-haspopup="dialog"
            aria-expanded={managerOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-card px-2.5 text-label text-ink-2 transition-[color,background-color,border-color,transform] duration-fast ease-out hover:border-line-strong hover:text-ink sm:px-3 sm:text-dense"
          >
            <MoreHorizontal className="size-4 stroke-[1.5]" aria-hidden />
            更多
          </button>
        </div>
      </div>
    </header>
  )
}
