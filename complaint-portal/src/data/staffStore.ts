import type { UserRole } from "../config/sidebarConfig";
import { apiRequest } from "../services/api";
import type { Department, Staff } from "../types/complaints";
import { createStore } from "../utils/createStore";
import { staff as sharedStaff } from "./complaintsData";
import { showProblem } from "./problemStore";

export interface StaffInput {
  name: string;
  role: string;
  department: Department;
  email: string;
}

const store = createStore<Staff[]>([]);
export const useStaff = store.use;

/** Also keeps the list used by staffById current. */
export function setStaff(next: Staff[]) {
  sharedStaff.splice(0, sharedStaff.length, ...next);
  store.set(next);
}

async function save(path: string, method: "POST" | "PUT", body: object): Promise<boolean> {
  try {
    const { staff } = await apiRequest<{ staff: Staff }>(path, { method, body: JSON.stringify(body) });
    const others = store.get().filter((member) => member.id !== staff.id);
    setStaff([...others, staff].sort((a, b) => a.name.localeCompare(b.name)));
    return true;
  } catch (error) {
    showProblem(error);
    return false;
  }
}

export const addStaff = (input: StaffInput) => save("/staff", "POST", input);
export const updateStaff = (id: string, input: StaffInput) => save(`/staff/${id}`, "PUT", input);
export interface NewLogin {
  staff: Staff;
  password: string;
  /** Days until the temporary password stops working. */
  days: number;
}

/** Creates a login, or resets the password of someone who has one. The password can only be seen once. */
export async function createLogin(id: string, staffId?: string): Promise<NewLogin | null> {
  try {
    const login = await apiRequest<NewLogin>(`/staff/${id}/login`, { method: "POST", body: JSON.stringify({ staffId }) });
    setStaff(store.get().map((member) => (member.id === id ? login.staff : member)));
    return login;
  } catch (error) {
    showProblem(error);
    return null;
  }
}

/** Only a system administrator can do this. */
export const setStaffRole = (id: string, role: UserRole, branch: string | null) =>
  save(`/staff/${id}/role`, "POST", { role, branch });
export const setStaffActive = (id: string, active: boolean) => save(`/staff/${id}/active`, "POST", { active });
