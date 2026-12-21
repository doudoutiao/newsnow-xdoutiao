import { useCallback } from "react"
import { useAtom, useAtomValue } from "jotai"
import { focusTagIdAtom, sourceManagerOpenAtom } from "~/atoms"
import { MAX_TAGS, createTagId, sourcePrefsAtom } from "~/atoms/sourcePrefs"

export interface CreateTagOptions {
  /** 📌 Open the "More" dialog right after the tag was created. */
  openManager?: boolean
}

export interface CreateTag {
  /** 📌 Create a tag and return its id, or null when the tag limit is reached. */
  createTag: (name?: string) => string | null
  /** 📌 Whether the tag limit is reached. */
  atLimit: boolean
}

/**
 * 📌 Create a tag.
 *
 * The new tag starts empty and gets a placeholder name; the "More" dialog
 * focuses its name field so it can be renamed right away. Creating a tag
 * never fails silently: at the limit nothing happens.
 */
export function useCreateTag(options: CreateTagOptions = {}): CreateTag {
  const { openManager = false } = options
  const prefs = useAtomValue(sourcePrefsAtom)
  const [, setPrefs] = useAtom(sourcePrefsAtom)
  const [, setFocusTagId] = useAtom(focusTagIdAtom)
  const [, setManagerOpen] = useAtom(sourceManagerOpenAtom)

  const atLimit = prefs.tags.length >= MAX_TAGS

  const createTag = useCallback((name?: string) => {
    if (atLimit) return null
    const id = createTagId(prefs.tags)
    const label = name?.trim() || `新标签 ${prefs.tags.length + 1}`
    setPrefs(prev => ({
      ...prev,
      tags: [...prev.tags, { id, name: label }],
      tagMembership: { ...prev.tagMembership, [id]: [] },
    }))
    setFocusTagId(id)
    if (openManager) setManagerOpen(true)
    return id
  }, [atLimit, openManager, prefs.tags, setFocusTagId, setManagerOpen, setPrefs])

  return { createTag, atLimit }
}
