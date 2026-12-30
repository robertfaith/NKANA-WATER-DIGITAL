import { useState, type FormEvent } from "react";

import { card, inputClass, labelClass, primaryButton } from "../../components/common/styles";
import { saveSettings, settingsStore } from "../../data/settingsStore";

/** Used only for the estimate of lost water on the Leak Map. */
export default function LeakRates() {
  const { leakRates, tariff } = settingsStore.use();
  const [draft, setDraft] = useState(() => Object.fromEntries(Object.entries(leakRates).map(([name, rate]) => [name, String(rate)])));
  const [price, setPrice] = useState(String(tariff));
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const good = (value: string) => value.trim() !== "" && Number(value) >= 0;
  const valid = Object.values(draft).every(good) && good(price);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    setBusy(true);
    setSaved(await saveSettings({ leakRates: Object.fromEntries(Object.entries(draft).map(([name, rate]) => [name, Number(rate)])), tariff: Number(price) }));
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className={card}>
      <h2 className="text-lg font-semibold text-[#102F46]">Water lost through leaks</h2>
      <p className="mt-1 max-w-2xl text-sm text-[#5F6F7B]">
        Cubic metres lost each hour, on average. These are example values. Ask the company's engineers for theirs, because
        the Leak Map uses them to estimate lost water and money.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(draft).map(([name, rate]) => (
          <div key={name}>
            <label htmlFor={`rate-${name}`} className={labelClass}>{name}</label>
            <input id={`rate-${name}`} type="number" min={0} step="any" value={rate} className={inputClass}
              onChange={(event) => {
                setDraft((current) => ({ ...current, [name]: event.target.value }));
                setSaved(false);
              }} />
          </div>
        ))}
        <div>
          <label htmlFor="tariff" className={labelClass}>Water price, Kwacha per m³</label>
          <input id="tariff" type="number" min={0} step="any" value={price} className={inputClass}
            onChange={(event) => {
              setPrice(event.target.value);
              setSaved(false);
            }} />
        </div>
      </div>
      {!valid && <p className="mt-3 text-sm text-[#9B2C20]">Every box needs a number, 0 or more.</p>}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={!valid || busy} className={primaryButton}>Save water figures</button>
        <span role="status" className="text-sm text-[#17724A]">{saved && "Water figures saved."}</span>
      </div>
    </form>
  );
}
