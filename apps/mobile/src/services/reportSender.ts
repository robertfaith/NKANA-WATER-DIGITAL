import { Platform } from "react-native";
import { ReportDraft } from "../types/reports.types";
import { PickedFile, SubmissionResult } from "../types/services.types";
import { api } from "./api";

/** Phones send { uri, name, type }. A browser needs the real file contents instead. */
export async function appendFile(form: FormData, field: string, file: PickedFile) {
  if (Platform.OS === "web") {
    form.append(field, await (await fetch(file.uri)).blob(), file.name);
    return;
  }
  form.append(field, { uri: file.uri, name: file.name, type: file.mimeType ?? "application/octet-stream" } as unknown as Blob);
}

export async function sendReport(draft: ReportDraft): Promise<SubmissionResult> {
  const form = new FormData();
  for (const [name, value] of Object.entries(draft.fields)) form.append(name, value);
  if (draft.photo) await appendFile(form, "photo", draft.photo);
  return api.upload<SubmissionResult>(draft.path, form, { "x-report-key": draft.key });
}
