import { sources } from "@shared/sources"
import type { SourceID, SourceResponse } from "@shared/types"
import { delay } from "@shared/utils"
import { myFetch, safeParseString } from "~/utils"
import { cacheSources, refetchSources } from "~/utils/data"

/**
 * ⚡ Single-source fetch: keeps NewsNow's existing routes and cache semantics
 * ---------------------------------------------------------------------------
 * - Normal requests use GET /api/s?id=<id> (server cache decides whether to refetch);
 * - Force refresh uses GET /api/s?id=<id>&latest and attaches JWT when signed in;
 * - Cached entries from /api/s/entire are stored in cacheSources and reused;
 * - Hottest sources keep the existing rank-diff calculation.
 */
export async function fetchSource(id: SourceID, signal?: AbortSignal): Promise<SourceResponse> {
  let url = `/s?id=${id}`
  const headers: Record<string, string> = {}

  if (refetchSources.has(id)) {
    url = `/s?id=${id}&latest`
    const jwt = safeParseString(localStorage.getItem("jwt"))
    if (jwt) headers.Authorization = `Bearer ${jwt}`
    refetchSources.delete(id)
  } else if (cacheSources.has(id)) {
    // 📌 Wait a tick to avoid a skeleton flash.
    await delay(200)
    return cacheSources.get(id)!
  }

  const response: SourceResponse = await myFetch(url, {
    headers,
    signal,
  } as any)

  try {
    if (response.items && sources[id]?.type === "hottest" && cacheSources.has(id)) {
      response.items.forEach((item, i) => {
        const o = cacheSources.get(id)!.items.findIndex(k => k.id === item.id)
        item.extra = {
          ...item?.extra,
          diff: o === -1 ? undefined : o - i,
        }
      })
    }
  } catch (e) {
    console.error(e)
  }

  cacheSources.set(id, response)
  return response
}
