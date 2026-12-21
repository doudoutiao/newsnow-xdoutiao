import type { CSSProperties } from "react"

/**
 * 🎨 Per-source monochromatic accent (Adobe Color "Monochromatic" harmony)
 * ---------------------------------------------------------------------------
 * A hue plus small saturation/lightness offsets are derived from the source id
 * with FNV-1a, so one source keeps the same accent across boards, refreshes and
 * theme switches. Theme tokens (tokens.css: --src-s / --src-l) hold the base
 * saturation and lightness for dark and light themes; components only use the
 * accent for restrained details (border, icon tint, status dot, tag, hover),
 * never for large fills.
 */

function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export interface SourceAccent {
  /** 🎨 Hue in degrees, 0.1 degree resolution across the full circle */
  hue: number
  /** 🎨 Saturation offset in percentage points, -5..+5 */
  saturationOffset: number
  /** 🎨 Lightness offset in percentage points, -3..+3 */
  lightnessOffset: number
}

/** 🎨 Stable accent values for a source id (same id always yields the same accent). */
export function sourceAccent(id: string): SourceAccent {
  const hash = hashString(id)
  return {
    hue: Math.round((hash / 0x100000000) * 3600) / 10,
    saturationOffset: ((hash >>> 8) % 11) - 5,
    lightnessOffset: ((hash >>> 16) % 7) - 3,
  }
}

/** 🎨 Inline CSS variables consumed by the Tailwind `src` color (hsl var chain). */
export function sourceAccentStyle(id: string): CSSProperties {
  const accent = sourceAccent(id)
  return {
    "--src-h": accent.hue,
    "--src-s-offset": `${accent.saturationOffset}%`,
    "--src-l-offset": `${accent.lightnessOffset}%`,
  } as CSSProperties
}
