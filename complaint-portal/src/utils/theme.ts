import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "device";
/**
 * A cookie, because it is shared by the complaint portal and the water applications site:
 * one choice for both. Also read in index.html, so the page never flashes white first.
 */
const KEY = "nkana_theme";
const YEAR = 31_536_000;
const device = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set<() => void>();

const read = (): Theme => {
  const saved = document.cookie.match(/(?:^|; )nkana_theme=(\w+)/)?.[1];
  return saved === "dark" || saved === "device" ? saved : "light";
};
let theme = read();
const apply = () => {
  document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "device" && device.matches));
  listeners.forEach((tell) => tell());
};
device.addEventListener("change", apply);

/** Changed in another tab, or on the other site */
const look = () => {
  const now = read();
  if (now === theme) return;
  theme = now;
  apply();
};
window.addEventListener("focus", look);
document.addEventListener("visibilitychange", look);
window.addEventListener("pageshow", look);

export function chooseTheme(next: Theme) {
  document.cookie = `${KEY}=${next}; path=/; max-age=${YEAR}; SameSite=Lax`;
  theme = next;
  apply();
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};
export const useTheme = () => useSyncExternalStore(subscribe, () => theme);
