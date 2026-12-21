import type { Config } from "tailwindcss"

/**
 * 🎨 NewsNow Signal Board Tailwind config (Tailwind v3.4)
 * ---------------------------------------------------------------------------
 * Follows the signalboard-ui token mapping convention: every color comes from
 * src/styles/tokens.css, with no second palette here. Dark is the default theme;
 * light overrides the same variables via :root.light. Colors use RGB channel
 * variables so modifiers like bg-accent/10 and border-line keep working.
 */
const config: Config = {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "page": "rgb(var(--color-page-rgb) / <alpha-value>)",
        "card": "rgb(var(--color-card-rgb) / <alpha-value>)",
        "soft": "rgb(var(--color-soft-rgb) / <alpha-value>)",
        "side": "rgb(var(--color-side-rgb) / <alpha-value>)",
        "ink": "rgb(var(--color-ink-rgb) / <alpha-value>)",
        "ink-2": "rgb(var(--color-ink-2-rgb) / <alpha-value>)",
        "muted": "rgb(var(--color-muted-rgb) / <alpha-value>)",
        "line": "rgb(var(--color-line-rgb) / var(--color-line-alpha))",
        "line-strong": "rgb(var(--color-line-rgb) / var(--color-line-strong-alpha))",
        "accent": "rgb(var(--color-accent-rgb) / <alpha-value>)",
        "on-accent": "var(--color-on-accent)",
        "money": "rgb(var(--color-money-rgb) / <alpha-value>)",
        "up": "rgb(var(--color-up-rgb) / <alpha-value>)",
        "down": "rgb(var(--color-down-rgb) / <alpha-value>)",
        "warn": "rgb(var(--color-warn-rgb) / <alpha-value>)",
        "tip": "rgb(var(--color-tip-rgb) / <alpha-value>)",
        "live": "rgb(var(--color-live-rgb) / <alpha-value>)",
        // 🎨 Per-source monochromatic accent: hue/offsets come from the source id,
        // 🎨 base saturation/lightness from theme tokens (--src-s / --src-l).
        "src": "hsl(var(--src-h, 220) calc(var(--src-s) + var(--src-s-offset, 0%)) calc(var(--src-l) + var(--src-l-offset, 0%)) / <alpha-value>)",
        "src-ink": "hsl(var(--src-h, 220) calc(var(--src-s) + var(--src-s-offset, 0%)) calc(var(--src-ink-l) + var(--src-l-offset, 0%)) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        micro: ["var(--text-micro)", { lineHeight: "1.4" }],
        label: ["var(--text-label)", { lineHeight: "1.45" }],
        dense: ["var(--text-dense)", { lineHeight: "1.5" }],
        base: ["var(--text-base)", { lineHeight: "1.55" }],
        panel: ["var(--text-panel)", { lineHeight: "1.5" }],
        title: ["var(--text-title)", { lineHeight: "1.45" }],
        display: ["var(--text-display)", { lineHeight: "1.2", letterSpacing: "-0.03em" }],
      },
      spacing: {
        "space-1": "var(--space-1)",
        "space-2": "var(--space-2)",
        "space-3": "var(--space-3)",
        "space-4": "var(--space-4)",
        "space-5": "var(--space-5)",
        "space-6": "var(--space-6)",
        "space-8": "var(--space-8)",
        "space-12": "var(--space-12)",
        "space-16": "var(--space-16)",
      },
      borderRadius: {
        card: "var(--radius-card)",
        inner: "var(--radius-inner)",
        control: "var(--radius-control)",
        pill: "var(--radius-pill)",
        track: "var(--radius-track)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        lift: "var(--shadow-lift)",
        pop: "var(--shadow-pop)",
      },
      transitionTimingFunction: {
        // 🎨 Critically damped spring (no overshoot, no bounce)
        "spring": "var(--ease-spring)",
        "spring-fast": "var(--ease-spring-fast)",
        "out": "var(--ease-out)",
        "in-out": "var(--ease-in-out)",
      },
      transitionDuration: {
        instant: "var(--duration-instant)",
        fast: "var(--duration-fast)",
        hover: "var(--duration-hover)",
        enter: "var(--duration-enter)",
        morph: "var(--duration-morph)",
      },
      keyframes: {
        // 🎨 Entrance: opacity + 6px offset only, no scale, no bounce
        "sb-enter": {
          from: { opacity: "0", transform: "translate3d(0, 6px, 0)" },
          to: { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        "sb-shimmer": {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        "sb-breathe": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
      },
      animation: {
        "sb-enter": "sb-enter var(--duration-enter) var(--ease-spring) both",
        "sb-shimmer": "sb-shimmer 1.6s var(--ease-in-out) infinite",
        "sb-breathe": "sb-breathe 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
}

export default config
