import { PickedFile, SubmissionResult } from "../types/services.types";
import { api } from "./api";
import { appendFile } from "./reportSender";

export interface MyApplication {
  id: string;
  reference: string;
  type: string;
  address: string;
  status: "Received" | "Being checked" | "Documents needed" | "Site visit" | "Approved" | "Completed" | "Declined";
  submittedAt: string;
  /** YYYY-MM-DD */
  visitDate?: string;
  documentCount: number;
  updates: { id: string; at: string; text: string }[];
}

export interface ApplicationInput {
  fullName: string;
  nrc: string;
  phone: string;
  email: string;
  propertyAddress: string;
  applicationType: string;
  accountNumber: string;
  documents: PickedFile[];
}

/** A new report key for each form, so an application that is sent twice is saved once. */
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export const requestApplicantCode = (phone: string) => api.post<{ ok: true }>("/applications/code", { phone }, { auth: false });
export const confirmApplicantCode = (phone: string, code: string) => api.post<{ token: string }>("/applications/verify", { phone, code }, { auth: false });

/** guestToken: someone without an account. Otherwise the signed-in customer's own session is used. */
export function applicationsApi(guestToken?: string) {
  const headers: Record<string, string> = guestToken ? { Authorization: `Bearer ${guestToken}` } : {};
  const auth = !guestToken;
  return {
    list: () => api.get<MyApplication[]>("/applications", { auth, headers }),
    send: async ({ documents, ...fields }: ApplicationInput, key: string) => {
      const form = new FormData();
      for (const [name, value] of Object.entries(fields)) form.append(name, value);
      for (const document of documents) await appendFile(form, "documents", document);
      return api.upload<SubmissionResult>("/applications", form, { ...headers, "x-report-key": key }, auth);
    },
    addDocuments: async (id: string, documents: PickedFile[]) => {
      const form = new FormData();
      for (const document of documents) await appendFile(form, "documents", document);
      return api.upload<MyApplication>(`/applications/${id}/documents`, form, headers, auth);
    },
    signOut: () => api.post("/applications/logout", {}, { auth, headers }).catch(() => undefined),
  };
}
export type ApplicationsApi = ReturnType<typeof applicationsApi>;
