import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Pipeline, { type Filter } from "../components/Pipeline";
import StatusLabel from "../components/StatusLabel";
import { api, messageOf } from "../lib/api";
import { daysText, finished, longDay, stages, waitingDays, type Application } from "../lib/applications";
import { useAuth } from "../lib/auth";

const NO_BRANCH = "No branch yet";

export default function Applications() {
  const { user } = useAuth();
  const [list, setList] = useState<Application[]>();
  const [branches, setBranches] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [query, setQuery] = useSearchParams();
  const step = (query.get("step") as Filter | null) ?? "All open";
  const branch = query.get("branch") ?? "";
  const search = query.get("find") ?? "";
  // Kept in the address, so going back from an application shows the same list
  const change = (name: string, value: string) =>
    setQuery((before) => {
      if (value) before.set(name, value);
      else before.delete(name);
      return before;
    }, { replace: true });

  const load = useCallback(
    () =>
      api<{ applications: Application[]; branches: string[] }>("/applications").then(
        (answer) => {
          setList(answer.applications);
          setBranches(answer.branches);
          setNow(Date.now());
          setError("");
        },
        (problem: unknown) => setError(messageOf(problem))
      ),
    []
  );
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => document.visibilityState === "visible" && void load(), 30_000);
    window.addEventListener("focus", load);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  const inBranch = useMemo(() => (list ?? []).filter((a) => !branch || (a.branch ?? NO_BRANCH) === branch), [list, branch]);
  const shown = useMemo(() => {
    const words = search.toLowerCase().trim();
    return inBranch
      .filter((a) => (words ? true : step === "Finished" ? finished.includes(a.status) : step === "All open" ? stages.includes(a.status) : a.status === step))
      .filter((a) => [a.fullName, a.reference, a.address].some((text) => text.toLowerCase().includes(words)))
      // The longest waiting comes first, except when looking back
      .sort((a, b) => (step === "Finished" ? -1 : 1) * a.submittedAt.localeCompare(b.submittedAt));
  }, [inBranch, step, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Applications</h1>
        <button type="button" aria-pressed={step === "Finished"} onClick={() => change("step", step === "Finished" ? "" : "Finished")} className="link text-sm">
          {step === "Finished" ? "Back to open applications" : `Finished applications (${inBranch.filter((a) => finished.includes(a.status)).length})`}
        </button>
      </div>

      <Pipeline applications={inBranch} chosen={step} onChoose={(next) => change("step", next === "All open" ? "" : next)} />

      {error && (
        <p role="alert" className="rounded-xl bg-[#fcf1dc] px-4 py-3 text-sm font-medium text-[#8a5a00]">
          {error} <button type="button" onClick={() => void load()} className="link">Try again</button>
        </p>
      )}

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
          <input type="search" aria-label="Find an application" placeholder="Name, reference or address" value={search} onChange={(e) => change("find", e.target.value)} className="input sm:max-w-xs" />
          {user?.role !== "BRANCH_MANAGER" && (
            <select aria-label="Branch" value={branch} onChange={(e) => change("branch", e.target.value)} className="input sm:max-w-52">
              <option value="">All branches</option>
              <option>{NO_BRANCH}</option>
              {branches.map((name) => <option key={name}>{name}</option>)}
            </select>
          )}
          <p className="text-sm text-dim sm:ml-auto" aria-live="polite">
            {list && `${shown.length} ${search ? "found" : step === "All open" ? "open" : step.toLowerCase()}`}
          </p>
        </div>

        {!list ? (
          !error && <p className="border-t border-line p-8 text-center text-sm text-dim">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="border-t border-line p-8 text-center text-sm text-dim">
            {list.length === 0 ? "No applications yet. They appear here as soon as someone applies in the app." : "Nothing here. Try another step or branch."}
          </p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {shown.map((a) => {
              const days = waitingDays(a.submittedAt, now);
              const open = stages.includes(a.status);
              return (
                <li key={a.id}>
                  <Link to={`/applications/${a.id}`} className="grid gap-x-5 gap-y-1 px-4 py-4 hover:bg-[#f1f8fc] focus-visible:bg-[#f1f8fc] focus-visible:outline-none sm:grid-cols-[1.3fr_1.5fr_1fr_auto] sm:items-center sm:px-5">
                    <span>
                      <strong className="block">{a.fullName}</strong>
                      <span className="text-sm text-dim">{a.reference}</span>
                    </span>
                    <span className="text-sm">
                      <span className="block font-medium">{a.type}</span>
                      <span className="text-dim">{a.address}</span>
                    </span>
                    <span className="text-sm">
                      <span className={`block ${a.branch ? "" : "text-[#8a5a00]"}`}>{a.branch ?? NO_BRANCH}</span>
                      {open && (
                        <span className={days >= 14 ? "font-semibold text-[#9b2c20]" : "text-dim"}>
                          {a.status === "Site visit" && a.visitDate ? `Visit ${longDay(a.visitDate)}` : days === 0 ? "Sent today" : `Waiting ${daysText(days)}`}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 sm:mt-0 sm:w-40 sm:text-right"><StatusLabel status={a.status} /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
