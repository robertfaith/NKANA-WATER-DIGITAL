import { Ionicons } from "@expo/vector-icons";
import { themed } from "../constants/theme";
import { NotificationCategory, NotificationFilter } from "./notifications.types";

export interface CategoryMeta {
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
}

export const useCategoryMeta = themed((COLORS): Record<NotificationCategory, CategoryMeta> => ({
  billing: {
    label: "Bills and payments",
    description: "Bill reminders, payments and water credit",
    icon: "receipt",
    color: COLORS.primaryInk,
    bg: COLORS.infoBg,
  },
  supply: {
    label: "Supply and maintenance",
    description: "Outages and planned maintenance",
    icon: "construct",
    color: COLORS.warning,
    bg: COLORS.amberBg,
  },
  alert: {
    label: "Usage alerts",
    description: "Possible leaks and unusual usage",
    icon: "alert-circle",
    color: COLORS.danger,
    bg: COLORS.dangerBg,
  },
  request: {
    label: "Requests and complaints",
    description: "Updates on your complaints, leak reports and applications",
    icon: "chatbubble-ellipses",
    color: COLORS.violet,
    bg: COLORS.violetBg,
  },
  tip: {
    label: "Tips and news",
    description: "Water-saving advice and announcements",
    icon: "bulb",
    color: COLORS.greenInk,
    bg: COLORS.successBg,
  },
}));

export const CATEGORY_ORDER: NotificationCategory[] = ["billing", "supply", "alert", "request", "tip"];

export const FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "billing", label: "Bills" },
  { id: "supply", label: "Supply" },
  { id: "alert", label: "Alerts" },
  { id: "request", label: "Requests" },
  { id: "tip", label: "Tips" },
];
