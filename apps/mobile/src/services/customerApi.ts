import { PaymentRequest, PaymentResult, PickedFile, SubmissionResult, Customer } from "../types/services.types";
import { api } from "./api";

/**
 * Write operations for the signed-in customer. None of these send an account id or
 * account number: the API derives the account from the session token.
 */

export const createPayment = (req: PaymentRequest) => api.post<PaymentResult>("/payments", req);

export interface ComplaintInput {
  category: string;
  subject: string;
  description: string;
  contactNumber: string;
}
export const submitComplaint = (input: ComplaintInput) => api.post<SubmissionResult>("/complaints", input);

// React Native's FormData accepts { uri, name, type } for files.
const fileEntry = (f: PickedFile) =>
  ({ uri: f.uri, name: f.name, type: f.mimeType ?? "application/octet-stream" }) as unknown as Blob;

export interface LeakReportInput {
  leakType: string;
  location: string;
  description: string;
  contactNumber: string;
  photo?: PickedFile;
}
export function submitLeakReport(input: LeakReportInput) {
  const form = new FormData();
  form.append("leakType", input.leakType);
  form.append("location", input.location);
  form.append("description", input.description);
  form.append("contactNumber", input.contactNumber);
  if (input.photo) form.append("photo", fileEntry(input.photo));
  return api.upload<SubmissionResult>("/leak-reports", form);
}

export interface ApplicationInput {
  fullName: string;
  nrc: string;
  phone: string;
  email: string;
  propertyAddress: string;
  applicationType: string;
  documents: PickedFile[];
}
export function submitApplication(input: ApplicationInput) {
  const form = new FormData();
  form.append("fullName", input.fullName);
  form.append("nrc", input.nrc);
  form.append("phone", input.phone);
  form.append("email", input.email);
  form.append("propertyAddress", input.propertyAddress);
  form.append("applicationType", input.applicationType);
  input.documents.forEach((d) => form.append("documents", fileEntry(d)));
  return api.upload<SubmissionResult>("/applications", form);
}

export const updateContactDetails = (input: { email: string; address: string }) =>
  api.post<Customer>("/account/profile", input);

/** Sensitive action: a code is sent to the NEW number before it can be saved. */
export const requestPhoneChangeOtp = (phone: string) => api.post<{ ok: true }>("/account/profile/phone/otp", { phone });
export const confirmPhoneChange = (phone: string, code: string) =>
  api.post<Customer>("/account/profile/phone/verify", { phone, code });
