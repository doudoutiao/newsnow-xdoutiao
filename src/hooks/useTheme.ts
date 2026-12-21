import { useCallback, useEffect, useState } from "react"

/**
 * 🔧 Light / dark theme
 * ---------------------------------------------------------------------------
 * Dark is the default; the choice persists in localStorage["newsnow-theme"].
 * A synchronous inline script in index.html reads the same key before first
 * paint to set the html class, so refreshes never flash. This hook handles
 * runtime toggling and keeps .dark / .light plus color-scheme in sync.
 */
export type Theme = "dark" | "light"

export const THEME_STORAGE_KEY = "newsnow-theme"
const THEME_COLORS: Record<Theme, string> = {
  dark: "#0b0b0d",
  light: "#f4f3ef",
}

function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark"
  } catch {
    return "dark"
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.classList.toggle("light", theme === "light")
  root.style.colorScheme = theme
  document.querySelector("meta[name=\"theme-color\"]")?.setAttribute("content", THEME_COLORS[theme])
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(readTheme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) setThemeState(readTheme())
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // ⚠️ Ignore storage failures in private mode and similar environments.
    }
    applyTheme(next)
    setThemeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(readTheme() === "dark" ? "light" : "dark")
  }, [setTheme])

  return { theme, isDark: theme === "dark", setTheme, toggleTheme }
}
