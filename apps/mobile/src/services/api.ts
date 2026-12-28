import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { API_CONFIGURED, API_URL } from "../constants/config";

/* ------------------------------ Token storage ------------------------------ */
const TOKEN_KEY = "nkana_access_token";
const TIMEOUT_MS = 20_000;
const WEB_TOKEN_KEY = "nkana_access_token";

export const saveToken = async (token: string): Promise<void> => {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.setItem(WEB_TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
};

export const getToken = async (): Promise<string | null> => {
  if (Platform.OS === "web") {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(WEB_TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
};

export const clearToken = async (): Promise<void> => {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.removeItem(WEB_TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
};

/* --------------------------------- Errors ---------------------------------- */
export class ApiError extends Error {
  constructor(
    public status: number, // 0 = no response (offline, timeout, not configured)
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

/* ---------------------- Central "session rejected" signal ------------------- */
type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();

/** Called whenever an authenticated request is rejected with 401. */
export function onUnauthorized(listener: Listener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}
const notifyUnauthorized = () => unauthorizedListeners.forEach((l) => l());

/* --------------------------------- Requests -------------------------------- */
interface Options {
  body?: unknown;
  form?: FormData;
  /** Defaults to true. Only the public login endpoints pass false. */
  auth?: boolean;
}

async function request<T>(method: "GET" | "POST", path: string, options: Options = {}): Promise<T> {
  if (!API_CONFIGURED) throw new ApiError(0, "This app is not configured with a server address.");

  const auth = options.auth ?? true;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = await getToken();
    if (!token) {
      notifyUnauthorized();
      throw new ApiError(401, "Please sign in.");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: options.form ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
      signal: controller.signal,
    });
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    throw new ApiError(0, aborted ? "The server took too long to respond." : "Cannot reach the server. Check your connection.");
  } finally {
    clearTimeout(timer);
  }

  const data = (await res.json().catch(() => ({}))) as { message?: unknown; code?: unknown };

  if (res.status === 401 && auth) notifyUnauthorized();

  if (!res.ok) {
    const message = typeof data.message === "string" ? data.message : "Request failed.";
    throw new ApiError(res.status, message, typeof data.code === "string" ? data.code : undefined);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, options?: Pick<Options, "auth">) => request<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: Pick<Options, "auth">) =>
    request<T>("POST", path, { ...options, body: body ?? {} }),
  upload: <T>(path: string, form: FormData) => request<T>("POST", path, { form }),
};

/* ------------------------------ Login endpoints ----------------------------- */
export type AccessMethod = "registered" | "update" | "tenant";
export interface OtpRequest {
  accountNumber: string;
  method: AccessMethod;
  phone?: string;
}
export type VerifyResponse =
  | { status: "approved"; token: string }
  | { status: "pending" };

export const lookupAccount = (meterOrAccount: string) =>
  api.post<{ accountNumber: string; maskedPhone: string | null }>("/auth/lookup", { meterOrAccount }, { auth: false });

export const requestOtp = (req: OtpRequest) => api.post<{ ok: true }>("/auth/otp/request", req, { auth: false });

export const verifyOtp = (req: OtpRequest, code: string) =>
  api.post<VerifyResponse>("/auth/otp/verify", { ...req, code }, { auth: false });

export const getSessionProfile = () => api.get<{
  userId: string;
  phone: string;
  accountNumber: string;
  customerName: string;
  role: "owner" | "tenant";
}>("/auth/me");
