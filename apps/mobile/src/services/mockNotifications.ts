import { AppNotification } from "./notifications.types";

const minutesAgo = (now: Date, minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
const at = (now: Date, daysAgo: number, hour: number, minute: number) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute).toISOString();

/** Demonstration notifications. Times are relative to "now" so the demo always looks current. */
export function buildMockNotifications(now: Date = new Date()): AppNotification[] {
  const items: AppNotification[] = [
    {
      id: "n1",
      category: "alert",
      title: "Possible leak detected",
      body: "Higher than normal water use was recorded between midnight and 5am. Check taps and toilets for drips.",
      createdAt: minutesAgo(now, 25),
      read: false,
      action: { label: "View usage", route: "/service/consumption" },
    },
    {
      id: "n2",
      category: "billing",
      title: "Bill reminder",
      body: "You have ZMW 125.00 outstanding on your December 2026 bill. Please pay by 28 Dec.",
      createdAt: minutesAgo(now, 130),
      read: false,
      action: { label: "Pay now", route: "/service/make-payment" },
    },
    {
      id: "n3",
      category: "supply",
      title: "Planned maintenance",
      body: "Water supply may be interrupted in some areas between 08:00 and 14:00. Please store water in advance.",
      createdAt: at(now, 1, 15, 0),
      read: false,
    },
    {
      id: "n4",
      category: "billing",
      title: "Payment received",
      body: "We received your payment of ZMW 100.00. Thank you. Reference NWD-PAY-20261210-K7M2Q.",
      createdAt: at(now, 11, 9, 40),
      read: true,
      action: { label: "View transactions", route: "/transactions" },
    },
    {
      id: "n5",
      category: "request",
      title: "Complaint update",
      body: "Your complaint NWD-CMP-20261218-M4P7R is being reviewed by our team.",
      createdAt: at(now, 3, 11, 20),
      read: true,
    },
    {
      id: "n6",
      category: "tip",
      title: "Save water at home",
      body: "Fix dripping taps early. A small leak wastes water all day and night.",
      createdAt: at(now, 5, 8, 0),
      read: true,
      action: { label: "See your usage", route: "/service/consumption" },
    },
    {
      id: "n7",
      category: "request",
      title: "Application received",
      body: "Your water application NWD-APP-20261212-C8Q2T was received. We will contact you about the next steps.",
      createdAt: at(now, 9, 14, 15),
      read: true,
    },
    {
      id: "n8",
      category: "billing",
      title: "Your December bill is ready",
      body: "Your December 2026 bill of ZMW 225.00 is ready to view.",
      createdAt: at(now, 20, 8, 0),
      read: true,
      action: { label: "View bills", route: "/service/view-bills" },
    },
  ];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
