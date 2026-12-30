import { useState, type FormEvent } from "react";

import { api, messageOf } from "../lib/api";
import type { ApplicationDetails, Status } from "../lib/applications";
import { canDecide, useAuth } from "../lib/auth";

type Action = "check" | "documents" | "visit" | "approve" | "decline" | "complete" | "note";

interface Step {
  label: string;
  /** What the applicant reads before the message. Notes are for staff only. */
  tells?: string;
  message?: string;
  required?: boolean;
  look: string;
}

const steps: Record<Action, Step> = {
  check: { label: "Start checking", tells: "We are checking your application.", look: "button-main" },
  documents: { label: "Ask for documents", tells: "We need more documents from you:", message: "Which documents are missing?", required: true, look: "button-plain" },
  visit: { label: "Plan a site visit", tells: "Our team will visit the property on", message: "Anything the applicant should prepare? (optional)", look: "button-plain" },
  approve: { label: "Approve", tells: "Your application is approved.", message: "What happens next, for example the fee and where to pay (optional)", look: "button-main" },
  decline: { label: "Decline", tells: "We could not approve your application.", message: "Why? The applicant reads this.", required: true, look: "button-stop" },
  complete: { label: "Work is completed", tells: "The work is done.", message: "Message to the applicant (optional)", look: "button-main" },
  note: { label: "Add a note", message: "Note for staff. The applicant does not see it.", required: true, look: "button-plain" },
};

/** The server allows the same steps. */
const allowed: Record<Status, Action[]> = {
  Received: ["check", "documents", "decline"],
  "Being checked": ["approve", "visit", "documents", "decline"],
  "Documents needed": ["check", "decline"],
  "Site visit": ["approve", "visit", "documents", "decline"],
  Approved: ["complete"],
  Completed: [],
  Declined: [],
};

const today = () => new Date().toLocaleDateString("en-CA");

export default function NextStep({ application, onChanged }: { application: ApplicationDetails; onChanged: (next: ApplicationDetails) => void }) {
  const { user } = useAuth();
  const [action, setAction] = useState<Action | null>(null);
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const decides = canDecide(user?.role ?? "");
  const options = [...allowed[application.status].filter((name) => decides || (name !== "approve" && name !== "decline")), "note" as const];
  const waitsForDecision = !decides && (application.status === "Being checked" || application.status === "Site visit");

  const open = (next: Action | null) => {
    setAction(next);
    setMessage("");
    setDate("");
    setError("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!action) return;
    setBusy(true);
    setError("");
    try {
      onChanged(await api<ApplicationDetails>(`/applications/${application.id}/action`, { action, message: message.trim(), ...(action === "visit" && { date }) }));
      open(null);
    } catch (problem) {
      setError(messageOf(problem));
    }
    setBusy(false);
  };

  const chosen = action && steps[action];
  if (chosen)
    return (
      <form onSubmit={submit} className="space-y-4">
        <h2 className="text-lg font-bold">{chosen.label}</h2>
        {action === "visit" && (
          <div>
            <label htmlFor="visit-date" className="label">Date of the visit</label>
            <input id="visit-date" type="date" required min={today()} value={date} onChange={(e) => setDate(e.target.value)} className="input" />
          </div>
        )}
        {chosen.message && (
          <div>
            <label htmlFor="message" className="label">{chosen.message}</label>
            <textarea id="message" rows={4} maxLength={300} required={chosen.required} value={message} onChange={(e) => setMessage(e.target.value)} className="input" />
          </div>
        )}
        {chosen.tells && (
          <p className="rounded-xl bg-[#f3f8fc] p-4 text-sm leading-6 text-dim">
            <strong className="block text-ink">The applicant will read</strong>
            {chosen.tells} {action === "visit" && (date ? `${new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.` : "(date).")} {message}
          </p>
        )}
        {error && <p role="alert" className="text-sm font-medium text-[#9b2c20]">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className={`button ${chosen.look === "button-stop" ? "button-stop" : "button-main"}`}>{action === "note" ? "Save note" : chosen.label}</button>
          <button type="button" disabled={busy} onClick={() => open(null)} className="button button-plain">Cancel</button>
        </div>
      </form>
    );

  return (
    <>
      <h2 className="text-lg font-bold">Next step</h2>
      {waitsForDecision && <p className="mt-1 text-sm leading-6 text-dim">A supervisor or manager approves or declines it.</p>}
      {options.length === 1 && <p className="mt-1 text-sm leading-6 text-dim">This application is finished.</p>}
      <div className="mt-4 grid gap-3">
        {options.map((name) => (
          <button key={name} type="button" onClick={() => open(name)} className={`button ${steps[name].look}`}>
            {name === "visit" && application.status === "Site visit" ? "Change the visit" : name === "check" && application.status === "Documents needed" ? "Check it without the documents" : steps[name].label}
          </button>
        ))}
      </div>
    </>
  );
}
