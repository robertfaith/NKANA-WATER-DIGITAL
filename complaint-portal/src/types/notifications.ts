export type NotificationType =
  | "assigned"
  | "escalated"
  | "resolved"
  | "unassigned"
  | "overdue";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  /** ISO date-time. */
  at: string;
  read: boolean;
  /** Where "View complaint" goes. */
  link?: string;
}
