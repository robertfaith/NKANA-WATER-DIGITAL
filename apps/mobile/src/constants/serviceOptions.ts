import { Ionicons } from "@expo/vector-icons";
import { PaymentMethod } from "../types/services.types";
import { COLORS } from "./colors";

export const COMPLAINT_CATEGORIES = [
  "Billing and payments",
  "No water supply",
  "Low water pressure",
  "Water quality (colour, taste or smell)",
  "Meter problem",
  "Sewer or drainage problem",
  "Customer service",
  "Other",
] as const;

export const LEAK_TYPES = [
  "Burst main pipe",
  "Leaking pipe on the street",
  "Leaking meter or meter box",
  "Leaking valve or hydrant",
  "Sewer overflow",
  "Other",
] as const;

export const APPLICATION_TYPES = [
  "New water connection",
  "Sewer connection",
  "Reconnection",
  "Meter relocation or replacement",
] as const;

export const QUICK_CREDIT_AMOUNTS = [20, 50, 100, 200];

export const MIN_PAYMENT = 1;
export const MAX_CREDIT_PURCHASE = 5000;

/** The one-time code accepted by the simulated phone verification. */
export const DEMO_OTP = "123456";

export interface PaymentMethodOption {
  id: PaymentMethod;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
  /** First two digits of numbers on this network (after the leading 0). */
  prefixes?: string[];
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: "mtn",
    label: "MTN Mobile Money",
    description: "Pay from your MTN wallet",
    icon: "phone-portrait-outline",
    color: "#8A6A00",
    bg: "#FFF3C4",
    prefixes: ["96", "76"],
  },
  {
    id: "airtel",
    label: "Airtel Money",
    description: "Pay from your Airtel wallet",
    icon: "phone-portrait-outline",
    color: "#B3001B",
    bg: "#FFE3E6",
    prefixes: ["97", "77"],
  },
  {
    id: "bank",
    label: "Bank payment (demonstration)",
    description: "Simulated bank transfer",
    icon: "business-outline",
    color: COLORS.primary,
    bg: COLORS.infoBg,
  },
];
