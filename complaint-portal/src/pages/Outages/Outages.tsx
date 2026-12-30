import { useState, type FormEvent } from "react";

import { card, inputClass, labelClass, primaryButton, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { useAuth } from "../../context/AuthContext";
import { outagesStore, type Outage } from "../../data/outagesStore";
import { showProblem } from "../../data/problemStore";
import { settingsStore } from "../../data/settingsStore";
import { syncAll } from "../../data/sync";
import { apiRequest } from "../../services/api";
import { formatDateTime } from "../../utils/formatDateTime";

import bannerImage from "../../assets/slide45.jfif";

const empty = { title: "", area: "", reason: "", startsAt: "", endsAt: "" };

export default function Outages() {
  const { user } = useAuth();
  const outages = outagesStore.use();
  const { branches } = settingsStore.use();
  const ownBranch = user?.userRole === "BRANCH_MANAGER" ? user.branch : undefined;
  const [form, setForm] = useState(empty);
  const [branch, setBranch] = useState(ownBranch ?? "");
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [now] = useState(() => Date.now());

  const set = (key: keyof typeof empty) => (event: { target: { value: string } }) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setSent("");
  };
  const wrongOrder = form.startsAt !== "" && form.endsAt !== "" && form.endsAt <= form.startsAt;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (wrongOrder) return;
    setBusy(true);
    try {
      const { customers } = await apiRequest<{ customers: number }>("/outages", {
        method: "POST",
        body: JSON.stringify({ ...form, branch: branch || null, sms, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() }),
      });
      setSent(`Notice sent to ${customers} ${customers === 1 ? "customer" : "customers"}.`);
      setForm(empty);
      setSms(false);
      await syncAll();
    } catch (error) {
      showProblem(error);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (outage: Outage) => {
    if (!window.confirm(`Tell customers that "${outage.title}" is over or cancelled?`)) return;
    try {
      await apiRequest(`/outages/${outage.id}/cancel`, { method: "POST" });
      await syncAll();
    } catch (error) {
      showProblem(error);
    }
  };

  const stateOf = (o: Outage) =>
    o.cancelledAt ? "Cancelled" : new Date(o.endsAt).getTime() < now ? "Finished" : new Date(o.startsAt).getTime() > now ? "Planned" : "Happening now";

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Outage Notices" subtitle="Tell customers about interruptions before they complain" image={bannerImage} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <form onSubmit={submit} className={`space-y-5 ${card}`}>
          <h2 className="text-lg font-semibold text-[#102F46]">New notice</h2>
          <div>
            <label htmlFor="o-title" className={labelClass}>Title</label>
            <input id="o-title" required minLength={5} maxLength={100} value={form.title} onChange={set("title")} placeholder="Planned maintenance" className={inputClass} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="o-branch" className={labelClass}>Customers of</label>
              <select id="o-branch" value={branch} disabled={Boolean(ownBranch)} onChange={(event) => setBranch(event.target.value)} className={inputClass}>
                {!ownBranch && <option value="">Every branch</option>}
                {branches.map((name) => <option key={name}>{name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="o-area" className={labelClass}>Area affected</label>
              <input id="o-area" required minLength={3} maxLength={200} value={form.area} onChange={set("area")} placeholder="Riverside and Parklands" className={inputClass} />
            </div>
            <div>
              <label htmlFor="o-start" className={labelClass}>Starts</label>
              <input id="o-start" type="datetime-local" required value={form.startsAt} onChange={set("startsAt")} className={inputClass} />
            </div>
            <div>
              <label htmlFor="o-end" className={labelClass}>Water should be back</label>
              <input id="o-end" type="datetime-local" required value={form.endsAt} onChange={set("endsAt")} className={inputClass} />
              {wrongOrder && <p className="mt-1 text-xs text-[#9B2C20]">This must be after the start.</p>}
            </div>
          </div>
          <div>
            <label htmlFor="o-reason" className={labelClass}>What customers should know</label>
            <textarea id="o-reason" required minLength={5} maxLength={500} rows={3} value={form.reason} onChange={set("reason")} placeholder="We are replacing a pump. Please store enough water." className={inputClass} />
          </div>
          <label className="flex items-start gap-3 text-sm text-[#4F6270]">
            <input type="checkbox" checked={sms} onChange={(event) => setSms(event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#087E9A]" />
            <span>Also send a text message. Each one costs money, and none are sent until the company's SMS service is set up.</span>
          </label>
          <button type="submit" disabled={busy} className={primaryButton}>Send notice</button>
          <p role="status" className="text-sm font-medium text-[#17724A]">{sent}</p>
        </form>

        <section className={card}>
          <h2 className="text-lg font-semibold text-[#102F46]">Last 30 days</h2>
          {outages.length === 0 && <p className="mt-3 text-sm text-[#5F6F7B]">No notices have been sent.</p>}
          <ul className="mt-2 divide-y divide-[#EEF2F5]">
            {outages.map((outage) => {
              const state = stateOf(outage);
              return (
                <li key={outage.id} className="py-4 text-sm text-[#4F6270]">
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong className="text-base text-[#102F46]">{outage.title}</strong>
                    <span className={`font-semibold ${state === "Happening now" ? "text-[#B4540A]" : state === "Planned" ? "text-[#087E9A]" : "text-[#5F6F7B]"}`}>{state}</span>
                  </p>
                  <p className="mt-1">{outage.area}, {outage.branch ?? "every branch"}</p>
                  <p>{formatDateTime(outage.startsAt)} to {formatDateTime(outage.endsAt)}</p>
                  <p className="mt-1">{outage.reason}</p>
                  {(state === "Planned" || state === "Happening now") && (!ownBranch || outage.branch === ownBranch) && (
                    <button type="button" onClick={() => cancel(outage)} className={`mt-2 ${textLink}`}>Water is back or it was cancelled</button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
