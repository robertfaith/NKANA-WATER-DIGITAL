import { Customer } from "../types/services.types";

// Development-only mock (EXPO_PUBLIC_USE_MOCK=true in a development build).
export const mockCustomer: Customer = {
  fullName: "John Doe",
  phone: "971234567",
  email: "john.doe@example.com",
  address: "Plot 123, Nkana East, Kitwe",
  accountNumber: "NW-2026-001",
  meterNumber: "0123456789",
  accountType: "postpaid",
  role: "owner",
  waterCreditM3: 14.5,
  tariffPerM3: 9.5,
};
