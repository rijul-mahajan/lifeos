import { flushSync } from "react-dom";
import { external } from "./external";
import type { Theme } from "./types";

const light = external(false);

/** Whether the app is showing light right now. */
export const useIsLight = () => light.use();

let latest = 0;

/**
 * Applies the theme and keeps a copy for the pre-paint script in app/layout.tsx. The browser takes a picture of
 * the page before and after and fades between the two, so everything changes together whatever its own timing is.
 */
export function applyTheme(theme: Theme) {
  try {
    localStorage.setItem("lifeos:theme", theme);
  } catch {} // Blocked storage only costs the pre-paint hint.
  const root = document.documentElement;
  const toLight = theme === "light" || (theme === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  const name = toLight ? "light" : "dark";
  const turn = ++latest; // Overtakes a switch that is still waiting for its first frame.
  if (root.dataset.theme === name) {
    delete root.dataset.switching;
    return light.set(toLight);
  }
  const show = () => {
    if (turn !== latest) return;
    root.dataset.switching = ""; // Stops each element's own colour transition; see app/globals.css.
    root.dataset.theme = name;
    flushSync(() => light.set(toLight));
  };
  const settle = () => { if (turn === latest) delete root.dataset.switching; };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // Outside React's own update, which flushSync can't interrupt. Everything changes in one frame.
    queueMicrotask(() => { show(); requestAnimationFrame(() => requestAnimationFrame(settle)); });
    return;
  }
  const fade = document.startViewTransition(show);
  fade.ready.catch(() => {}); // Skipped, for example by the next switch or in a hidden tab. The theme still changes.
  fade.finished.finally(settle);
}
