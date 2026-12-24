import { useSyncExternalStore } from "react";
import { USE_MOCK_DATA } from "../constants/config";
import { api } from "./api";
import { buildMockNotifications } from "./mockNotifications";
import { AppNotification, NotificationCategory, NotificationPrefs } from "./notifications.types";

interface State {
  items: AppNotification[];
  prefs: NotificationPrefs;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
}

const DEFAULT_PREFS: NotificationPrefs = { billing: true, supply: true, alert: true, request: true, tip: true };

let state: State = {
  items: USE_MOCK_DATA ? buildMockNotifications() : [],
  prefs: { ...DEFAULT_PREFS },
  status: USE_MOCK_DATA ? "ready" : "idle",
  error: null,
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const sortNewest = (items: AppNotification[]) => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Sends the change to the server (real mode only) and undoes it locally if that fails. */
async function remote(request: () => Promise<unknown>, rollback: () => void) {
  if (USE_MOCK_DATA) return;
  try {
    await request();
  } catch {
    rollback();
  }
}

/**
 * Prototype store with optimistic updates. Server endpoints it expects:
 *   GET  /api/notifications
 *   POST /api/notifications/:id/read
 *   POST /api/notifications/read-all
 *   POST /api/notifications/:id/delete   and   /restore
 *   POST /api/notifications/preferences
 */
export const notificationStore = {
  getState: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async load() {
    if (USE_MOCK_DATA) {
      await delay(450); // lets pull-to-refresh be demonstrated
      return;
    }
    set({ status: "loading", error: null });
    try {
      const items = await api.get<AppNotification[]>("/api/notifications");
      set({ items: sortNewest(items), status: "ready" });
    } catch (e) {
      set({ status: "error", error: e instanceof Error ? e.message : "Could not load notifications." });
    }
  },

  markRead(id: string) {
    const target = state.items.find((n) => n.id === id);
    if (!target || target.read) return;
    set({ items: state.items.map((n) => (n.id === id ? { ...n, read: true } : n)) });
    void remote(
      () => api.post(`/api/notifications/${id}/read`, {}, true),
      () => set({ items: state.items.map((n) => (n.id === id ? { ...n, read: false } : n)) }),
    );
  },

  markAllRead() {
    const unreadIds = state.items.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    set({ items: state.items.map((n) => ({ ...n, read: true })) });
    void remote(
      () => api.post("/api/notifications/read-all", {}, true),
      () => set({ items: state.items.map((n) => (unreadIds.includes(n.id) ? { ...n, read: false } : n)) }),
    );
  },

  /** Removes a notification and returns it so the screen can offer Undo. */
  remove(id: string): AppNotification | null {
    const target = state.items.find((n) => n.id === id);
    if (!target) return null;
    set({ items: state.items.filter((n) => n.id !== id) });
    void remote(
      () => api.post(`/api/notifications/${id}/delete`, {}, true),
      () => set({ items: sortNewest([...state.items, target]) }),
    );
    return target;
  },

  restore(item: AppNotification) {
    if (state.items.some((n) => n.id === item.id)) return;
    set({ items: sortNewest([...state.items, item]) });
    void remote(
      () => api.post(`/api/notifications/${item.id}/restore`, {}, true),
      () => set({ items: state.items.filter((n) => n.id !== item.id) }),
    );
  },

  setPref(category: NotificationCategory, enabled: boolean) {
    const previous = state.prefs[category];
    set({ prefs: { ...state.prefs, [category]: enabled } });
    void remote(
      () => api.post("/api/notifications/preferences", { category, enabled }, true),
      () => set({ prefs: { ...state.prefs, [category]: previous } }),
    );
  },
};

const countUnread = () => state.items.filter((n) => !n.read).length;

export function useNotifications(): State {
  return useSyncExternalStore(notificationStore.subscribe, notificationStore.getState, notificationStore.getState);
}

/** For the dashboard bell badge. */
export function useUnreadCount(): number {
  return useSyncExternalStore(notificationStore.subscribe, countUnread, countUnread);
}
