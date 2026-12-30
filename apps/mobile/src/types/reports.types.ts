import { PickedFile } from "./services.types";

/** A report on its way to Nkana Water. */
export interface ReportDraft {
  /** The server uses this to save the report once, even if the phone sends it twice. */
  key: string;
  path: "/complaints" | "/leak-reports" | "/sewer-reports";
  title: string;
  fields: Record<string, string>;
  photo?: PickedFile;
  createdAt: string;
  /** Account number of the customer who wrote it. */
  owner: string;
  /** Set when the server refused it, so trying again will not help. */
  problem?: string;
}

export interface ReportUpdate {
  id: string;
  at: string;
  text: string;
}

export interface MyReport {
  id: string;
  reference: string;
  kind: "COMPLAINT" | "LEAK" | "SEWER";
  subject: string;
  description: string;
  status: "Received" | "Assigned" | "Being worked on" | "Fixed" | "Closed";
  submittedAt: string;
  photos: { id: string; stage: "REPORT" | "BEFORE" | "AFTER" }[];
  updates: ReportUpdate[];
  /** True while Nkana Water waits for the customer to say whether it is fixed. */
  canConfirm: boolean;
}
