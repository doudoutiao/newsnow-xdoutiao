import { createFileRoute } from "@tanstack/react-router"
import { useAtomValue } from "jotai"
import { sourcePrefsAtom } from "~/atoms/sourcePrefs"
import { BoardPage } from "~/components/board/board-page"
import { Onboarding } from "~/components/board/onboarding"

export const Route = createFileRoute("/")({
  component: IndexComponent,
})

function IndexComponent() {
  const prefs = useAtomValue(sourcePrefsAtom)
  const firstTag = prefs.tags[0]
  // 📌 Without any tag the home page is the onboarding guide; with tags it opens
  // 📌 the first one, so the brand link always leads somewhere useful.
  if (!firstTag) return <Onboarding />
  return <BoardPage column={firstTag.id} />
}
