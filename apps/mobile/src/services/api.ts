import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { API_CONFIGURED, API_URL, USE_MOCK_DATA } from "../constants/config";

/* ------------------------------ Token storage ------------------------------ */
const TOKEN_KEY = "nkana_access_token";
const TIMEOUT_MS = 20_000;
/** Photos take longer on a weak network. */
const UPLOAD_TIMEOUT_MS = 90_000;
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
  headers?: Record<string, string>;
}

async function request<T>(method: "GET" | "POST", path: string, options: Options = {}): Promise<T> {
  if (!API_CONFIGURED) throw new ApiError(0, "This app is not configured with a server address.");

  const auth = options.auth ?? true;
  if (auth && USE_MOCK_DATA) {
    throw new ApiError(400, "This is sample mode, so nothing can be sent. Set EXPO_PUBLIC_USE_MOCK=false to use the real server.");
  }
  const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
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
  const timer = setTimeout(() => controller.abort(), options.form ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);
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
  get: <T>(path: string, options?: Pick<Options, "auth" | "headers">) => request<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: Pick<Options, "auth" | "headers">) =>
    request<T>("POST", path, { ...options, body: body ?? {} }),
  upload: <T>(path: string, form: FormData, headers?: Record<string, string>, auth?: boolean) => request<T>("POST", path, { form, headers, auth }),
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

// Sample login, only when a development build sets EXPO_PUBLIC_USE_MOCK=true.
const SAMPLE_CODE = "123456";

export const lookupAccount = async (meterOrAccount: string) =>
  USE_MOCK_DATA
    ? { accountNumber: meterOrAccount, maskedPhone: "+260 97****567" }
    : api.post<{ accountNumber: string; maskedPhone: string | null }>("/auth/lookup", { meterOrAccount }, { auth: false });

export const requestOtp = async (req: OtpRequest) =>
  USE_MOCK_DATA ? { ok: true as const } : api.post<{ ok: true }>("/auth/otp/request", req, { auth: false });

export const verifyOtp = async (req: OtpRequest, code: string): Promise<VerifyResponse> => {
  if (USE_MOCK_DATA) {
    if (code !== SAMPLE_CODE) throw new ApiError(401, "That code did not match. Try again.");
    return { status: "approved", token: "sample-data-only" };
  }
  return api.post<VerifyResponse>("/auth/otp/verify", { ...req, code }, { auth: false });
};

export const getSessionProfile = () => api.get<{
  userId: string;
  phone: string;
  accountNumber: string;
  customerName: string;
  role: "owner" | "tenant";
}>("/auth/me");
