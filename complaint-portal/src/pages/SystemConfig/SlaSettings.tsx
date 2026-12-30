import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { card, inputClass, labelClass, primaryButton, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { saveSlaTargets, useSlaTargets } from "../../data/slaStore";
import LeakRates from "./LeakRates";
import type { ComplaintPriority } from "../../types/complaints";
import { priorities } from "../../utils/reportStats";

import bannerImage from "../../assets/slide45.jfif";

export default function SlaSettings() {
  const targets = useSlaTargets();
  const [draft, setDraft] = useState<Record<ComplaintPriority, string>>({
    Critical: String(targets.Critical),
    High: String(targets.High),
    Medium: String(targets.Medium),
    Low: String(targets.Low),
  });
  const [saved, setSaved] = useState(false);

  const valid = priorities.every((p) => Number.isInteger(Number(draft[p])) && Number(draft[p]) > 0);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const done = await saveSlaTargets({
      Critical: Number(draft.Critical),
      High: Number(draft.High),
      Medium: Number(draft.Medium),
      Low: Number(draft.Low),
    });
    setSaved(done);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Priorities & SLA" subtitle="How quickly each priority should be resolved" image={bannerImage} />
      <form onSubmit={handleSubmit} className={card}>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {priorities.map((priority) => (
            <div key={priority}>
              <label htmlFor={`sla-${priority}`} className={labelClass}>{priority} (hours)</label>
              <input
                id={`sla-${priority}`}
                type="number"
                min={1}
                step={1}
                value={draft[priority]}
                onChange={(event) => {
                  setDraft((current) => ({ ...current, [priority]: event.target.value }));
                  setSaved(false);
                }}
                className={inputClass}
              />
            </div>
          ))}
        </div>
        {!valid && <p className="mt-3 text-sm text-[#9B2C20]">Each target must be a whole number above 0.</p>}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={!valid} className={primaryButton}>Save targets</button>
          <span role="status" className="text-sm text-[#17724A]">{saved && "Targets saved."}</span>
        </div>
      </form>
      <p className="text-sm text-[#5F6F7B]">
        These decide when a complaint is late and moves up to a supervisor by itself. They are used in{" "}
        <Link to="/overdue-complaints" className={textLink}>Overdue Complaints</Link>,{" "}
        <Link to="/sla-performance" className={textLink}>SLA Performance</Link> and the Regulator Report. The first values
        are examples, so set the company's own.
      </p>
      <LeakRates />
    </div>
  );
}
