import { Platform } from "react-native";
import { API_URL } from "../constants/config";
import { MyReport } from "../types/reports.types";
import { api, getToken } from "./api";

export const getMyReports = () => api.get<MyReport[]>("/complaints");

/** The customer decides whether a report is really finished. */
export const answerRepair = (id: string, fixed: boolean, comment = "") =>
  api.post<{ ok: true }>(`/complaints/${id}/confirm`, { fixed, comment });

export async function getPhoto(reportId: string, photoId: string): Promise<{ uri: string; headers?: Record<string, string> }> {
  const uri = `${API_URL}/complaints/${reportId}/photos/${photoId}`;
  const headers = { Authorization: `Bearer ${await getToken()}` };
  if (Platform.OS !== "web") return { uri, headers };
  const response = await fetch(uri, { headers });
  if (!response.ok) throw new Error("Photo not available");
  return { uri: URL.createObjectURL(await response.blob()) };
}
