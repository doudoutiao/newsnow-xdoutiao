import { useCallback, useMemo } from "react"
import { useAtom } from "jotai"
import type { SourceID } from "@shared/types"
import { focusSourcesAtom } from "~/atoms"

/**
 * Favorite ("关注") helpers, ported from upstream NewsNow.
 * ---------------------------------------------------------------------------
 * The favorite list lives in the shared primitive metadata atom, which is
 * persisted under the localStorage "metadata" key - exactly like upstream, so
 * favorites survive reloads and stay compatible with the upstream sync route.
 * Toggling a favorite adds the id to the list; toggling it again removes it.
 */
export function useFocus() {
  const [focusSources, setFocusSources] = useAtom(focusSourcesAtom)
  const toggleFocus = useCallback((id: SourceID) => {
    setFocusSources(current => (current.includes(id) ? current.filter(i => i !== id) : [...current, id]))
  }, [setFocusSources])
  /**
   * Add a source to the favorites. Unlike the toggle this never removes a
   * source, so it can be called whenever a source joins a tag.
   */
  const focus = useCallback((id: SourceID) => {
    setFocusSources(current => (current.includes(id) ? current : [...current, id]))
  }, [setFocusSources])
  const isFocused = useCallback((id: SourceID) => focusSources.includes(id), [focusSources])

  return {
    toggleFocus,
    focus,
    isFocused,
  }
}

export function useFocusWith(id: SourceID) {
  const [focusSources, setFocusSources] = useAtom(focusSourcesAtom)
  const toggleFocus = useCallback(() => {
    setFocusSources(focusSources.includes(id) ? focusSources.filter(i => i !== id) : [...focusSources, id])
  }, [setFocusSources, focusSources, id])
  const isFocused = useMemo(() => focusSources.includes(id), [id, focusSources])

  return {
    toggleFocus,
    isFocused,
  }
}
