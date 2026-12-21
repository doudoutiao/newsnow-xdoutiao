import { useCallback, useMemo } from "react"
import { useQueries } from "@tanstack/react-query"
import type { SourceID, SourceResponse } from "@shared/types"
import { fetchSource } from "~/api/source"
import type { SignalItem } from "~/components/signalboard/types"
import { useRefetch } from "~/hooks/useRefetch"
import { useEntireQuery, useUpdateQuery } from "~/hooks/query"
import { latestSignalItems, toSignalItems } from "~/lib/signal"

export interface FailedSource {
  id: SourceID
  message: string
}

export interface SourceState {
  id: SourceID
  response?: SourceResponse
  items: SignalItem[]
  updatedTime: number | null
  isPending: boolean
  isFetching: boolean
  isError: boolean
  errorMessage: string | null
}

function errorMessage(error: unknown): string {
  if (!error) return "未知错误"
  if (typeof error === "string") return error
  const err = error as { data?: { message?: string }, message?: string }
  return err.data?.message || err.message || "未知错误"
}

/**
 * 📌 Board data loading, grouped per source
 * ---------------------------------------------------------------------------
 * Keeps NewsNow's two API paths:
 *   1. POST /api/s/entire: one cache-table snapshot written into cacheSources;
 *   2. GET  /api/s?id=<id>: per-source fetch (reuses cacheSources when present).
 * Each source gets a ["source", id] query so every source block can render its
 * own items / loading / error state, while board-level aggregates stay in sync.
 * Every source block shows at most the latest 10 items (newest first); the cap
 * is applied here so block counts and filter counts stay consistent.
 */
export function useBoardSources(sourceIds: SourceID[]) {
  useEntireQuery(sourceIds)

  const queries = useQueries({
    queries: sourceIds.map(id => ({
      queryKey: ["source", id] as const,
      queryFn: ({ queryKey, signal }: { queryKey: readonly ["source", SourceID], signal?: AbortSignal }) =>
        fetchSource(queryKey[1], signal),
      placeholderData: (prev: SourceResponse | undefined) => prev,
      staleTime: Infinity,
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      retry: false,
    })),
  })

  const states = useMemo<SourceState[]>(() => {
    return sourceIds.map((id, index) => {
      const query = queries[index]
      const data = query?.data
      const updated = Number(data?.updatedTime)
      return {
        id,
        response: data,
        items: data?.items?.length ? latestSignalItems(toSignalItems(data, id)) : [],
        updatedTime: Number.isFinite(updated) && updated > 0 ? updated : null,
        isPending: query?.isPending ?? true,
        isFetching: query?.isFetching ?? false,
        isError: query?.isError ?? false,
        errorMessage: query?.isError ? errorMessage(query.error) : null,
      }
    })
  }, [queries, sourceIds])

  const stateById = useMemo(() => {
    const map = new Map<SourceID, SourceState>()
    for (const state of states) map.set(state.id, state)
    return map
  }, [states])

  const items = useMemo<SignalItem[]>(() => {
    const all: SignalItem[] = []
    for (const state of states) all.push(...state.items)
    return all
  }, [states])

  const activeSourceIds = useMemo(() => {
    const set = new Set<string>()
    for (const state of states) {
      if (state.items.length > 0) set.add(state.id)
    }
    return set
  }, [states])

  const failed = useMemo<FailedSource[]>(() => {
    const result: FailedSource[] = []
    for (const state of states) {
      if (state.isError) result.push({ id: state.id, message: state.errorMessage ?? "未知错误" })
    }
    return result
  }, [states])

  const fetchedAt = useMemo(() => {
    let max = 0
    for (const state of states) {
      if (state.updatedTime && state.updatedTime > max) max = state.updatedTime
    }
    return max || null
  }, [states])

  const loading = states.some(state => state.isPending)
  const refreshing = states.some(state => state.isFetching)

  const updateQuery = useUpdateQuery()
  const reload = useCallback(() => {
    if (sourceIds.length) void updateQuery(...sourceIds)
  }, [sourceIds, updateQuery])

  const { refresh: forceRefresh } = useRefetch()
  const refresh = useCallback(() => {
    if (sourceIds.length) forceRefresh(...sourceIds)
  }, [sourceIds, forceRefresh])
  const refreshOne = useCallback((id: SourceID) => {
    forceRefresh(id)
  }, [forceRefresh])

  return {
    states,
    stateById,
    items,
    activeSourceIds,
    failed,
    loading,
    refreshing,
    fetchedAt,
    errorMessage: failed[0]?.message ?? null,
    reload,
    refresh,
    refreshOne,
  }
}
