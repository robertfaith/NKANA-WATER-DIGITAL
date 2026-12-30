import { useSyncExternalStore } from "react";
import { ReportDraft } from "../types/reports.types";
import { SubmissionResult } from "../types/services.types";
import { ApiError } from "./api";
import { listDrafts, removeDraft, saveDraft } from "./outboxFiles";
import { sendReport } from "./reportSender";
import { onSessionEnd, sessionStore } from "./session";

/** Reports written without a network. They are kept on the phone and sent as soon as it is back. */
let waiting: ReportDraft[] = [];
const listeners = new Set<() => void>();
const set = (next: ReportDraft[]) => {
  waiting = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useOutbox = () => useSyncExternalStore(subscribe, () => waiting, () => waiting);

const owner = () => sessionStore.getState().user?.accountNumber;
const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;

/** Only this customer's reports: someone else may have used the same phone. */
async function reload() {
  const account = owner();
  set(account ? (await listDrafts()).filter((d) => d.owner === account).sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : []);
}

export type SendResult = { sent: true; result: SubmissionResult } | { sent: false };

/** Sends a report now, or keeps it for later when there is no network. */
export async function submitReport(input: Pick<ReportDraft, "path" | "title" | "fields" | "photo">): Promise<SendResult> {
  const draft: ReportDraft = { ...input, key: newKey(), createdAt: new Date().toISOString(), owner: owner() ?? "" };
  try {
    return { sent: true, result: await sendReport(draft) };
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 0) throw e;
    await saveDraft(draft);
    await reload();
    return { sent: false };
  }
}

let sending: Promise<number> | null = null;

async function sendAll(): Promise<number> {
  await reload();
  let count = 0;
  for (const draft of waiting) {
    if (draft.problem || draft.owner !== owner()) continue;
    try {
      await sendReport(draft);
      await removeDraft(draft.key);
      count++;
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      // No network, signed out, busy or a server fault: keep it and try again later
      if (status === 0 || status === 401 || status === 429 || status >= 500) break;
      await saveDraft({ ...draft, problem: e instanceof Error ? e.message : "This report was refused." });
    }
  }
  await reload();
  return count;
}

/** Tries everything that is waiting. Answers how many were sent. */
export function sendWaiting(): Promise<number> {
  sending ??= sendAll()
    .catch(() => 0)
    .finally(() => {
      sending = null;
    });
  return sending;
}

export async function discardReport(key: string) {
  await removeDraft(key);
  await reload();
}

onSessionEnd(() => set([]));
