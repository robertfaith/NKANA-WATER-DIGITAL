import { useState, type FormEvent } from "react";

import { approvers } from "../../config/approvers";
import { useAuth } from "../../context/AuthContext";
import { staffById } from "../../data/complaintsData";
import { addDelayReason, reviewDelayReason } from "../../data/complaintsStore";
import { clockStart, useSlaTargets } from "../../data/slaStore";
import { useMyStaffId } from "../../hooks/useVisibleComplaints";
import type { Complaint, DelayCategory } from "../../types/complaints";
import {
  delayCategories,
  getDelayState,
  latestDelay,
  MAX_EXPLANATION,
  needsReason,
  newDateLimits,
  validateDelay,
  type DelayInput,
} from "../../utils/delays";
import { formatWaiting } from "../../utils/escalation";
import { formatDate } from "../../utils/formatDate";
import { formatDateTime } from "../../utils/formatDateTime";
import { card, inputClass, labelClass, primaryButton, secondaryButton } from "../common/styles";
import DelayBadge from "../complaints/DelayBadge";

const empty: DelayInput = { category: "", explanation: "", newDate: "" };

/** Shown only when a complaint is late, or was explained before. */
function DelayPanel({ complaint }: { complaint: Complaint }) {
  const { user } = useAuth();
  const myStaffId = useMyStaffId();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());
  const [form, setForm] = useState<DelayInput>(empty);
  const [showErrors, setShowErrors] = useState(false);
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState(false);
  const [busy, setBusy] = useState(false);

  const state = getDelayState(complaint, targets, now);
  const delays = complaint.delays ?? [];
  if (state === "none" && delays.length === 0) return null;

  const latest = latestDelay(complaint);
  const assignee = staffById(complaint.assignedToId);
  const isMine = myStaffId !== "" && complaint.assignedToId === myStaffId;
  const isApprover = user !== null && approvers.includes(user.userRole);
  const wroteIt = latest !== undefined && latest.byStaffId === myStaffId;
  const errors = validateDelay(form, delays, now);
  const limits = newDateLimits(now);
  const lateBy =
    now - clockStart(complaint) - targets[complaint.priority] * 3_600_000;

  const set = (key: keyof DelayInput) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setBusy(true);
    if (await addDelayReason(complaint.id, { ...form, category: form.category as DelayCategory })) {
      setForm(empty);
      setShowErrors(false);
    }
    setBusy(false);
  };

  const review = async (accepted: boolean) => {
    if (!accepted && !comment.trim()) {
      setCommentError(true);
      return;
    }
    setBusy(true);
    if (await reviewDelayReason(complaint.id, accepted, comment)) setComment("");
    setCommentError(false);
    setBusy(false);
  };

  const error = (key: keyof DelayInput) =>
    showErrors && errors[key] && <p className="mt-1 text-xs text-[#9B2C20]">{errors[key]}</p>;

  return (
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-[#102F46]">Why it is taking long</h2>
        {state !== "none" && <DelayBadge complaint={{ ...complaint, delays: undefined }} state={state} />}
      </div>

      {state !== "none" && !complaint.submission && lateBy > 0 && (
        <p className="mt-3 text-sm text-[#4F6270]">
          The target for {complaint.priority.toLowerCase()} priority is {targets[complaint.priority]} hours.
          This complaint is late by <strong>{formatWaiting(lateBy).toLowerCase()}</strong>.
        </p>
      )}
      {state === "unassigned" && (
        <p className="mt-3 text-sm text-[#4F6270]">
          It is late because nobody has been assigned to it yet.
        </p>
      )}

      {delays.length > 0 && (
        <ol className="mt-4 space-y-3">
          {[...delays].reverse().map((delay) => (
            <li key={delay.id} className="rounded-lg bg-[#F7F9FB] p-4 text-sm">
              <p className="font-semibold text-[#102F46]">{delay.category}</p>
              <p className="mt-1 leading-6 text-[#4F6270]">{delay.explanation}</p>
              <p className="mt-2 text-xs text-[#6F7F8A]">
                {delay.by} · {formatDateTime(delay.at)} · New date: {formatDate(delay.newDate)}
              </p>
              {delay.review && (
                <p
                  className={`mt-2 text-xs font-semibold ${
                    delay.review.accepted ? "text-[#17724A]" : "text-[#9B2C20]"
                  }`}
                >
                  {delay.review.accepted ? "Accepted" : "Rejected"} by {delay.review.by}
                  {delay.review.comment && `: ${delay.review.comment}`}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      {needsReason(state) &&
        (isMine ? (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <p className="text-sm font-semibold text-[#9B2C20]">
              {state === "rejected"
                ? "Your reason was rejected. Give a valid one."
                : state === "expired"
                  ? "The new date has passed. Explain why it is still not finished."
                  : "Explain why this complaint is late."}
            </p>
            <div>
              <label htmlFor="delay-category" className={labelClass}>Main reason</label>
              <select id="delay-category" value={form.category} onChange={set("category")} className={inputClass}>
                <option value="">Select a reason</option>
                {delayCategories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
              {error("category")}
            </div>
            <div>
              <label htmlFor="delay-explanation" className={labelClass}>What is holding it up?</label>
              <textarea
                id="delay-explanation"
                rows={4}
                maxLength={MAX_EXPLANATION}
                value={form.explanation}
                onChange={set("explanation")}
                placeholder="Say what the problem is and what you are doing about it"
                className={inputClass}
              />
              {error("explanation")}
            </div>
            <div>
              <label htmlFor="delay-date" className={labelClass}>New date it will be finished</label>
              <input
                id="delay-date"
                type="date"
                min={limits.min}
                max={limits.max}
                value={form.newDate}
                onChange={set("newDate")}
                className={inputClass}
              />
              {error("newDate")}
            </div>
            <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>Send reason</button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-[#5F6F7B]">
            {assignee?.name ?? "The assigned person"} has to explain the delay.
          </p>
        ))}

      {latest && !latest.review && complaint.status !== "Resolved" && state !== "expired" && (
        <div className="mt-5 space-y-4">
          {isApprover && !wroteIt ? (
            <>
              <div>
                <label htmlFor="delay-comment" className={labelClass}>Comment, needed if you reject it</label>
                <textarea
                  id="delay-comment"
                  rows={2}
                  maxLength={300}
                  value={comment}
                  onChange={(event) => {
                    setComment(event.target.value);
                    setCommentError(false);
                  }}
                  className={inputClass}
                />
                {commentError && (
                  <p className="mt-1 text-xs text-[#9B2C20]">Say why the reason is not valid.</p>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={busy} className={primaryButton} onClick={() => review(true)}>
                  Accept reason
                </button>
                <button type="button" disabled={busy} className={secondaryButton} onClick={() => review(false)}>
                  Reject reason
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#5F6F7B]">
              {isApprover
                ? "You gave this reason, so another supervisor or manager has to review it."
                : "A supervisor will decide whether this reason is valid."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default DelayPanel;
