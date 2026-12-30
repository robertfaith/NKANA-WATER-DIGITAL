export type NotificationCategory = "billing" | "supply" | "alert" | "request" | "tip";

/** Screens a notification can open. */
export type NotificationRoute =
  | "/service/make-payment"
  | "/service/view-bills"
  | "/service/consumption"
  | "/service/my-reports"
  | "/service/report-leak"
  | "/service/submit-complaint"
  | "/service/water-application"
  | "/transactions"
  | "/profile";

/**
 * The Express API should return an array of this shape from GET /api/notifications.
 */
export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  createdAt: string; // ISO date-time
  read: boolean;
  action?: { label: string; route: NotificationRoute };
}

export type NotificationPrefs = Record<NotificationCategory, boolean>;

export type NotificationFilter = "all" | "unread" | NotificationCategory;
