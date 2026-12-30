import { Customer, GpsFix, PaymentRequest, PaymentResult, PickedFile } from "../types/services.types";
import { api } from "./api";
import { submitReport } from "./outbox";

/**
 * Write operations for the signed-in customer. None of these send an account id or
 * account number: the API derives the account from the session token.
 */

export const createPayment = (req: PaymentRequest) => api.post<PaymentResult>("/payments", req);

const gpsFields = (gps: GpsFix) => ({
  latitude: String(gps.latitude),
  longitude: String(gps.longitude),
  accuracyMetres: String(gps.accuracyMetres),
});

export interface ComplaintInput {
  category: string;
  subject: string;
  description: string;
  contactNumber: string;
  photo?: PickedFile;
}
export const submitComplaint = ({ photo, ...fields }: ComplaintInput) =>
  submitReport({ path: "/complaints", title: fields.subject, fields, photo });

export interface LeakReportInput {
  leakType: string;
  /** Street or landmark, in the customer's words. */
  location: string;
  description: string;
  contactNumber: string;
  gps: GpsFix;
  photo: PickedFile;
}
export const submitLeakReport = ({ photo, gps, ...fields }: LeakReportInput) =>
  submitReport({ path: "/leak-reports", title: fields.leakType, fields: { ...fields, ...gpsFields(gps) }, photo });

export interface SewerReportInput {
  problemType: string;
  /** Street or landmark, in the customer's words. */
  location: string;
  description: string;
  contactNumber: string;
  /** True when sewage is flowing out right now. */
  overflowing: boolean;
  gps: GpsFix;
  photo: PickedFile;
}
export const submitSewerReport = ({ photo, gps, overflowing, ...fields }: SewerReportInput) =>
  submitReport({
    path: "/sewer-reports",
    title: fields.problemType,
    fields: { ...fields, ...gpsFields(gps), overflowing: overflowing ? "true" : "false" },
    photo,
  });

export const updateContactDetails = (input: { email: string; address: string }) =>
  api.post<Customer>("/account/profile", input);

/** Sensitive action: a code is sent to the NEW number before it can be saved. */
export const requestPhoneChangeOtp = (phone: string) => api.post<{ ok: true }>("/account/profile/phone/otp", { phone });
export const confirmPhoneChange = (phone: string, code: string) =>
  api.post<Customer>("/account/profile/phone/verify", { phone, code });
