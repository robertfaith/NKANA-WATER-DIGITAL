import { DEMO_OTP } from "../constants/serviceOptions";
import { PaymentRequest, PaymentResult, PickedFile, SubmissionResult } from "../types/services.types";
import { round2 } from "../utils/billing";
import { generateDemoToken, generateReference } from "../utils/reference";

/**
 * SIMULATED backend. Nothing here talks to a server, a bank or a mobile money
 * operator. Each function mirrors an endpoint the Express API will provide later:
 *   simulatePayment        -> POST /api/payments
 *   submitComplaint        -> POST /api/complaints
 *   submitLeakReport       -> POST /api/leak-reports
 *   submitApplication      -> POST /api/applications
 *   requestPhoneChangeOtp  -> POST /api/profile/phone/otp
 *   confirmPhoneChange     -> POST /api/profile/phone/verify
 */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function simulatePayment(req: PaymentRequest, tariffPerM3: number): Promise<PaymentResult> {
  await wait(1800);

  // Demo rule so the error state can be shown: mobile numbers ending in "00" are declined.
  if (req.method !== "bank" && req.payerNumber?.endsWith("00")) {
    throw new Error("The mobile money payment was declined (simulated: insufficient funds).");
  }

  const result: PaymentResult = { reference: generateReference("PAY"), date: new Date().toISOString() };
  if (req.kind === "credit") {
    result.creditM3 = round2(req.amount / tariffPerM3);
    result.token = generateDemoToken();
  }
  return result;
}

export interface ComplaintInput {
  category: string;
  subject: string;
  description: string;
  accountNumber: string;
  contactNumber: string;
}

export async function submitComplaint(_input: ComplaintInput): Promise<SubmissionResult> {
  await wait(1500);
  return { reference: generateReference("CMP"), submittedAt: new Date().toISOString() };
}

export interface LeakReportInput {
  leakType: string;
  location: string;
  description: string;
  contactNumber: string;
  photo?: PickedFile;
}

export async function submitLeakReport(_input: LeakReportInput): Promise<SubmissionResult> {
  await wait(1600);
  return { reference: generateReference("LEK"), submittedAt: new Date().toISOString() };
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

export async function submitApplication(_input: ApplicationInput): Promise<SubmissionResult> {
  await wait(1800);
  return { reference: generateReference("APP"), submittedAt: new Date().toISOString() };
}

export async function requestPhoneChangeOtp(_newPhone: string): Promise<void> {
  await wait(800);
}

export async function confirmPhoneChange(code: string): Promise<void> {
  await wait(800);
  if (code !== DEMO_OTP) throw new Error("That code is not correct. Try again.");
}
