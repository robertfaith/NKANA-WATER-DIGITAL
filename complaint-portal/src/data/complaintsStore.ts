// Temporary in-memory store so the list and details pages share assignments.
// Changes are lost on refresh. Replace with your API calls once the backend exists.
import { useSyncExternalStore } from "react";

import type { Complaint } from "../types/complaints";
import { currentUser } from "./dashboardData";
import { initialComplaints, staffById } from "./complaintsData";

let state: Complaint[] = initialComplaints;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;

export function useComplaints(): Complaint[] {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useComplaint(id: string | undefined): Complaint | undefined {
  const all = useComplaints();
  return all.find((complaint) => complaint.id === id);
}

export function assignComplaint(id: string, staffId: string, note?: string) {
  const assignee = staffById(staffId);
  if (!assignee) return;

  state = state.map((complaint) => {
    if (complaint.id !== id) return complaint;

    const reassigned = complaint.assignedToId !== null;

    return {
      ...complaint,
      assignedToId: staffId,
      history: [
        ...complaint.history,
        {
          id: `${id}-${complaint.history.length + 1}`,
          at: new Date().toISOString(),
          title: `${reassigned ? "Reassigned" : "Assigned"} to ${assignee.name}`,
          note: note?.trim() || undefined,
          actor: currentUser.name,
        },
      ],
    };
  });

  listeners.forEach((listener) => listener());
}
