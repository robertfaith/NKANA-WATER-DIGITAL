import { ReportDraft } from "../types/reports.types";

/** Unsent reports in a browser, kept in IndexedDB because it can hold photos. */
type Stored = ReportDraft & { blob?: Blob };

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("nkana-unsent", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("reports", { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("reports", mode);
      const request = action(transaction.objectStore("reports"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function saveDraft(draft: ReportDraft): Promise<void> {
  const blob = draft.photo ? await (await fetch(draft.photo.uri)).blob() : undefined;
  await run("readwrite", (store) => store.put({ ...draft, blob } satisfies Stored));
}

const urls = new Map<string, string>();
export async function listDrafts(): Promise<ReportDraft[]> {
  const rows = await run<Stored[]>("readonly", (store) => store.getAll() as IDBRequest<Stored[]>);
  return rows.map(({ blob, ...draft }) => {
    if (!blob || !draft.photo) return draft;
    const url = urls.get(draft.key) ?? URL.createObjectURL(blob);
    urls.set(draft.key, url);
    return { ...draft, photo: { ...draft.photo, uri: url } };
  });
}

export async function removeDraft(key: string): Promise<void> {
  await run("readwrite", (store) => store.delete(key));
  const url = urls.get(key);
  if (url) URL.revokeObjectURL(url);
  urls.delete(key);
}
