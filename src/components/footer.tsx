import { Author, Homepage } from "@shared/consts"
import { BRAND_EN, BRAND_ZH } from "~/config/brand"

export function Footer() {
  return (
    <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-space-4 text-label text-muted">
      <span>
        {BRAND_ZH}
        {" · "}
        {BRAND_EN}
      </span>
      <span aria-hidden>·</span>
      <a
        href={`${Homepage}/blob/main/LICENSE`}
        target="_blank"
        rel="noreferrer"
        className="transition-colors duration-fast ease-out hover:text-ink-2"
      >
        MIT LICENSE
      </a>
      <span>
        © 2024 By
        {" "}
        <a
          href={Author.url}
          target="_blank"
          rel="noreferrer"
          className="transition-colors duration-fast ease-out hover:text-ink-2"
        >
          {Author.name}
        </a>
      </span>
    </div>
  )
}
