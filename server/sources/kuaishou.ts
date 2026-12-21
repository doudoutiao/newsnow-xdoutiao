interface KuaishouRes {
  defaultClient: {
    ROOT_QUERY: {
      "visionHotRank({\"page\":\"home\"})": {
        type: string
        id: string
        typename: string
      }
      [key: string]: any
    }
    [key: string]: any
  }
}

interface HotRankData {
  result: number
  pcursor: string
  webPageArea: string
  items: {
    type: string
    generated: boolean
    id: string
    typename: string
  }[]
}

export default defineSource(async () => {
  // 📌 Fetch the Kuaishou home page HTML
  const html = await myFetch("https://www.kuaishou.com/?isHome=1")
  // 📌 Extract the data of window.__APOLLO_STATE__
  const matches = (html as string).match(/window\.__APOLLO_STATE__\s*=\s*(\{.+?\});/)
  if (!matches) {
    throw new Error("无法获取快手热榜数据")
  }

  // 📌 Parse the JSON data
  const data: KuaishouRes = JSON.parse(matches[1])

  // 📌 Get the hot list data id
  const hotRankId = data.defaultClient.ROOT_QUERY["visionHotRank({\"page\":\"home\"})"].id

  // 📌 Get the hot list entries
  const hotRankData = data.defaultClient[hotRankId] as HotRankData
  // 📌 Convert the data format
  return hotRankData.items.filter(k => data.defaultClient[k.id].tagType !== "置顶").map((item) => {
    // 📌 Extract the real search term from the id
    const hotSearchWord = item.id.replace("VisionHotRankItem:", "")

    // 📌 Get the data of the concrete hot list item
    const hotItem = data.defaultClient[item.id]

    return {
      id: hotSearchWord,
      title: hotItem.name,
      url: `https://www.kuaishou.com/search/video?searchKey=${encodeURIComponent(hotItem.name)}`,
      extra: {
        icon: hotItem.iconUrl,
      },
    }
  })
})
