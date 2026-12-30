import { useState } from "react";

import { approvers } from "../../config/approvers";
import { useAuth } from "../../context/AuthContext";
import {
  approveResolution,
  escalateComplaint,
  returnResolution,
  startWork,
  submitResolution,
} from "../../data/complaintsStore";
import { useSlaTargets } from "../../data/slaStore";
import { useMyStaffId } from "../../hooks/useVisibleComplaints";
import type { Complaint } from "../../types/complaints";
import { getDelayState, needsReason } from "../../utils/delays";
import { formatDateTime } from "../../utils/formatDateTime";
import { card, inputClass, labelClass, primaryButton, secondaryButton } from "../common/styles";

const grey = "text-sm text-[#5F6F7B]";

function WorkPanel({ complaint }: { complaint: Complaint }) {
  const { user } = useAuth();
  const me = useMyStaffId();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());

  const [note, setNote] = useState("");
  const [materials, setMaterials] = useState("");
  const [before, setBefore] = useState<File | null>(null);
  const [after, setAfter] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Late work cannot be closed until the delay is explained and the reason is accepted
  const delayState = getDelayState(complaint, targets, now);
  const mustExplain = needsReason(delayState);
  const { status, submission } = complaint;
  const isApprover = user !== null && approvers.includes(user.userRole);
  const canWork = isApprover || complaint.assignedToId === me;
  const photoNeeded = complaint.kind !== "COMPLAINT";

  /** The form is only cleared when the server has saved it. */
  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    setError("");
    if (await action()) {
      setNote("");
      setMaterials("");
      setBefore(null);
      setAfter(null);
    }
    setBusy(false);
  };
  const withNote = (action: () => Promise<boolean>, check?: () => string) => () => {
    const problem = !note.trim() ? "Please write a note first." : (check?.() ?? "");
    if (problem) setError(problem);
    else void run(action);
  };

  const noteField = (label: string) => (
    <div>
      <label htmlFor="work-note" className={labelClass}>{label}</label>
      <textarea
        id="work-note"
        rows={3}
        maxLength={500}
        value={note}
        aria-invalid={error !== ""}
        onChange={(event) => {
          setNote(event.target.value);
          setError("");
        }}
        className={inputClass}
      />
    </div>
  );
  const photoField = (id: string, label: string, onPick: (file: File | null) => void) => (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          onPick(event.target.files?.[0] ?? null);
          setError("");
        }}
        className="w-full text-sm text-[#4F6270] file:mr-3 file:rounded-full file:border-0 file:bg-[#DDF3F7] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#066780]"
      />
    </div>
  );
  const errorText = error && <p role="alert" className="text-sm text-[#9B2C20]">{error}</p>;

  let content;
  if (status === "Resolved") {
    content = (
      <p className={grey}>
        {complaint.confirmedAt
          ? `The customer confirmed it is fixed on ${formatDateTime(complaint.confirmedAt)}.`
          : "This is resolved. The customer has been asked to confirm that it is fixed."}
      </p>
    );
  } else if (complaint.assignedToId === null) {
    content = <p className={grey}>Assign this complaint to someone before work can start.</p>;
  } else if (submission) {
    const blocked = delayState !== "none" && delayState !== "accepted";
    content = (
      <>
        <div className="rounded-lg bg-[#FCF1DC] px-4 py-3 text-sm text-[#8A5A00]">
          <p className="font-semibold">Waiting for approval</p>
          <p className="mt-1">{submission.note}</p>
          <p className="mt-1 text-xs">{submission.by}, {formatDateTime(submission.at)}</p>
        </div>
        {!isApprover ? (
          <p className={grey}>A supervisor needs to approve this resolution.</p>
        ) : (
          <>
            {submission.byId === me && <p className={grey}>You submitted this, so someone else has to approve it.</p>}
            {blocked && (
              <p className="text-sm text-[#9B2C20]">This was finished late. Accept a reason for the delay before you approve it.</p>
            )}
            {noteField("Reason, if returning it")}
            {errorText}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className={primaryButton}
                disabled={busy || blocked || submission.byId === me}
                onClick={() => run(() => approveResolution(complaint.id))}
              >
                Approve
              </button>
              <button type="button" className={secondaryButton} disabled={busy} onClick={withNote(() => returnResolution(complaint.id, note))}>
                Return for more work
              </button>
            </div>
          </>
        )}
      </>
    );
  } else if (!canWork) {
    content = <p className={grey}>Only the person it is assigned to, or a supervisor, can work on this.</p>;
  } else if (status === "Open" || status === "Pending") {
    content = (
      <button type="button" className={`${primaryButton} w-full`} disabled={busy} onClick={() => run(() => startWork(complaint.id))}>
        Start work
      </button>
    );
  } else {
    content = (
      <>
        {mustExplain && (
          <p className="text-sm text-[#9B2C20]">
            This complaint is late. The delay must be explained before the work can be submitted.
          </p>
        )}
        {noteField("What was found or done")}
        <div>
          <label htmlFor="work-materials" className={labelClass}>Materials used, if any</label>
          <input id="work-materials" maxLength={500} value={materials} onChange={(event) => setMaterials(event.target.value)} placeholder="2 m of 50 mm pipe, 2 joints" className={inputClass} />
        </div>
        {photoField("photo-before", "Photo before the repair, if you have one", setBefore)}
        {photoField("photo-after", photoNeeded ? "Photo of the finished repair" : "Photo of the finished work, if it helps", setAfter)}
        {errorText}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={primaryButton}
            disabled={busy || mustExplain}
            onClick={withNote(
              () => submitResolution(complaint.id, { note, materials, before, after }),
              () => (photoNeeded && !after ? "Add a photo of the finished repair." : "")
            )}
          >
            {busy ? "Saving" : "Submit resolution"}
          </button>
          {status === "Escalated" ? (
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => run(() => startWork(complaint.id))}>
              Resume work
            </button>
          ) : (
            <button type="button" className={secondaryButton} disabled={busy} onClick={withNote(() => escalateComplaint(complaint.id, note))}>
              Escalate
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <section className={card}>
      <h2 className="text-base font-semibold text-[#102F46]">Work on this complaint</h2>
      {complaint.reopenedCount > 0 && (
        <p className="mt-3 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm font-medium text-[#9B2C20]">
          The customer said it was not fixed{complaint.reopenedCount > 1 && ` (${complaint.reopenedCount} times)`}.
        </p>
      )}
      <div className="mt-4 space-y-4">{content}</div>
    </section>
  );
}

export default WorkPanel;
