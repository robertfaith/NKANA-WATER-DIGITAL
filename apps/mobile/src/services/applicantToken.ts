import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Lets someone without an account follow their application. It opens nothing else. */
const KEY = "nkana_applicant_token";

export const applicantToken = {
  read: async (): Promise<string | null> => {
    try {
      return Platform.OS === "web" ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    } catch {
      return null; // They can confirm their number again
    }
  },
  save: async (token: string) => {
    if (Platform.OS === "web") localStorage.setItem(KEY, token);
    else await SecureStore.setItemAsync(KEY, token, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  },
  clear: async () => {
    try {
      if (Platform.OS === "web") localStorage.removeItem(KEY);
      else await SecureStore.deleteItemAsync(KEY);
    } catch {
      // Nothing to remove
    }
  },
};
