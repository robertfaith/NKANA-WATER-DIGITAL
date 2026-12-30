import { createStore } from "../utils/createStore";

/** The last thing that could not be saved. Shown at the bottom of every page. */
export const problemStore = createStore<{ message: string; at: number } | null>(null);
export const showProblem = (error: unknown) =>
  problemStore.set({
    message:
      error instanceof TypeError
        ? "Could not reach the server, so nothing was saved. Check your connection and try again."
        : error instanceof Error ? error.message : "That did not work. Please try again.",
    at: Date.now(),
  });
