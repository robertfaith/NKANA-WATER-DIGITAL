import { Bill } from "../types/services.types";
import { round2 } from "../utils/billing";

const SERVICE_CHARGE = 12;

function makeBill(
  id: string,
  period: string,
  issuedDate: string,
  dueDate: string,
  amount: number,
  paidAmount: number,
  previousReading: number,
  currentReading: number,
): Bill {
  const base = amount - SERVICE_CHARGE;
  const sewer = round2(base * 0.15);
  const water = round2(base - sewer);
  const consumption = currentReading - previousReading;
  return {
    id,
    period,
    issuedDate,
    dueDate,
    amount,
    paidAmount,
    status: paidAmount >= amount ? "paid" : paidAmount > 0 ? "partial" : "unpaid",
    previousReading,
    currentReading,
    consumptionM3: consumption,
    lines: [
      { label: `Water consumption (${consumption} m³)`, amount: water },
      { label: "Sewerage charge", amount: sewer },
      { label: "Meter service charge", amount: SERVICE_CHARGE },
    ],
  };
}

// Newest first. December leaves ZMW 125.00 outstanding, matching the dashboard balance.
export const mockBills: Bill[] = [
  makeBill("b-2026-12", "December 2026", "2026-12-01", "2026-12-28", 225, 100, 1265, 1284),
  makeBill("b-2026-11", "November 2026", "2026-11-01", "2026-11-28", 210, 210, 1241, 1265),
  makeBill("b-2026-10", "October 2026", "2026-10-01", "2026-10-28", 240, 240, 1215, 1241),
  makeBill("b-2026-09", "September 2026", "2026-09-01", "2026-09-28", 200, 200, 1195, 1215),
  makeBill("b-2026-08", "August 2026", "2026-08-01", "2026-08-28", 215, 215, 1173, 1195),
  makeBill("b-2026-07", "July 2026", "2026-07-01", "2026-07-28", 185, 185, 1155, 1173),
];
