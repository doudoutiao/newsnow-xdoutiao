import type { SourceID } from "@shared/types"
import type { Update } from "./types"

/**
 * 📌 Favorited sources, stored in the shared primitive metadata atom under the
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

/** 📌 The board that is currently open ("focus" or a tag id). */
export const currentColumnIDAtom = atom<string>("")

/** 📌 Whether the "More" source manager dialog is open. */
export const sourceManagerOpenAtom = atom(false)

/**
 * 📌 The tag whose name field should be focused, set right after a tag was
 * created so the user can name it without hunting for the row.
 */
export const focusTagIdAtom = atom<string | null>(null)

export const goToTopAtom = atom({
  ok: false,
  el: undefined as HTMLElement | undefined,
  fn: undefined as (() => void) | undefined,
})
