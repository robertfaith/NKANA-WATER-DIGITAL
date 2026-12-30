import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import NextStep from "../components/NextStep";
import StatusLabel from "../components/StatusLabel";
import { api, documentUrl, messageOf } from "../lib/api";
import { dateTime, longDay, type ApplicationDetails } from "../lib/applications";
import { canHandle, useAuth } from "../lib/auth";

export default function ApplicationPage() {
  const { id = "" } = useParams();
  return <Details key={id} id={id} />;
}

function Details({ id }: { id: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [a, setA] = useState<ApplicationDetails>();
  const [branches, setBranches] = useState<string[]>([]);
  const [error, setError] = useState("");
  const handles = canHandle(user?.role ?? "");

  const load = useCallback(() => api<ApplicationDetails>(`/applications/${id}`).then((next) => { setA(next); setError(""); }, (problem: unknown) => setError(messageOf(problem))), [id]);
  useEffect(() => {
    void load();
    api<{ branches: string[] }>("/applications").then((answer) => setBranches(answer.branches), () => undefined);
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  const chooseBranch = (branch: string) => {
    if (!branch) return;
    api<ApplicationDetails>(`/applications/${id}/action`, { action: "branch", branch }).then((next) => { setA(next); setError(""); }, (problem: unknown) => setError(messageOf(problem)));
  };

  const back = (
    // Opened from a link, there is no list to go back to
    <button type="button" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/"))} className="link text-sm">Back to applications</button>
  );
  const problem = error && <p role="alert" className="rounded-xl bg-[#fcf1dc] px-4 py-3 text-sm font-medium text-[#8a5a00]">{error}</p>;
  if (!a) return <div className="space-y-5">{back}{problem || <p className="text-dim">Loading…</p>}</div>;

  const facts: [string, string][] = [
    ["Property", a.address],
    ["Phone", a.phone.replace(/^\+260(\d{2})(\d{3})(\d{4})$/, "+260 $1 $2 $3")],
    ["Email", a.email || "Not given"],
    ["NRC number", a.nrc],
    ["Sent", dateTime(a.submittedAt)],
  ];
  if (a.accountNumber) facts.push(["Account of the property", a.accountNumber]);
  if (a.existingCustomer && a.existingCustomer !== a.accountNumber) facts.push(["Already a customer with", a.existingCustomer]);
  if (a.visitDate) facts.push(["Site visit", longDay(a.visitDate)]);

  return (
    <div className="space-y-5">
      {back}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl font-extrabold">{a.fullName}</h1>
        <StatusLabel status={a.status} />
        <p className="w-full text-dim">{a.type}, {a.reference}</p>
      </div>
      {problem}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <aside className="panel p-6 lg:sticky lg:top-6 lg:order-2">
          {handles ? <NextStep key={a.status} application={a} onChanged={setA} /> : <p className="text-sm leading-6 text-dim">You can follow this application. Customer service and supervisors work on it.</p>}
          {handles && user?.role !== "BRANCH_MANAGER" && !["Completed", "Declined"].includes(a.status) && (
            <div className="mt-6 border-t border-line pt-5">
              <label htmlFor="branch" className="label">Branch that does the work</label>
              <select id="branch" value={a.branch ?? ""} onChange={(e) => chooseBranch(e.target.value)} className="input">
                {!a.branch && <option value="">Choose a branch</option>}
                {[...new Set([...(a.branch ? [a.branch] : []), ...branches])].map((name) => <option key={name}>{name}</option>)}
              </select>
              {!a.branch && <p className="mt-2 text-sm text-dim">The branch manager sees it once you choose.</p>}
            </div>
          )}
        </aside>

        <div className="space-y-6">
          <section className="panel p-6">
            <h2 className="text-lg font-bold">Applicant and property</h2>
            <dl className="mt-3 divide-y divide-line text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
                  <dt className="text-dim">{label}</dt>
                  <dd className="font-medium break-words">
                    {value}
                    {label === "Account of the property" && !a.accountChecked && (
                      <span className="mt-1 block font-normal text-[#8a5a00]">The applicant typed this number. Check that the account is theirs.</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="panel p-6">
            <h2 className="text-lg font-bold">Documents</h2>
            <p className="mt-1 text-sm text-dim">Opening a document is recorded in the audit logs.</p>
            <ul className="mt-3 divide-y divide-line text-sm">
              {a.documents.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-4 py-3">
                  <span className="min-w-0">
                    <span className="block font-medium break-words">{d.name}</span>
                    <span className="text-dim">{dateTime(d.at)}</span>
                  </span>
                  <a href={documentUrl(a.id, d.id)} target="_blank" rel="noreferrer" className="link shrink-0">{d.pdf ? "Download PDF" : "Open photo"}</a>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel p-6">
            <h2 className="text-lg font-bold">History</h2>
            <ol className="mt-4 space-y-5 border-l-[3px] border-[#bfd8f3] pl-5 text-sm">
              {[...a.history].reverse().map((e) => (
                <li key={e.id}>
                  <p className="font-semibold">{e.title}</p>
                  {e.note && <p className="mt-0.5 leading-6 break-words">{e.note}</p>}
                  <p className="text-dim">{e.actor}, {dateTime(e.at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
