const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ??
  "http://localhost:1999/api/v1";

/** A failed request, with the HTTP status so callers can tell "signed out" from other problems. */
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let onSignedOut = () => {};
/** Called when the server says the session has ended. */
export const setSignedOutHandler = (handler: () => void) => {
  onSignedOut = handler;
};

export const photoUrl = (complaintId: string, photoId: string) =>
  `${API_URL}/complaints/${complaintId}/photos/${photoId}`;

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      // The browser sets its own type for photos
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) onSignedOut();
    throw new ApiError(response.status, body?.error ?? `Request failed (${response.status})`);
  }

  return body as T;
}

export { API_URL };
