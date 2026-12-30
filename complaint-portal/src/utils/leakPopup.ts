import { photoUrl } from "../services/api";
import type { Complaint } from "../types/complaints";

export const leakColours: Record<string, string> = { Critical: "#C0392B", High: "#E07B24", Medium: "#6B4BC2", Low: "#5F7482" };
export const RESOLVED = "#1E8E5A";
export const colourOf = (complaint: Complaint) => (complaint.status === "Resolved" ? RESOLVED : leakColours[complaint.priority]);

/** Built as elements, never as HTML text, because the words come from customers. */
export function leakPopup(complaint: Complaint, actions: { open: () => void; look?: () => void }) {
  const root = document.createElement("div");
  root.style.width = "210px";
  // The customer's own picture first, then what the team took at the place
  const photo = complaint.photos.find((p) => p.stage === "REPORT") ?? complaint.photos[0];
  if (photo) {
    const link = document.createElement("a");
    link.href = photoUrl(complaint.id, photo.id);
    link.target = "_blank";
    link.rel = "noreferrer";
    const image = document.createElement("img");
    image.src = link.href;
    image.alt = "Photo of the problem";
    image.style.cssText = "display:block;width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:8px;background:#EDF4FA";
    link.append(image);
    root.append(link);
  }
  const line = (tag: "strong" | "p", text: string) => {
    const element = document.createElement(tag);
    element.textContent = text;
    root.append(element);
  };
  line("strong", complaint.reference);
  line("p", `${complaint.subject}. ${complaint.landmark ?? ""}`);
  line("p", `${complaint.status}, ${complaint.priority.toLowerCase()} priority`);
  const style = "display:block;margin-top:6px;color:#087E9A;font-weight:700;cursor:pointer";
  const action = (text: string, run: () => void) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.style.cssText = style;
    button.addEventListener("click", run);
    root.append(button);
  };
  if (actions.look) action("See this place in 3D", actions.look);
  action("Open complaint", actions.open);
  return root;
}
