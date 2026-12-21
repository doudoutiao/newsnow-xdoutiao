import { useState } from "react"
import type { SyntheticEvent } from "react"
import type { SourceID } from "@shared/types"
import { sourceAccentStyle } from "~/lib/source-accent"
import { cn } from "~/lib/utils"

/**
 * 📌 Source icon
 * ---------------------------------------------------------------------------
 * Mirrors the upstream NewsNow card header: a 32px circle that shows the
 * source icon as it is, with no frame around it and no letter sitting behind
 * the image.
 *
 * - The image is drawn with `object-contain`, so wide wordmarks (FreeBuf and
 *   friends) stay fully legible instead of being cropped into an unreadable
 *   blob by `cover`, while square icons render exactly like upstream.
 * - The first letter of the source name is rendered only when the icon file is
 *   genuinely missing, i.e. after both the full id and the base id failed to
 *   load. It is never painted underneath a loaded icon.
 * - The per-source monochromatic accent is used as a very light wash behind
 *   the icon. It never redraws, tints or frames the glyph itself.
 */

export type SourceIconVariant = "plain" | "tinted"

/**
 * 🎨 Icon treatment in use.
 * - "plain"  - upstream look: a bare circle, the icon keeps its own colors.
 * - "tinted" - the same circle with a faint per-source accent wash behind it.
 *
 * Switch this constant to compare the two treatments; everything else stays
 * the same.
 */
export const SOURCE_ICON_VARIANT: SourceIconVariant = "tinted"

export function SourceIcon({
  id,
  name,
  className,
}: {
  id: SourceID
  name: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  /**
   * 📌 Try the icon of the full source id first, then fall back to the icon of
   * the base id (sub sources such as `36kr-quick` reuse `36kr.png`).
   */
  function handleError(event: SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget
    if (img.dataset.fallback === "1") {
      setFailed(true)
      return
    }
    img.dataset.fallback = "1"
    img.src = `/icons/${id.split("-")[0]}.png`
  }

  return (
    <span
      style={sourceAccentStyle(id)}
      className={cn(
        "relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full text-label font-medium text-src-ink",
        SOURCE_ICON_VARIANT === "tinted" && "bg-src/12",
        className,
      )}
    >
      {failed
        ? (
            <span aria-hidden className="leading-none">
              {name.slice(0, 1)}
            </span>
          )
        : (
            <img
              src={`/icons/${id}.png`}
              alt=""
              aria-hidden
              loading="lazy"
              draggable={false}
              onError={handleError}
              className="pointer-events-none size-full object-contain"
            />
          )}
    </span>
  )
}
