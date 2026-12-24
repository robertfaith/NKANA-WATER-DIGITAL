// Temporary in-memory staff store. Changes are lost on refresh.
// Replace these functions with API calls once the backend exists.
import { useSyncExternalStore } from "react";

import type { Department, Staff } from "../types/complaints";
import { staff as sharedStaff } from "./complaintsData";

export interface StaffInput {
  name: string;
  role: string;
  department: Department;
  email: string;
}

const placeholderEmail = (name: string) =>
  `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`;

let state: Staff[] = sharedStaff.map((member) => ({
  ...member,
  email: member.email ?? placeholderEmail(member.name),
  active: member.active ?? true,
}));

const listeners = new Set<() => void>();

// Keeps the shared `staff` array in complaintsData current, so the complaints,
// escalated and departments pages see changes the next time they open.
function commit(next: Staff[]) {
  state = next;
  sharedStaff.splice(0, sharedStaff.length, ...next);
  listeners.forEach((listener) => listener());
}

commit(state);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStaff(): Staff[] {
  return useSyncExternalStore(subscribe, () => state);
}

function nextId(): string {
  const highest = state.reduce(
    (max, member) => Math.max(max, Number(member.id.replace(/\D/g, "")) || 0),
    0
  );
  return `stf-${highest + 1}`;
}

export function addStaff(input: StaffInput): Staff {
  const member: Staff = { id: nextId(), active: true, ...input };
  commit([...state, member]);
  return member;
}

export function updateStaff(id: string, input: StaffInput) {
  commit(state.map((member) => (member.id === id ? { ...member, ...input } : member)));
}

export function setStaffActive(id: string, active: boolean) {
  commit(state.map((member) => (member.id === id ? { ...member, active } : member)));
}
