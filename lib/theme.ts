import type { Theme } from "./types";

/** Applies the theme and keeps a copy for the pre-paint script in app/layout.tsx. */
export function applyTheme(theme: Theme) {
  try {
    localStorage.setItem("lifeos:theme", theme);
  } catch {} // Blocked storage only costs the pre-paint hint.
  const light = theme === "light" || (theme === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
}
