import { useSyncExternalStore } from "react";
import type { Theme } from "./types";

const systemLight = () => matchMedia("(prefers-color-scheme: light)");
const isLight = (theme: Theme) => theme === "light" || (theme === "system" && systemLight().matches);

/** Whether the app is showing light right now, following the device when the theme is "system". */
export const useIsLight = (theme: Theme) =>
  useSyncExternalStore((changed) => {
    const query = systemLight();
    query.addEventListener("change", changed);
    return () => query.removeEventListener("change", changed);
  }, () => isLight(theme), () => false);

/** Applies the theme and keeps a copy for the pre-paint script in app/layout.tsx. */
export function applyTheme(theme: Theme) {
  try {
    localStorage.setItem("lifeos:theme", theme);
  } catch {} // Blocked storage only costs the pre-paint hint.
  document.documentElement.dataset.theme = isLight(theme) ? "light" : "dark";
}
