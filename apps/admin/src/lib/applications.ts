export interface Application {
  id: string;
  reference: string;
  type: string;
  fullName: string;
  address: string;
  status: Status;
  branch?: string;
  visitDate?: string;
  submittedAt: string;
}

export interface ApplicationDetails extends Application {
  nrc: string;
  phone: string;
  email: string;
  accountNumber?: string;
  /** The applicant was signed in to this account. Otherwise the number was only typed. */
  accountChecked: boolean;
  existingCustomer?: string;
  documents: { id: string; name: string; at: string; pdf: boolean }[];
  history: { id: string; at: string; title: string; note?: string; actor: string }[];
}

export type Status = "Received" | "Being checked" | "Documents needed" | "Site visit" | "Approved" | "Completed" | "Declined";

/** The order an application moves through. */
export const stages: Status[] = ["Received", "Being checked", "Documents needed", "Site visit", "Approved"];
export const finished: Status[] = ["Completed", "Declined"];

export const statusColours: Record<Status, string> = {
  Received: "bg-[#e3f0ff] text-royal",
  "Being checked": "bg-[#ddf3f8] text-[#066780]",
  "Documents needed": "bg-[#fcf1dc] text-[#8a5a00]",
  "Site visit": "bg-[#ede8fb] text-[#5a3aa8]",
  Approved: "bg-[#e4f5ec] text-[#17724a]",
  Completed: "bg-[#e8eef2] text-[#445763]",
  Declined: "bg-[#fdeceb] text-[#9b2c20]",
};

const DAY = 86_400_000;
export const waitingDays = (from: string, now: number) => Math.max(0, Math.floor((now - new Date(from).getTime()) / DAY));
export const daysText = (days: number) => (days === 0 ? "Today" : days === 1 ? "1 day" : `${days} days`);
export const dateTime = (value: string) => new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const longDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
