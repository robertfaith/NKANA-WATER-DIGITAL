// Complaints from the shared database. Customers file them in the mobile app; staff handle them here.
import { apiRequest } from "../services/api";
import type { Complaint, ComplaintPriority, DelayCategory } from "../types/complaints";
import { createStore } from "../utils/createStore";
import { showProblem } from "./problemStore";

const store = createStore<Complaint[]>([]);

export const useComplaints = store.use;
export const setComplaints = store.set;
export const findComplaint = (id: string) => store.get().find((complaint) => complaint.id === id);
export const useComplaint = (id: string | undefined): Complaint | undefined =>
  store.use().find((complaint) => complaint.id === id);

/** Sends one change to the server and shows the result. True when it was saved. */
async function act(id: string, action: string, body: object | FormData = {}): Promise<boolean> {
  try {
    const { complaint, removedId } = await apiRequest<{ complaint: Complaint; removedId?: string }>(
      `/complaints/${id}/${action}`,
      { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) }
    );
    const rest = store.get().filter((item) => item.id !== removedId);
    store.set(rest.map((item) => (item.id === id ? complaint : item)));
    return true;
  } catch (error) {
    showProblem(error);
    return false;
  }
}

export const assignComplaint = (id: string, staffId: string, note?: string) =>
  act(id, "assign", { staffId, note: note?.trim() || undefined });
export const startWork = (id: string) => act(id, "start");
export const escalateComplaint = (id: string, note: string) => act(id, "escalate", { note });
export const setPriority = (id: string, priority: ComplaintPriority) => act(id, "priority", { priority });

/** The officer says the work is done. A supervisor still has to approve it. */
export function submitResolution(
  id: string,
  input: { note: string; materials: string; before: File | null; after: File | null }
) {
  const form = new FormData();
  form.append("note", input.note);
  if (input.materials.trim()) form.append("materials", input.materials);
  if (input.before) form.append("before", input.before);
  if (input.after) form.append("after", input.after);
  return act(id, "submit", form);
}
export const approveResolution = (id: string) => act(id, "approve");
export const returnResolution = (id: string, note: string) => act(id, "return", { note });

/** The assigned person explains why the complaint is late. Nobody else can. */
export const addDelayReason = (
  id: string,
  input: { category: DelayCategory; explanation: string; newDate: string }
) => act(id, "delays", input);
/** A supervisor decides whether the latest reason is valid. */
export const reviewDelayReason = (id: string, accepted: boolean, comment: string) =>
  act(id, "delays/review", { accepted, comment });

export const joinReport = (id: string, duplicateId: string) => act(id, "join", { duplicateId });
export const separateReport = (id: string, duplicateId: string) => act(id, "separate", { duplicateId });
