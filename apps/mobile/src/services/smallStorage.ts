import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Small things the app needs again without a network. Never put a token or a code in here. */
export const smallStorage = {
  async read<T>(key: string): Promise<T | null> {
    try {
      const text = Platform.OS === "web" ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
      return text ? (JSON.parse(text) as T) : null;
    } catch {
      return null;
    }
  },
  async write(key: string, value: unknown): Promise<void> {
    try {
      const text = JSON.stringify(value);
      if (Platform.OS === "web") localStorage.setItem(key, text);
      else await SecureStore.setItemAsync(key, text);
    } catch {
      // Only a convenience: the app still works with a network
    }
  },
  async remove(key: string): Promise<void> {
    try {
      if (Platform.OS === "web") localStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } catch {
      // Nothing to remove
    }
  },
};
