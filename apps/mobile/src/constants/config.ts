import { Platform } from "react-native";

// Real phone: set EXPO_PUBLIC_API_URL=http://<your-PC-LAN-IP>:4000 in apps/mobile/.env
// Android emulator reaches your PC at 10.0.2.2.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000");

// Dashboard uses mock data until the backend endpoints exist.
// Set EXPO_PUBLIC_USE_MOCK=false in apps/mobile/.env to call the real API.
export const USE_MOCK_DATA = process.env.EXPO_PUBLIC_USE_MOCK !== "false";
