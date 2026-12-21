import { useAtom } from "jotai"
import { sourceManagerOpenAtom } from "~/atoms"
import { EmptyState } from "~/components/signalboard/empty-state"
import { useCreateTag } from "~/hooks/useCreateTag"

/**
 * Site-wide onboarding guide.
 *
 * Shown when the user has no tags at all: there is nothing to show yet, so
 * the page explains how the app is organized and offers the two ways to get
 * started - add a source to a tag, or create a tag first.
 */
export function Onboarding() {
  const [, setSourceManagerOpen] = useAtom(sourceManagerOpenAtom)
  const { createTag } = useCreateTag({ openManager: true })

  return (
    <section className="w-full">
      <EmptyState
        title="还没有任何标签"
        description="NewsNow 现在由你自己的标签组织。先建一个标签，再把想看的源加进去，这里就会出现它们最新的条目。"
        actionLabel="添加源"
        onAction={() => setSourceManagerOpen(true)}
        secondaryActionLabel="新建标签"
        onSecondaryAction={() => createTag()}
        className="min-h-[420px]"
      />
    </section>
  )
}
