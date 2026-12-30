import { apiRequest } from "../services/api";
import type { Complaint, Customer, Staff } from "../types/complaints";
import type { AppNotification } from "../types/notifications";
import { createStore } from "../utils/createStore";
import { setBranches } from "./branchData";
import { setComplaints } from "./complaintsStore";
import { setCustomers } from "./customersData";
import { setNotifications } from "./notificationsStore";
import { accessCountStore, applicationCountStore, outagesStore, type Outage } from "./outagesStore";
import { problemStore } from "./problemStore";
import { settingsStore, type PortalSettings } from "./settingsStore";
import { setStaff } from "./staffStore";

interface SyncData {
  complaints: Complaint[];
  staff: Staff[];
  notifications: AppNotification[];
  customers: Customer[];
  settings: PortalSettings;
  outages: Outage[];
  accessRequests: number;
  newApplications: number;
}

/** "offline" keeps showing the last information, with a warning. */
export const syncStatus = createStore<"loading" | "ready" | "offline" | "failed">("loading");

let run = 0;

/** Gets the latest version of everything. Called when the portal opens and every 30 seconds after. */
export async function syncAll() {
  const mine = ++run;
  try {
    const data = await apiRequest<SyncData>("/sync");
    if (mine !== run) return; // a newer request, or someone signed out
    // Staff, branches and settings first, because the complaint screens look things up in them
    setBranches(data.settings.branches);
    settingsStore.set(data.settings);
    setStaff(data.staff);
    setCustomers(data.customers);
    setComplaints(data.complaints);
    setNotifications(data.notifications);
    outagesStore.set(data.outages);
    accessCountStore.set(data.accessRequests);
    applicationCountStore.set(data.newApplications);
    syncStatus.set("ready");
  } catch {
    if (mine !== run) return;
    syncStatus.set(["ready", "offline"].includes(syncStatus.get()) ? "offline" : "failed");
  }
}

/** Nothing from one person's session may be left for the next person who signs in. */
export function clearAll() {
  run++;
  setComplaints([]);
  setStaff([]);
  setCustomers([]);
  setNotifications([]);
  outagesStore.reset();
  accessCountStore.reset();
  applicationCountStore.reset();
  problemStore.reset();
  settingsStore.reset();
  syncStatus.set("loading");
}
