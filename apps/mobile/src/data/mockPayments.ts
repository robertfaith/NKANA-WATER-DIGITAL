import { PaymentRecord } from "../types/services.types";

export const mockPayments: PaymentRecord[] = [
  { id: "p1", reference: "NWD-PAY-20261210-K7M2Q", kind: "bill", amount: 100, method: "airtel", date: "2026-12-10", status: "completed" },
  { id: "p2", reference: "NWD-PAY-20261205-T4R8N", kind: "credit", amount: 100, method: "airtel", date: "2026-12-05", status: "completed", creditM3: 10.53, token: "4821 7730 1956 0284 6612" },
  { id: "p3", reference: "NWD-PAY-20261118-B4T9X", kind: "credit", amount: 50, method: "mtn", date: "2026-11-18", status: "completed", creditM3: 5.26, token: "9035 2217 6648 1190 3357" },
  { id: "p4", reference: "NWD-PAY-20261112-H2W6C", kind: "bill", amount: 150, method: "mtn", date: "2026-11-12", status: "completed" },
  { id: "p5", reference: "NWD-PAY-20261026-Y9D3F", kind: "credit", amount: 200, method: "bank", date: "2026-10-26", status: "completed", creditM3: 21.05, token: "7712 0043 5589 2261 9078" },
];
