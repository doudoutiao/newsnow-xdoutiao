import type { SourceID } from "@shared/types"

/** 📌 Drag payload MIME type shared by source cards and the top-bar board tabs. */
export const SOURCE_DRAG_MIME = "application/x-newsnow-source"

export type DropEdge = "before" | "after"

/** 📌 Move one id before/after another id inside a flat list. */
export function moveSourceInList(
  ids: SourceID[],
  fromId: SourceID,
  toId: SourceID,
  edge: DropEdge,
): SourceID[] {
  if (fromId === toId) return ids
  const without = ids.filter(id => id !== fromId)
  const targetIndex = without.indexOf(toId)
  if (targetIndex === -1) return ids
  const insertAt = edge === "before" ? targetIndex : targetIndex + 1
  const next = [...without]
  next.splice(insertAt, 0, fromId)
  return next
}

/**
 * 📌 Reorder the visible (filtered) subset and map it back onto the full board
 * order, so ids hidden by an active category pill keep their slots.
 */
export function reorderVisibleSourceIds(
  fullIds: SourceID[],
  visibleIds: SourceID[],
  fromId: SourceID,
  toId: SourceID,
  edge: DropEdge,
): SourceID[] {
  const nextVisible = moveSourceInList(visibleIds, fromId, toId, edge)
  if (nextVisible === visibleIds) return fullIds
  const visibleSet = new Set(visibleIds)
  let cursor = 0
  return fullIds.map(id => (visibleSet.has(id) ? nextVisible[cursor++] : id))
}
