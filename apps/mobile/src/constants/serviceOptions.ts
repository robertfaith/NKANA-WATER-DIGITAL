import { ImageSourcePropType } from "react-native";
import { PaymentMethod } from "../types/services.types";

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

export const SEWER_PROBLEM_TYPES = [
  "Blocked sewer line",
  "Sewage overflowing from a manhole",
  "Burst or broken sewer pipe",
  "Broken or missing manhole cover",
  "Bad smell from the sewer",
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

export interface PaymentMethodOption {
  id: PaymentMethod;
  label: string;
  description: string;
  logo: ImageSourcePropType;
  /** First two digits of numbers on this network (after the leading 0). Only mobile money has them. */
  prefixes?: string[];
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: "mtn",
    label: "MTN Mobile Money",
    description: "Pay from your MTN wallet",
    logo: require("../../assets/payments/mtn.png"),
    prefixes: ["96", "76", "56"],
  },
  {
    id: "airtel",
    label: "Airtel Money",
    description: "Pay from your Airtel wallet",
    logo: require("../../assets/payments/airtel.png"),
    prefixes: ["97", "77", "57"],
  },
  {
    id: "zamtel",
    label: "Zamtel Money",
    description: "Pay from your Zamtel wallet",
    logo: require("../../assets/payments/zamtel.png"),
    prefixes: ["95", "75", "55"],
  },
  {
    id: "bank",
    label: "Bank payment",
    description: "Pay from your bank account",
    logo: require("../../assets/payments/bank.png"),
  },
];
