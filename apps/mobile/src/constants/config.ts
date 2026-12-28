import { Platform } from "react-native";

/**
 * Base URL of the customer API INCLUDING its version prefix, without a trailing slash.
 * Example: EXPO_PUBLIC_API_URL=http://192.168.1.20:1999/api/v1
 * Production builds must set it. There is no fallback outside development.
 */
const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const devFallback = Platform.OS === "android" ? "http://10.0.2.2:4000/api/v1" : "http://localhost:4000/api/v1";

export const API_URL: string = fromEnv ? fromEnv : __DEV__ ? devFallback : "";
export const API_CONFIGURED: boolean = API_URL.length > 0;

/**
 * Mock data is OFF unless a development build explicitly opts in with
 * EXPO_PUBLIC_USE_MOCK=true. It can never be enabled in a production build.
 */
export const USE_MOCK_DATA: boolean = __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK === "true";
