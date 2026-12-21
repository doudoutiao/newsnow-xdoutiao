import type { SourceID } from "@shared/types"
import type { Update } from "./types"

/**
 * Favorited sources, stored in the shared primitive metadata atom under the
 * localStorage "metadata" key - the same place upstream keeps them.
 */
export const focusSourcesAtom = atom((get) => {
  return get(primitiveMetadataAtom).data.focus
}, (get, set, update: Update<SourceID[]>) => {
  const _ = update instanceof Function ? update(get(focusSourcesAtom)) : update
  set(primitiveMetadataAtom, {
    updatedTime: Date.now(),
    action: "manual",
    data: {
      ...get(primitiveMetadataAtom).data,
      focus: _,
    },
  })
})

/** The board that is currently open ("all", "focus", a tag id or a column). */
export const currentColumnIDAtom = atom<string>("all")

/** Whether the "More" source manager dialog is open. */
export const sourceManagerOpenAtom = atom(false)

export const goToTopAtom = atom({
  ok: false,
  el: undefined as HTMLElement | undefined,
  fn: undefined as (() => void) | undefined,
})
