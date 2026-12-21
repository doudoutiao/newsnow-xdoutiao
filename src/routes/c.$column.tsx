import { createFileRoute, redirect } from "@tanstack/react-router"
import { readSourcePrefs } from "~/atoms/sourcePrefs"
import { BoardPage } from "~/components/board/board-page"

/**
 * 📌 Board route.
 *
 * The segment is the favorite board ("focus") or the id of a user tag. Tag
 * ids are read from the local preferences, so a tag page keeps working after
 * a reload. Sources that belong to no tag have no board: they are listed in
 * the "More" dialog only.
 */
export const Route = createFileRoute("/c/$column")({
  component: SectionComponent,
  params: {
    parse: (params) => {
      const column = params.column.toLowerCase()
      if (column === "focus") return { column }
      if (readSourcePrefs().tags.some(tag => tag.id === column)) return { column }
      throw new Error(`"${params.column}" is not a valid board.`)
    },
    stringify: params => params,
  },
  onError: (error) => {
    if (error?.routerCode === "PARSE_PARAMS") {
      throw redirect({ to: "/" })
    }
  },
})

function SectionComponent() {
  const { column } = Route.useParams()
  return <BoardPage column={column} />
}
