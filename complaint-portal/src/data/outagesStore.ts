import { createStore } from "../utils/createStore";

export interface Outage {
  id: string;
  title: string;
  area: string;
  /** Null means every branch. */
  branch: string | null;
  reason: string;
  startsAt: string;
  endsAt: string;
  createdBy: string;
  cancelledAt: string | null;
}

export const outagesStore = createStore<Outage[]>([]);
/** How many customers are waiting for someone to approve their number. */
export const accessCountStore = createStore(0);
/** Water applications nobody has looked at yet. */
export const applicationCountStore = createStore(0);
