import type { Customer } from "../types/complaints";
import { createStore } from "../utils/createStore";

/** Customers who have reported something. Customer Search looks through all of them on the server. */
const store = createStore<Customer[]>([]);
export const useCustomers = store.use;
export const setCustomers = store.set;

export const useCustomer = (accountNumber: string | undefined) =>
  store.use().find((customer) => customer.accountNumber === accountNumber);
