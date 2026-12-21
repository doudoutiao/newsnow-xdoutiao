/**
 * 📌 Product brand of this fork.
 * ---------------------------------------------------------------------------
 * The Chinese name is the primary brand: it heads the top bar and every board
 * title. The English name is the secondary line - it sits next to the Chinese
 * name in the top bar and closes the document title, so both spellings of the
 * product are always on screen.
 */
export const BRAND_ZH = "小豆条资讯台"
export const BRAND_EN = "info board by xdoutiao"

/** 📌 Document title of a board: "小豆条资讯台 · AI | info board by xdoutiao". */
export function brandTitle(boardTitle?: string): string {
  return `${boardTitle ?? BRAND_ZH} | ${BRAND_EN}`
}
