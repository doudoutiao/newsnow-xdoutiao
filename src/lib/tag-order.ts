import type { SourceTag } from "~/atoms/sourcePrefs"

/**
 * 📌 Tag ordering helpers for the top bar.
 * ---------------------------------------------------------------------------
 * The tag pills are draggable: a pill can be dropped before or after another
 * pill to change the order of the tag list. The order is the order of the
 * "tags" array in the stored preferences, which is the display order.
 */

/** 📌 Drag payload MIME type of a tag pill. */
export const TAG_DRAG_MIME = "application/x-newsnow-tag"

export type TagDropEdge = "before" | "after"

/**
 * 📌 Move one tag before/after another tag inside the tag list.
 *
 * The moved tag keeps its own properties, only its position changes.
 */
export function moveTagInList(
  tags: SourceTag[],
  fromId: string,
  toId: string,
  edge: TagDropEdge,
): SourceTag[] {
  if (fromId === toId) return tags
  const fromIndex = tags.findIndex(tag => tag.id === fromId)
  if (fromIndex === -1) return tags
  const without = tags.filter(tag => tag.id !== fromId)
  const targetIndex = without.findIndex(tag => tag.id === toId)
  if (targetIndex === -1) return tags
  const insertAt = edge === "before" ? targetIndex : targetIndex + 1
  const next = [...without]
  next.splice(insertAt, 0, tags[fromIndex])
  return next
}

/** 📌 Move a tag to the end of the tag list. */
export function moveTagToEnd(tags: SourceTag[], fromId: string): SourceTag[] {
  const index = tags.findIndex(tag => tag.id === fromId)
  if (index === -1 || index === tags.length - 1) return tags
  const next = [...tags]
  const [moved] = next.splice(index, 1)
  next.push(moved)
  return next
}
