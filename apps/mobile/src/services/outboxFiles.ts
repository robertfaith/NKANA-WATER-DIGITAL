import { Directory, File, Paths } from "expo-file-system";
import { ReportDraft } from "../types/reports.types";

/** Unsent reports on a phone. Each one is a small file, with its photo next to it. */
const folder = () => {
  const directory = new Directory(Paths.document, "unsent-reports");
  if (!directory.exists) directory.create({ intermediates: true });
  return directory;
};
const draftFile = (key: string) => new File(folder(), `${key}.json`);
const photoFile = (key: string) => new File(folder(), `${key}.photo`);

export async function saveDraft(draft: ReportDraft): Promise<void> {
  let { photo } = draft;
  if (photo) {
    // The picture the camera made can be deleted by the phone at any time, so keep our own copy
    const copy = photoFile(draft.key);
    if (!copy.exists) await new File(photo.uri).copy(copy);
    photo = { ...photo, uri: copy.uri };
  }
  const file = draftFile(draft.key);
  if (!file.exists) file.create();
  file.write(JSON.stringify({ ...draft, photo }));
}

export async function listDrafts(): Promise<ReportDraft[]> {
  const drafts: ReportDraft[] = [];
  for (const item of folder().list()) {
    if (!(item instanceof File) || !item.name.endsWith(".json")) continue;
    try {
      const draft = JSON.parse(await item.text()) as ReportDraft;
      // The app's folder can move after an update, so work the photo's address out again
      drafts.push(draft.photo ? { ...draft, photo: { ...draft.photo, uri: photoFile(draft.key).uri } } : draft);
    } catch {
      // A half-written file from a sudden shutdown
    }
  }
  return drafts;
}

export async function removeDraft(key: string): Promise<void> {
  for (const file of [draftFile(key), photoFile(key)]) if (file.exists) file.delete();
}
