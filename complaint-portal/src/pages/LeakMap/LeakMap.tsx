import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import SelectFilter from "../../components/common/SelectFilter";
import { card, inputClass, secondaryButton, textLink } from "../../components/common/styles";
import PropertyDetails from "../../components/map/PropertyDetails";
import PageBanner from "../../components/layout/PageBanner";
import { settingsStore } from "../../data/settingsStore";
import { mapViews, useBaseMap } from "../../hooks/useBaseMap";
import { companyLayers, useCompanyMap } from "../../hooks/useCompanyMap";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import type { Complaint } from "../../types/complaints";
import { directionsUrl, findHotSpots } from "../../utils/geo";
import { hasGoogleKey, satelliteUrl } from "../../utils/googleTiles";
import { formatKwacha, formatM3, waterFigures } from "../../utils/waterLoss";

import bannerImage from "../../assets/slide45.jfif";

const KITWE: L.LatLngTuple = [-12.8167, 28.2];
const periods: Record<string, number> = { "Last 30 days": 30, "Last 90 days": 90, "Last 12 months": 366 };
const shows = ["Not resolved", "Resolved", "All"];
const colours: Record<string, string> = { Critical: "#C0392B", High: "#E07B24", Medium: "#6B4BC2", Low: "#5F7482" };
const DONE = "#1E8E5A";

const legend = [...Object.entries(colours).map(([name, colour]) => ({ name, colour })), { name: "Resolved", colour: DONE }];

export default function LeakMap() {
  const complaints = useVisibleComplaints();
  const settings = settingsStore.use();
  const navigate = useNavigate();
  const [now] = useState(() => Date.now());
  const [period, setPeriod] = useState("Last 90 days");
  const [show, setShow] = useState("All");
  const [kind, setKind] = useState("Leaks");

  const inPeriod = useMemo(
    () => complaints.filter((c) => new Date(c.receivedAt).getTime() > now - periods[period] * 86_400_000),
    [complaints, period, now]
  );
  const shown = useMemo(
    () =>
      inPeriod
        .filter((c) => c.gps && c.kind === (kind === "Leaks" ? "LEAK" : "SEWER"))
        .filter((c) => show === "All" || (c.status === "Resolved") === (show === "Resolved")),
    [inPeriod, kind, show]
  );
  const spots = useMemo(() => findHotSpots(inPeriod.filter((c) => c.kind === "LEAK")), [inPeriod]);
  const water = waterFigures(inPeriod.filter((c) => c.kind === "LEAK"), settings, now);

  const box = useRef<HTMLDivElement>(null);
  const map = useRef<{ map: L.Map; layer: L.LayerGroup } | null>(null);
  const [readyMap, setReadyMap] = useState<L.Map | null>(null);
  const { view, chooseView, problem } = useBaseMap(readyMap);
  const company = useCompanyMap(readyMap);
  const [account, setAccount] = useState("");

  useEffect(() => {
    if (!box.current) return;
    const created = L.map(box.current, { scrollWheelZoom: false }).setView(KITWE, 12);
    map.current = { map: created, layer: L.layerGroup().addTo(created) };
    setReadyMap(created);
    return () => {
      setReadyMap(null);
      created.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    const { layer } = map.current;
    layer.clearLayers();

    for (const spot of kind === "Leaks" ? spots : []) {
      L.circle([spot.latitude, spot.longitude], { radius: 150, color: "#0B3B9C", weight: 2, dashArray: "6 6", fillOpacity: 0.08, interactive: false }).addTo(layer);
    }
    // Unresolved ones last, so they are never hidden under a finished repair
    for (const complaint of [...shown].sort((a, b) => Number(b.status === "Resolved") - Number(a.status === "Resolved"))) {
      const { latitude, longitude } = complaint.gps!;
      const marker = L.circleMarker([latitude, longitude], {
        radius: complaint.priority === "Critical" ? 11 : 8,
        color: "#fff",
        weight: 2,
        fillColor: complaint.status === "Resolved" ? DONE : colours[complaint.priority],
        fillOpacity: 0.95,
        // So a click on a leak does not also open the property under it
        bubblingMouseEvents: false,
      });
      marker.bindPopup(popup(complaint, () => navigate(`/complaints/${complaint.id}`, { state: { from: "/leak-map", label: "Leak Map" } })));
      marker.addTo(layer);
    }
  }, [shown, spots, kind, navigate]);

  // The map gets narrower when the details open beside it
  const beside = company.property !== null;
  useEffect(() => {
    readyMap?.invalidateSize();
  }, [readyMap, beside]);

  const openInGoogle = () => {
    if (!readyMap) return;
    const { lat, lng } = readyMap.getCenter();
    window.open(satelliteUrl(lat, lng, readyMap.getZoom()), "_blank", "noopener,noreferrer");
  };

  // Move the map only when the filters change, not on every refresh
  const filterKey = `${period}-${show}-${kind}`;
  const fitted = useRef("");
  useEffect(() => {
    if (!map.current || shown.length === 0 || fitted.current === filterKey) return;
    fitted.current = filterKey;
    map.current.map.fitBounds(L.latLngBounds(shown.map((c) => [c.gps!.latitude, c.gps!.longitude])), { padding: [40, 40], maxZoom: 16 });
  }, [shown, filterKey]);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Leak Map" subtitle="Where problems are reported, and where the pipes keep breaking" image={bannerImage} />

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm">
        <SelectFilter label="Show" value={kind} onChange={setKind} options={["Leaks", "Sewer problems"]} />
        <SelectFilter label="Status" value={show} onChange={setShow} options={shows} />
        <SelectFilter label="Period" value={period} onChange={setPeriod} options={Object.keys(periods)} />
        <p className="text-sm text-[#5F6F7B]" aria-live="polite">{shown.length} on the map</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div role="group" aria-label="Map view" className="flex flex-wrap gap-1 rounded-3xl bg-[#EDF4FA] p-1">
            {mapViews.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                disabled={id !== "street" && !hasGoogleKey}
                onClick={() => chooseView(id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] disabled:cursor-not-allowed disabled:text-[#8A98A3] ${
                  view === id ? "bg-[#0B3B9C] text-white" : "text-[#4F6270] enabled:hover:text-[#102F46]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className={secondaryButton} onClick={openInGoogle}>
            Open this area in Google satellite
          </button>
          {!hasGoogleKey && (
            <p className="w-full text-sm text-[#5F6F7B]">
              The Google views switch on when the company's Google Maps key is added. Until then, the button opens the same
              place in Google Maps.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#E4EBF0] px-5 py-3 text-sm">
          <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <legend className="sr-only">Company map layers</legend>
            {companyLayers.map(({ id, label }) => (
              <label key={id} className="flex items-center gap-2 font-medium text-[#263F51]">
                <input type="checkbox" checked={company.shown.includes(id)} onChange={() => company.toggle(id)} className="h-4 w-4 accent-[#087E9A]" />
                {label}
              </label>
            ))}
          </fieldset>
          <form
            className="flex w-full gap-2 sm:ml-auto sm:w-auto"
            onSubmit={(event) => {
              event.preventDefault();
              if (account.trim().length >= 3) void company.findAccount(account);
            }}
          >
            <input type="search" aria-label="Find an account on the map" placeholder="Account or meter number" value={account} onChange={(event) => setAccount(event.target.value)} className={`${inputClass} sm:w-56`} />
            <button type="submit" disabled={company.busy} className="rounded-lg bg-[#087E9A] px-4 font-bold text-white hover:bg-[#066780] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/30 disabled:opacity-50">Find</button>
          </form>
          <p className="w-full text-[#5F6F7B]" role="status">
            {company.busy ? "Looking…" : company.message || (company.shown.includes("properties") ? "Zoom in to see the properties, then click one to see its account." : "")}
          </p>
        </div>
        <div className="flex flex-col lg:flex-row">
          <div ref={box} className="z-0 h-[480px] w-full min-w-0 bg-[#E6EEF4] lg:flex-1" aria-label="Map of reported problems" />
          {company.property && <PropertyDetails property={company.property} onClose={company.close} />}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 text-sm text-[#4F6270]">
          {legend.map(({ name, colour }) => (
            <span key={name} className="flex items-center gap-2">
              <i className="h-3 w-3 rounded-full" style={{ backgroundColor: colour }} aria-hidden="true" />
              {name}
            </span>
          ))}
          <span className="flex items-center gap-2">
            <i className="h-3 w-5 rounded-full border-2 border-dashed border-[#0B3B9C]" aria-hidden="true" />
            Keeps leaking
          </span>
          {problem && <span role="status" className="font-medium text-[#8A5A00]">{problem}</span>}
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className={card}>
          <h2 className="text-lg font-semibold text-[#102F46]">Places that keep leaking</h2>
          <p className="mt-1 text-sm text-[#5F6F7B]">Three or more leaks within 150 metres. The pipe may need replacing instead of another repair.</p>
          {spots.length === 0 ? (
            <p className="mt-5 text-sm text-[#4F6270]">None in this period.</p>
          ) : (
            <ol className="mt-4 divide-y divide-[#EEF2F5]">
              {spots.map((spot) => (
                <li key={`${spot.latitude},${spot.longitude}`} className="flex items-center justify-between gap-4 py-4 text-sm text-[#4F6270]">
                  <span>
                    <strong className="text-[#102F46]">{spot.complaints.length} leaks</strong> near {spot.complaints[0].landmark ?? "this place"}
                    <br />
                    {spot.complaints.map((c) => c.reference).join(", ")}
                  </span>
                  <a href={directionsUrl(spot)} target="_blank" rel="noreferrer" className={`shrink-0 ${textLink}`}>Directions</a>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold text-[#102F46]">Water lost through leaks</h2>
          <dl className="mt-4 divide-y divide-[#EEF2F5] text-sm">
            {[
              ["Being lost each day right now", water.losingPerDay, water.losingKwacha],
              ["Stopped each day by repairs", water.stoppedPerDay, water.stoppedKwacha],
              ["Lost in this period before repair", water.lostM3, water.lostKwacha],
            ].map(([label, m3, money]) => (
              <div key={label as string} className="flex items-baseline justify-between gap-4 py-3.5">
                <dt className="text-[#4F6270]">{label}</dt>
                <dd className="text-right">
                  <span className="font-display text-xl font-extrabold text-[#102F46]">{formatM3(m3 as number)}</span>
                  <span className="ml-2 text-[#5F6F7B]">{formatKwacha(money as number)}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-5 text-[#5F6F7B]">
            These are estimates, not measurements. They use an average loss for each type of leak and the water price, which a
            system administrator sets under Priorities &amp; SLA.
          </p>
        </section>
      </div>
    </div>
  );
}

/** Built as elements, never as HTML text, because the words come from customers. */
function popup(complaint: Complaint, open: () => void) {
  const root = document.createElement("div");
  const line = (tag: "strong" | "p", text: string) => {
    const element = document.createElement(tag);
    element.textContent = text;
    root.append(element);
  };
  line("strong", complaint.reference);
  line("p", `${complaint.subject}. ${complaint.landmark ?? ""}`);
  line("p", `${complaint.status}, ${complaint.priority.toLowerCase()} priority`);
  const satellite = document.createElement("a");
  satellite.textContent = "See it from above";
  satellite.href = satelliteUrl(complaint.gps!.latitude, complaint.gps!.longitude, 20);
  satellite.target = "_blank";
  satellite.rel = "noreferrer";
  satellite.style.cssText = "display:block;margin-bottom:6px;color:#087E9A;font-weight:700";
  root.append(satellite);
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Open complaint";
  button.style.cssText = "color:#087E9A;font-weight:700;cursor:pointer";
  button.addEventListener("click", open);
  root.append(button);
  return root;
}
