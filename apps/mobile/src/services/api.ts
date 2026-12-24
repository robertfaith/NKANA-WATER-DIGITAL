import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { API_URL } from "../constants/config";

/* ------------------------------ Token storage ------------------------------ */
const TOKEN_KEY = "nkana_token";

export const saveToken = async (token: string): Promise<void> => {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
};

export const getToken = async (): Promise<string | null> => {
  if (Platform.OS === "web") {
    return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
};

export const clearToken = async (): Promise<void> => {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
};

/* ------------------------------ HTTP helper ------------------------------- */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: "GET" | "POST", path: string, body?: unknown, auth = false): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message ?? "Request failed");
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path, undefined, true),
  post: <T>(path: string, body: unknown, auth = false) => request<T>("POST", path, body, auth),
};

/* ------------------------------ Login endpoints ----------------------------- */
export type AccessMethod = "registered" | "update" | "tenant";
export interface OtpRequest {
  accountNumber: string;
  method: AccessMethod;
  phone?: string;
}
export type VerifyResponse =
  | { status: "approved"; token: string; user: { id: string; phone: string }; account: { accountNumber: string } }
  | { status: "pending" };

export const lookupAccount = (meterOrAccount: string) =>
  api.post<{ accountNumber: string; maskedPhone: string | null }>("/api/auth/lookup", { meterOrAccount });

export const requestOtp = (req: OtpRequest) => api.post<{ ok: true }>("/api/auth/otp/request", req);

export const verifyOtp = (req: OtpRequest, code: string) =>
  api.post<VerifyResponse>("/api/auth/otp/verify", { ...req, code });
