export type AccountType = "postpaid" | "prepaid";
export type PaymentMethod = "mtn" | "airtel" | "zamtel" | "bank";
export type BillStatus = "paid" | "unpaid" | "partial" | "overdue";

export interface Customer {
  fullName: string;
  phone: string; // 9 digits, no country code, e.g. 971234567
  email: string;
  address: string;
  accountNumber: string;
  meterNumber: string;
  accountType: AccountType;
  role: "owner" | "tenant"; // the signed-in user's role on this account
  waterCreditM3: number; // prepaid only
  tariffPerM3: number; // ZMW per m³
  /** False until the customer accounts API is connected. Then nothing may be said about bills. */
  accountsReady?: boolean;
}

export interface BillLine {
  label: string;
  amount: number;
}

export interface Bill {
  id: string;
  period: string; // "December 2026"
  issuedDate: string; // ISO date
  dueDate: string; // ISO date
  amount: number;
  paidAmount: number;
  status: BillStatus;
  previousReading: number;
  currentReading: number;
  consumptionM3: number;
  lines: BillLine[];
}

export interface PaymentRecord {
  id: string;
  reference: string;
  kind: "bill" | "credit";
  amount: number;
  method: PaymentMethod;
  date: string; // ISO date or datetime
  status: "completed";
  creditM3?: number;
  token?: string;
}

export interface PaymentRequest {
  amount: number;
  method: PaymentMethod;
  payerNumber?: string;
  kind: "bill" | "credit";
}

export interface PaymentResult {
  reference: string;
  date: string;
  /** "completed" only when the provider has confirmed the payment. */
  status: "completed" | "pending" | "failed";
  message?: string;
  creditM3?: number;
  token?: string;
}

export interface SubmissionResult {
  reference: string;
  submittedAt: string;
}

/** Where the phone was when the report was made. */
export interface GpsFix {
  latitude: number;
  longitude: number;
  /** Radius in metres the phone says it is accurate to. Smaller is better. */
  accuracyMetres: number;
}

export interface PickedFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}
