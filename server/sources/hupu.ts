interface HotItem {
  id: string
  title: string
  url: string
  mobileUrl: string
}

export default defineSource(async () => {
  // 📌 Fetch the HTML of the Hupu hot list page
  const html = await myFetch(`https://bbs.hupu.com/topic-daily-hot`)

  // 📌 Regex that matches the new hot list item structure
  const regex = /<li class="bbs-sl-web-post-body">[\s\S]*?<a href="(\/[^"]+?\.html)"[^>]*?class="p-title"[^>]*>([^<]+)<\/a>/g

  const result: HotItem[] = []
  let match

  // 🐛 Move the assignment into the loop to fix the no-cond-assign warning
  while (true) {
    match = regex.exec(html)
    if (!match) break

    const [, path, title] = match

    // 📌 Build the full URL
    const url = `https://bbs.hupu.com${path}`

    result.push({
      id: path,
      title: title.trim(),
      url,
      mobileUrl: url,
    })
  }

  return result
})
