import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Real phone: set EXPO_PUBLIC_API_URL=http://<your-PC-LAN-IP>:4000 in apps/mobile/.env
// Android emulator reaches your PC at 10.0.2.2.
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000");

export type AccessMethod = "registered" | "update" | "tenant";
export interface OtpRequest {
  accountNumber: string;
  method: AccessMethod;
  phone?: string;
}
export type VerifyResponse =
  | { status: "approved"; token: string; user: { id: string; phone: string }; account: { accountNumber: string } }
  | { status: "pending" };

const TOKEN_KEY = "nkana_token";
export const saveToken = (t: string) => SecureStore.setItemAsync(TOKEN_KEY, t);
export const getToken = () => SecureStore.getItemAsync(TOKEN_KEY);
export const clearToken = () => SecureStore.deleteItemAsync(TOKEN_KEY);

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? "Request failed");
  return data as T;
}

export const lookupAccount = (meterOrAccount: string) =>
  post<{ accountNumber: string; maskedPhone: string | null }>("/api/auth/lookup", { meterOrAccount });

export const requestOtp = (req: OtpRequest) => post<{ ok: true }>("/api/auth/otp/request", req);

export const verifyOtp = (req: OtpRequest, code: string) =>
  post<VerifyResponse>("/api/auth/otp/verify", { ...req, code });

export async function getMe() {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Not authenticated");
  return res.json();
}
