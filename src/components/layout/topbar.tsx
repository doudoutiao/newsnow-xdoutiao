import { useEffect, useState } from "react"
import type { DragEvent } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { useAtom, useAtomValue } from "jotai"
import { Moon, MoreHorizontal, Sun } from "lucide-react"
import { sources } from "@shared/sources"
import type { SourceID } from "@shared/types"
import { sourceManagerOpenAtom } from "~/atoms"
import { sourcePrefsAtom } from "~/atoms/sourcePrefs"
import { useTheme } from "~/hooks/useTheme"
import { SOURCE_DRAG_MIME } from "~/lib/source-order"
import { cn } from "~/lib/utils"

/**
 * Top bar: brand, the "all" board and the user's tag pills, the light/dark
 * theme toggle and the "More" source manager trigger.
 *
 * Tag pills are also drop targets: dragging a source card onto a tag adds
 * that source to the tag. A source may live in several tags at once, so the
 * drop only adds the membership and never removes the other ones.
 */
export function Topbar() {
  const { isDark, toggleTheme } = useTheme()
  const [managerOpen, setManagerOpen] = useAtom(sourceManagerOpenAtom)
  const [, setPrefs] = useAtom(sourcePrefsAtom)
  const tags = useAtomValue(sourcePrefsAtom).tags
  const pathname = useRouterState({ select: state => state.location.pathname })
  const [dragOverTag, setDragOverTag] = useState<string | null>(null)

  const currentColumn = pathname === "/"
    ? "all"
    : pathname.startsWith("/c/")
      ? pathname.slice(3).split("/")[0]
      : null

  const isActive = (column: string) =>
    pathname === `/c/${column}` || (column === "all" && pathname === "/")

  const hasSourceDrag = (event: DragEvent<HTMLElement>) =>
    Array.from(event.dataTransfer.types).includes(SOURCE_DRAG_MIME)

  // A drag can end outside any pill; listen globally so the highlight never sticks.
  useEffect(() => {
    const clear = () => setDragOverTag(null)
    window.addEventListener("dragend", clear)
    window.addEventListener("drop", clear)
    return () => {
      window.removeEventListener("dragend", clear)
      window.removeEventListener("drop", clear)
    }
  }, [])

  const handleTagDragOver = (tagId: string, event: DragEvent<HTMLAnchorElement>) => {
    if (!hasSourceDrag(event)) return
    if (tagId === currentColumn) {
      event.dataTransfer.dropEffect = "none"
      setDragOverTag(null)
      return
    }
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
    setDragOverTag(prev => (prev === tagId ? prev : tagId))
  }

  const handleTagDragLeave = (event: DragEvent<HTMLAnchorElement>) => {
    const next = event.relatedTarget as Node | null
    if (next && event.currentTarget.contains(next)) return
    setDragOverTag(null)
  }

  const handleTagDrop = (tagId: string, event: DragEvent<HTMLAnchorElement>) => {
    if (!hasSourceDrag(event)) return
    event.preventDefault()
    setDragOverTag(null)
    const id = event.dataTransfer.getData(SOURCE_DRAG_MIME) as SourceID
    if (!id || !(sources as Record<string, unknown>)[id]) return
    setPrefs((prev) => {
      const current = prev.tagMembership[tagId] ?? []
      if (current.includes(id)) return prev
      return {
        ...prev,
        tagMembership: {
          ...prev.tagMembership,
          [tagId]: [...current, id],
        },
        // Tagging a source brings it back onto the boards if it was removed.
        hidden: prev.hidden.filter(item => item !== id),
      }
    })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1640px] items-center justify-between gap-2 px-space-4 sm:px-space-6 lg:px-space-8">
        <Link to="/" className="flex min-w-0 shrink items-center gap-space-3" aria-label="NewsNow 首页">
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
          <span className="hidden truncate text-[14px] font-medium tracking-[-0.01em] text-ink sm:inline">NewsNow</span>
          <span className="hidden text-label text-muted md:inline">每日信号台</span>
        </Link>

        <nav aria-label="标签切换" className="flex min-w-0 shrink items-center gap-0.5 overflow-x-auto sm:gap-1">
          <Link
            to="/"
            aria-current={isActive("all") ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-pill px-2.5 py-1.5 text-label transition-colors duration-fast ease-out sm:px-3 sm:text-dense",
              isActive("all")
                ? "bg-soft text-ink"
                : "text-muted hover:bg-soft/70 hover:text-ink-2",
            )}
          >
            全部
          </Link>
          {tags.map((tag) => {
            const active = isActive(tag.id)
            const dropActive = dragOverTag === tag.id
            return (
              <Link
                key={tag.id}
                to="/c/$column"
                params={{ column: tag.id }}
                aria-current={active ? "page" : undefined}
                onDragOver={event => handleTagDragOver(tag.id, event)}
                onDragLeave={handleTagDragLeave}
                onDrop={event => handleTagDrop(tag.id, event)}
                className={cn(
                  "whitespace-nowrap rounded-pill px-2.5 py-1.5 text-label transition-colors duration-fast ease-out sm:px-3 sm:text-dense",
                  active
                    ? "bg-soft text-ink"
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
