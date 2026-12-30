import { apiRequest } from "../services/api";
import type { AppNotification } from "../types/notifications";
import { createStore } from "../utils/createStore";
import { showProblem } from "./problemStore";

const store = createStore<AppNotification[]>([]);
export const useNotifications = store.use;
export const setNotifications = store.set;
export const useUnreadCount = () => store.use().filter((notification) => !notification.read).length;

/** Changes the screen at once, and puts it back if the server says no. */
async function change(next: AppNotification[], path: string, options: RequestInit) {
  const before = store.get();
  store.set(next);
  try {
    await apiRequest(path, options);
  } catch (error) {
    store.set(before);
    showProblem(error);
  }
}

export const setNotificationRead = (id: string, read: boolean) =>
  void change(
    store.get().map((item) => (item.id === id ? { ...item, read } : item)),
    "/notifications/read",
    { method: "POST", body: JSON.stringify({ id, read }) }
  );

export function markAllNotificationsRead() {
  if (store.get().every((item) => item.read)) return;
  void change(store.get().map((item) => ({ ...item, read: true })), "/notifications/read", {
    method: "POST",
    body: "{}",
  });
}

export const dismissNotification = (id: string) =>
  void change(store.get().filter((item) => item.id !== id), `/notifications/${id}`, { method: "DELETE" });
