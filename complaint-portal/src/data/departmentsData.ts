// Placeholder department details. Replace with data from your backend.
import type { IconType } from "react-icons";
import {
  IoBusinessOutline,
  IoConstructOutline,
  IoHeadsetOutline,
  IoReceiptOutline,
} from "react-icons/io5";

import type { Department } from "../types/complaints";

export interface DepartmentInfo {
  name: Department;
  description: string;
  icon: IconType;
}

export const departments: DepartmentInfo[] = [
  {
    name: "Customer Care",
    description: "Customer queries, follow-ups and communication",
    icon: IoHeadsetOutline,
  },
  {
    name: "Technical Operations",
    description: "Water supply faults, leaks and meters",
    icon: IoConstructOutline,
  },
  {
    name: "Billing",
    description: "Accounts, bills and payment disputes",
    icon: IoReceiptOutline,
  },
  {
    name: "Other Departments",
    description: "Complaints handled by other teams",
    icon: IoBusinessOutline,
  },
];
