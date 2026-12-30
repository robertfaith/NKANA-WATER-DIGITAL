export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const API = "/api/v1";
let onSignedOut = () => {};
export const setSignedOutHandler = (handler: () => void) => {
  onSignedOut = handler;
};

export async function api<T>(path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(API + path, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Could not reach the server. Check that it is running.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) onSignedOut();
    // The proxy answers with an empty error when the server itself is off
    throw new ApiError(response.status, data?.error ?? "The server did not answer. Check that it is running, then try again.");
  }
  return data as T;
}

export const documentUrl = (applicationId: string, documentId: string) => `${API}/applications/${applicationId}/documents/${documentId}`;
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Try again.");
