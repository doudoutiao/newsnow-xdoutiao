import { createFileRoute, redirect } from "@tanstack/react-router"
import { fixedColumnIds, hiddenColumns } from "@shared/metadata"
import { readSourcePrefs } from "~/atoms/sourcePrefs"
import { BoardPage } from "~/components/board/board-page"

/**
 * Board route.
 *
 * The segment can be "all", the favorite board ("focus"), one of the legacy
 * upstream columns, or the id of a user tag. Tag ids are read from the local
 * preferences, so a tag page keeps working after a reload.
 */
const legacyColumnIds = [...fixedColumnIds, ...hiddenColumns] as readonly string[]

export const Route = createFileRoute("/c/$column")({
  component: SectionComponent,
  params: {
    parse: (params) => {
      const column = params.column.toLowerCase()
      if (column === "all") return { column }
      if (legacyColumnIds.includes(column)) return { column }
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
