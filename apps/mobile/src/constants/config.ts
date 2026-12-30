import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Address of the shared Nkana Water server, including /api/v1/customer and without a slash at the end.
 * Example: EXPO_PUBLIC_API_URL=https://portal.example.com/api/v1/customer
 * Production builds must set it. There is no fallback outside development.
 */
const setting = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
/** "auto" finds the server on the computer that runs Expo. START-NKANA.bat uses it. */
const fromEnv = setting === "auto" ? "" : setting;

/** While developing, the server runs on the same computer that sent this app to the phone. */
function developmentHost(): string {
  if (Platform.OS === "web") return typeof window === "undefined" ? "localhost" : window.location.hostname;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (host && host !== "localhost" && host !== "127.0.0.1") return host;
  return Platform.OS === "android" ? "10.0.2.2" : "localhost";
}

export const API_URL: string = fromEnv ? fromEnv : __DEV__ ? `http://${developmentHost()}:1999/api/v1/customer` : "";
export const API_CONFIGURED: boolean = API_URL.length > 0;

/**
 * Mock data is OFF unless a development build explicitly opts in with
 * EXPO_PUBLIC_USE_MOCK=true. It can never be enabled in a production build.
 */
export const USE_MOCK_DATA: boolean = __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK === "true";
