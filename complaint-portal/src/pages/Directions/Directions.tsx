import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { IoArrowBackOutline, IoVolumeHighOutline, IoVolumeMuteOutline } from "react-icons/io5";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { primaryButton, secondaryButton, textLink } from "../../components/common/styles";
import { hasSatellite, mapViews, useBaseMap } from "../../hooks/useBaseMap";
import { apiRequest } from "../../services/api";
import type { Point } from "../../utils/geo";
import { distanceText, instruction, progressOn, timeText, voiceFor, type RoadRoute } from "../../utils/navigation";

const START = "nkana_directions_start";
/** Off the road by more than this: find a new way. */
const LOST_METRES = 70;
/** Browsers only give the position to pages on a secure address. */
const canLocate = window.isSecureContext && "geolocation" in navigator;
const canSpeak = "speechSynthesis" in window;

const readPoint = (text: string | null): Point | null => {
  const [latitude, longitude] = (text ?? "").split(",").map(Number);
  return Number.isFinite(latitude) && Number.isFinite(longitude) && text ? { latitude, longitude } : null;
};
const lastStart = () => {
  try {
    return readPoint(localStorage.getItem(START));
  } catch {
    return null;
  }
};
const dot = (colour: string, size: number) =>
  L.divIcon({ className: "", iconSize: [size, size], html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;border:4px solid #fff;background:${colour};box-shadow:0 2px 8px rgb(0 0 0 / .5)"></span>` });

/** The way to a leak, on our own map: the road, each turn, and a voice while driving. */
export default function Directions() {
  const [query] = useSearchParams();
  const navigate = useNavigate();
  const to = query.get("to");
  const goal = useMemo(() => readPoint(to), [to]);
  const name = query.get("name") || "this place";

  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const { view, chooseView, problem } = useBaseMap(map);
  const [start, setStart] = useState<Point | null>(() => (canLocate ? null : lastStart()));
  const [here, setHere] = useState<Point | null>(null);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const [message, setMessage] = useState("");
  /** Why the position is not known. */
  const [lost, setLost] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [driving, setDriving] = useState(false);
  const [voice, setVoice] = useState(true);
  const said = useRef("");
  const asked = useRef({ run: 0, at: 0 });

  const find = useCallback(async (from: Point) => {
    if (!goal) return;
    const mine = ++asked.current.run;
    asked.current.at = Date.now();
    setMessage("Finding the way…");
    try {
      const found = await apiRequest<RoadRoute>(`/directions?from=${from.longitude.toFixed(6)},${from.latitude.toFixed(6)}&to=${goal.longitude},${goal.latitude}`);
      if (mine !== asked.current.run) return;
      said.current = "";
      setRoute(found);
      setMessage("");
    } catch (error) {
      if (mine === asked.current.run) setMessage(error instanceof TypeError ? "Could not reach the server. Try again." : error instanceof Error ? error.message : "Try again.");
    }
  }, [goal]);

  useEffect(() => {
    if (!box.current) return;
    const created = L.map(box.current, { zoomControl: false }).setView(goal ? [goal.latitude, goal.longitude] : [-12.8167, 28.2], 15);
    L.control.zoom({ position: "bottomright" }).addTo(created);
    setMap(created);
    return () => {
      setMap(null);
      created.stop();
      created.remove();
    };
  }, [goal]);

  // Follow this phone, where the browser allows it
  useEffect(() => {
    if (!canLocate) return;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setHere({ latitude: coords.latitude, longitude: coords.longitude });
        setLost("");
      },
      (error) => setLost(error.code === error.PERMISSION_DENIED ? "Your position is switched off for this site. Allow it, or choose where you start." : "Your position could not be found. Choose where you start."),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, []);

  // The first route: from the chosen place, otherwise from where this phone is
  const from = start ?? here;
  const wanted = useRef("");
  useEffect(() => {
    if (!from || !goal) return;
    const key = start ? `${start.latitude},${start.longitude}` : "here";
    if (wanted.current === key) return;
    wanted.current = key;
    void find(from);
  }, [from, start, goal, find]);

  const chooseStart = useCallback((point: Point) => {
    setChoosing(false);
    setDriving(false);
    setStart(point);
    try {
      localStorage.setItem(START, `${point.latitude},${point.longitude}`);
    } catch {
      // Only a convenience
    }
  }, []);
  useEffect(() => {
    if (!map || !choosing) return;
    const onClick = (event: L.LeafletMouseEvent) => chooseStart({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    map.on("click", onClick);
    map.getContainer().style.cursor = "crosshair";
    return () => {
      map.off("click", onClick);
      map.getContainer().style.cursor = "";
    };
  }, [map, choosing, chooseStart]);

  const position = driving ? here : null;
  const progress = useMemo(() => (route && position ? progressOn(route, position) : null), [route, position]);

  // Drawing
  useEffect(() => {
    if (!map || !goal) return;
    const marker = L.marker([goal.latitude, goal.longitude], { icon: dot("#C0392B", 26), interactive: false, keyboard: false }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, goal]);
  const mark = driving ? here : from;
  useEffect(() => {
    if (!map || !mark) return;
    const marker = L.marker([mark.latitude, mark.longitude], { icon: dot("#1268C4", 24), interactive: false, keyboard: false }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, mark]);
  useEffect(() => {
    if (!map || !route) return;
    const line = route.line.map(([longitude, latitude]) => [latitude, longitude] as L.LatLngTuple);
    const edge = L.polyline(line, { color: "#fff", weight: 11, interactive: false }).addTo(map);
    const road = L.polyline(line, { color: "#0B3B9C", weight: 6, interactive: false }).addTo(map);
    return () => {
      edge.remove();
      road.remove();
    };
  }, [map, route]);
  useEffect(() => {
    if (map && route && !driving) map.fitBounds(L.latLngBounds(route.line.map(([longitude, latitude]) => [latitude, longitude])), { padding: [50, 50], maxZoom: 17, animate: false });
  }, [map, route, driving]);
  useEffect(() => {
    if (!map || !position) return;
    // Only slides, because a zoom that is still moving breaks when the page is left
    if (map.getZoom() < 17) map.setView([position.latitude, position.longitude], 17, { animate: false });
    else map.panTo([position.latitude, position.longitude]);
  }, [map, position]);

  // Speaking, and finding a new way after a missed turn
  useEffect(() => {
    if (!route || !position || !progress) return;
    if (progress.away > LOST_METRES) {
      if (Date.now() - asked.current.at > 15_000) void find(position);
      return;
    }
    const line = voiceFor(route, progress.next, progress.toNext);
    if (!line || line.key === said.current) return;
    said.current = line.key;
    if (voice && canSpeak) {
      window.speechSynthesis.cancel();
      const words = new SpeechSynthesisUtterance(line.text);
      words.lang = "en-GB";
      window.speechSynthesis.speak(words);
    }
  }, [route, position, progress, voice, find]);

  // The screen stays on while driving, where the phone can do that
  useEffect(() => {
    if (!driving) return;
    let lock: { release: () => Promise<void> } | undefined;
    let ended = false;
    void navigator.wakeLock?.request("screen").then((given) => {
      if (ended) void given.release();
      else lock = given;
    }, () => undefined);
    return () => {
      ended = true;
      void lock?.release();
      if (canSpeak) window.speechSynthesis.cancel();
    };
  }, [driving]);

  const begin = () => {
    said.current = "";
    // Some phones only speak after a tap, so the first words come from this one
    if (voice && canSpeak) window.speechSynthesis.speak(new SpeechSynthesisUtterance("Starting"));
    // The route on screen may begin somewhere else, or be old
    if (here && (start || Date.now() - asked.current.at > 60_000)) {
      setRoute(null);
      void find(here);
    }
    setStart(null);
    wanted.current = "here";
    setDriving(true);
  };

  if (!goal) return <p className="p-8 text-[#4F6270]">This place has no exact location.</p>;
  const next = progress && route ? route.steps[progress.next] : null;

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col gap-4 p-4 sm:p-6 lg:h-[calc(100dvh-5rem)] lg:flex-row">
      <section className="order-2 flex min-h-0 flex-col rounded-2xl border border-[#E4EBF0] bg-white lg:order-1 lg:w-[350px] lg:shrink-0" aria-label="Directions">
        <div className="border-b border-[#E4EBF0] p-5">
          <button type="button" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/leak-map"))} className={`flex items-center gap-1.5 text-sm ${textLink}`}>
            <IoArrowBackOutline aria-hidden="true" /> Back
          </button>
          <h1 className="mt-3 text-xl font-bold text-[#102F46]">To {name}</h1>
          {route && (
            <p className="mt-1 text-[#4F6270]">
              <strong className="font-display text-2xl text-[#0B3B9C]">{timeText(progress?.time ?? route.duration)}</strong>, {distanceText(progress?.left ?? route.distance)}
            </p>
          )}
          {(message || (!start && lost)) && <p role="status" className="mt-2 text-sm font-medium text-[#8A5A00]">{message || lost}</p>}
          {!from && !message && !lost && !choosing && <p className="mt-2 text-sm text-[#4F6270]">{canLocate ? "Finding your position…" : "Choose where you start."}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {driving ? (
              <button type="button" className={secondaryButton} onClick={() => setDriving(false)}>Stop</button>
            ) : (
              <>
                {here && route && <button type="button" className={primaryButton} onClick={begin}>Start driving</button>}
                <button type="button" aria-pressed={choosing} className={secondaryButton} onClick={() => setChoosing((now) => !now)}>{choosing ? "Cancel" : from ? "Change the start" : "Choose the start"}</button>
              </>
            )}
            {canLocate && canSpeak && (
              <button type="button" aria-pressed={voice} aria-label={voice ? "Turn the voice off" : "Turn the voice on"} onClick={() => setVoice(!voice)} className="grid h-11 w-11 place-items-center rounded-lg border border-[#C9D6DE] text-[#263F51] hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25">
                {voice ? <IoVolumeHighOutline size={20} /> : <IoVolumeMuteOutline size={20} />}
              </button>
            )}
          </div>
          {!canLocate && <p className="mt-3 text-xs leading-5 text-[#5F6F7B]">Following your position and speaking each turn work once the portal has a secure address (https). Until then, choose the start on the map.</p>}
        </div>
        {route && (
          <ol className="min-h-0 flex-1 divide-y divide-[#EEF2F5] overflow-y-auto px-5 text-sm">
            {route.steps.map((step, index) => (
              <li key={index} aria-current={progress?.next === index ? "step" : undefined} className={`flex justify-between gap-4 py-3 ${progress && index < progress.next ? "text-[#8A98A3]" : progress?.next === index ? "font-bold text-[#0B3B9C]" : "text-[#263F51]"}`}>
                <span>{instruction(step)}</span>
                {step.distance > 0 && <span className="shrink-0 text-[#5F6F7B]">{distanceText(step.distance)}</span>}
              </li>
            ))}
          </ol>
        )}
        {route && (
          <p className="border-t border-[#E4EBF0] px-5 py-3 text-xs text-[#5F6F7B]">
            Route by OSRM and FOSSGIS, roads from OpenStreetMap. <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer" className={textLink}>Report a wrong road</a>. Always follow the road signs.
          </p>
        )}
      </section>

      <div className="relative order-1 h-[55dvh] min-h-[320px] overflow-hidden rounded-2xl border border-[#E4EBF0] lg:order-2 lg:h-auto lg:flex-1">
        <div ref={box} className="z-0 h-full w-full bg-[#E6EEF4]" aria-label={`Map with the way to ${name}`} />
        {next && progress && (
          <p className="absolute inset-x-3 top-3 z-10 rounded-xl bg-[#0B3B9C] px-5 py-4 text-white shadow-lg" aria-live="polite">
            <span className="font-display block text-2xl font-extrabold">{progress.away > LOST_METRES ? "Finding a new way…" : distanceText(progress.toNext)}</span>
            <span className="text-lg">{instruction(next)}</span>
          </p>
        )}
        {choosing && <p className="absolute inset-x-3 top-3 z-10 rounded-xl bg-white px-5 py-3 font-semibold text-[#102F46] shadow-lg">Tap the map where you start</p>}
        {hasSatellite && <div className="absolute bottom-3 left-3 z-10 flex gap-1 rounded-full bg-white p-1 shadow-lg" role="group" aria-label="Map view">
          {mapViews.filter(({ id }) => id === "street" || id === "satelliteRoads").map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => chooseView(id)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${view === id ? "bg-[#0B3B9C] text-white" : "text-[#4F6270]"}`}>
              {id === "street" ? label : "Satellite"}
            </button>
          ))}
        </div>}
        {problem && <p role="status" className="absolute right-3 top-3 z-10 rounded-lg bg-white px-3 py-2 text-xs text-[#8A5A00] shadow">{problem}</p>}
      </div>
    </div>
  );
}
