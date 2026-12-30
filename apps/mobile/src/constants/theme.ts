import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";

import { smallStorage } from "../services/smallStorage";
import { Colors, palettes } from "./colors";

export type Theme = "light" | "dark" | "device";
const KEY = "nkana_theme";

/** Read at once, before the first screen, so a dark app never opens white. */
function readTheme(): Theme {
  try {
    const text = Platform.OS === "web" ? localStorage.getItem(KEY) : SecureStore.getItem(KEY);
    const saved: unknown = text ? JSON.parse(text) : null;
    return saved === "dark" || saved === "device" ? saved : "light";
  } catch {
    return "light";
  }
}

/** The keyboard, the date picker and the messages of the phone follow the app. */
function tellPhone(theme: Theme) {
  if (Platform.OS === "web") {
    if (typeof document !== "undefined") document.documentElement.style.colorScheme = theme === "device" ? "light dark" : theme;
  } else {
    Appearance.setColorScheme(theme === "device" ? "unspecified" : theme);
  }
}

let theme = readTheme();
tellPhone(theme);
const listeners = new Set<() => void>();
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};

export function chooseTheme(next: Theme) {
  theme = next;
  tellPhone(next);
  void smallStorage.write(KEY, next);
  listeners.forEach((tell) => tell());
}

export const useTheme = () => useSyncExternalStore(subscribe, () => theme, () => theme);

export function useScheme(): "light" | "dark" {
  const device = useColorScheme();
  const chosen = useTheme();
  if (chosen !== "device") return chosen;
  return device === "dark" ? "dark" : "light";
}

export const useColors = (): Colors => palettes[useScheme()];

/**
 * Styles, or any other list, that need the colours of the look in use:
 *   const useStyles = themed((COLORS) => StyleSheet.create({ ... }));
 * and in the component: const styles = useStyles();
 */
export function themed<T>(make: (COLORS: Colors) => T): () => T {
  const made: { light?: T; dark?: T } = {};
  return function useThemed() {
    const scheme = useScheme();
    return (made[scheme] ??= make(palettes[scheme]));
  };
}
