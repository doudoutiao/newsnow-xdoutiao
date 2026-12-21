import { createFileRoute } from "@tanstack/react-router"
import { BoardPage } from "~/components/board/board-page"

export const Route = createFileRoute("/")({
  component: IndexComponent,
})

function IndexComponent() {
  // The home page shows the "all" board: every source, tagged or not.
  return <BoardPage column="all" />
}
