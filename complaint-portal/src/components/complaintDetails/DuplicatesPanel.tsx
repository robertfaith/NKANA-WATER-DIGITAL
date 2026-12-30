import { useState } from "react";
import { Link } from "react-router-dom";

import { assigners } from "../../config/approvers";
import { useAuth } from "../../context/AuthContext";
import { joinReport, separateReport, useComplaints } from "../../data/complaintsStore";
import type { Complaint } from "../../types/complaints";
import { formatDateTime } from "../../utils/formatDateTime";
import { likelySame } from "../../utils/geo";
import { card, secondaryButton, textLink } from "../common/styles";

/** Several customers often report the same burst pipe. Joining the reports makes them one job. */
function DuplicatesPanel({ complaint }: { complaint: Complaint }) {
  const { user } = useAuth();
  const all = useComplaints();
  const [busy, setBusy] = useState(false);

  const canJoin = user !== null && assigners.includes(user.userRole) && complaint.status !== "Resolved";
  const suggestions = canJoin ? likelySame(complaint, all) : [];
  const { duplicates } = complaint;
  if (duplicates.length === 0 && suggestions.length === 0) return null;

  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    await action();
    setBusy(false);
  };

  return (
    <section className={card}>
      {duplicates.length > 0 && (
        <>
          <h2 className="text-base font-semibold text-[#102F46]">
            {duplicates.length + 1} customers reported this
          </h2>
          <ul className="mt-3 divide-y divide-[#EEF2F5] text-sm">
            {duplicates.map((report) => (
              <li key={report.id} className="flex items-center justify-between gap-3 py-3">
                <span className="text-[#4F6270]">
                  <strong className="text-[#102F46]">{report.reference}</strong>
                  <br />
                  {report.customerName ?? "Customer"}, {report.contactNumber}
                </span>
                {canJoin && (
                  <button type="button" disabled={busy} className={`text-sm ${textLink}`} onClick={() => run(() => separateReport(complaint.id, report.id))}>
                    Separate
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {suggestions.length > 0 && (
        <div className={duplicates.length > 0 ? "mt-5 border-t border-[#EEF2F5] pt-5" : ""}>
          <h2 className="text-base font-semibold text-[#102F46]">Could be the same problem</h2>
          <p className="mt-1 text-sm text-[#5F6F7B]">These were reported close by. Join them only if you are sure.</p>
          <ul className="mt-3 space-y-3">
            {suggestions.map(({ complaint: other, metres }) => (
              <li key={other.id} className="rounded-xl bg-[#F3F8FC] p-4 text-sm text-[#4F6270]">
                <Link to={`/complaints/${other.id}`} className={textLink}>{other.reference}</Link>, {Math.round(metres)} m away
                <br />
                {other.subject}, {formatDateTime(other.receivedAt)}
                <button type="button" disabled={busy} className={`mt-3 w-full ${secondaryButton}`} onClick={() => run(() => joinReport(complaint.id, other.id))}>
                  Join to this complaint
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default DuplicatesPanel;
