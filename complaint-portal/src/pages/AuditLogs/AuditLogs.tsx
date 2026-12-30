import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { headRow, inputClass, secondaryButton, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { useComplaints } from "../../data/complaintsStore";
import { showProblem } from "../../data/problemStore";
import { apiRequest } from "../../services/api";
import { downloadCsv } from "../../utils/exportCsv";
import { formatDateTime } from "../../utils/formatDateTime";

import bannerImage from "../../assets/slide45.jfif";

interface SystemEntry {
  id: string;
  at: string;
  action: string;
  actor: string;
  detail: string;
}
const actionNames: Record<string, string> = {
  LOGIN: "Signed in",
  LOGIN_FAILED: "Wrong password",
  LOGOUT: "Signed out",
  STAFF_ADDED: "Staff member added",
  STAFF_CHANGED: "Staff member changed",
  LOGIN_CREATED: "Login created",
  PASSWORD_RESET: "Password reset",
  PASSWORD_CHANGED: "Changed own password",
  ROLE_CHANGED: "Role changed",
  ACCOUNT_OPENED: "Opened a customer account",
  DOCUMENT_OPENED: "Opened an applicant's document",
  APPLICATION_CHECK: "Application: started checking",
  APPLICATION_DOCUMENTS: "Application: asked for documents",
  APPLICATION_VISIT: "Application: planned a site visit",
  APPLICATION_APPROVE: "Application approved",
  APPLICATION_DECLINE: "Application declined",
  APPLICATION_COMPLETE: "Application: work completed",
  APPLICATION_BRANCH: "Application: branch chosen",
  APPLICATION_NOTE: "Application: note added",
  STAFF_ACTIVATED: "Staff member activated",
  STAFF_DEACTIVATED: "Staff member deactivated",
  SETTINGS_CHANGED: "Settings changed",
  OUTAGE_NOTICE: "Outage notice sent",
  OUTAGE_CANCELLED: "Outage notice cancelled",
  ACCESS_APPROVED: "App access approved",
  ACCESS_REFUSED: "App access refused",
  FILE_UPLOAD: "File uploaded",
  BACKUP: "Backup saved",
};

export default function AuditLogs() {
  const complaints = useComplaints();
  const [search, setSearch] = useState("");

  const [system, setSystem] = useState<SystemEntry[]>([]);
  useEffect(() => {
    apiRequest<SystemEntry[]>("/audit-logs").then(setSystem).catch(showProblem);
  }, []);

  const entries = useMemo(
    () => [
      ...system.map((e) => ({ id: e.id, at: e.at, title: actionNames[e.action] ?? e.action, actor: e.actor, note: e.detail, complaintId: "", reference: "" })),
      ...complaints
        .flatMap((complaint) =>
          complaint.history.map((entry) => ({
            ...entry,
            complaintId: complaint.id,
            reference: complaint.reference,
          }))
        ),
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    [complaints, system]
  );

  const query = search.trim().toLowerCase();
  const visible = entries.filter((entry) =>
    [entry.reference, entry.title, entry.actor, entry.note ?? ""].some((v) => v.toLowerCase().includes(query))
  );

  const handleExport = () =>
    downloadCsv("nkana-audit-log.csv", [
      ["Date", "Complaint", "Action", "By", "Note"],
      ...visible.map((e) => [e.at, e.reference, e.title, e.actor, e.note ?? ""]),
    ]);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Audit Logs" subtitle="Who did what, and when. Nobody can change or delete these records" image={bannerImage} />
      <div className="flex flex-wrap items-center gap-4">
        <input
          type="search"
          aria-label="Search the audit log"
          placeholder="Reference, action or person"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={`${inputClass} sm:max-w-xs`}
        />
        <button type="button" className={secondaryButton} onClick={handleExport} disabled={visible.length === 0}>
          Export CSV
        </button>
        <p className="text-sm text-[#5F6F7B]">{visible.length} entries</p>
      </div>
      <section className="max-h-[640px] overflow-auto rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="sticky top-0">
            <tr className={headRow}>
              {["Date", "Complaint", "Action", "By", "Note"].map((name) => (
                <th key={name} scope="col" className="px-5 py-3">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F5] text-[#4F6270]">
            {visible.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-12 text-center">No entries match your search.</td></tr>
            )}
            {visible.map((entry) => (
              <tr key={entry.id}>
                <td className="whitespace-nowrap px-5 py-3">{formatDateTime(entry.at)}</td>
                <td className="whitespace-nowrap px-5 py-3">
                  {entry.complaintId && (<Link
                    to={`/complaints/${entry.complaintId}`}
                    state={{ from: "/audit-logs", label: "Audit Logs" }}
                    className={textLink}
                  >
                    {entry.reference}
                  </Link>)}
                </td>
                <td className="px-5 py-3 font-medium text-[#102F46]">{entry.title}</td>
                <td className="px-5 py-3">{entry.actor}</td>
                <td className="px-5 py-3">{entry.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[#6F7F8A]">
        Sign-ins and system changes show the latest 500. Exporting saves everything listed here.
      </p>
    </div>
  );
}
