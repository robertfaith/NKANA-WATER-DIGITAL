import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";

import { API_URL, apiRequest } from "../services/api";

export type CompanyLayer = "properties" | "branches";
export const companyLayers: { id: CompanyLayer; label: string }[] = [
  { id: "branches", label: "Branches" },
  { id: "properties", label: "Properties" },
];
/** Properties are too small to see, and heavy to draw, from further away. */
export const PROPERTY_ZOOM = 15;

export interface Property {
  outline: GeoJSON.Geometry | null;
  accountNumber: string;
  name: string;
  address: string;
  branch: string | null;
  meterNumber: string | null;
  category: string;
  /** Not sent to technicians. */
  phone?: string;
  email?: string;
}

/** The company's own maps, over whichever background is chosen. They come through our server, which checks who is asking. */
export function useCompanyMap(map: L.Map | null) {
  const [shown, setShown] = useState<CompanyLayer[]>(["branches", "properties"]);
  const [property, setProperty] = useState<Property | null>(null);
  const [message, setMessage] = useState("");
  const [mapProblem, setMapProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const outline = useRef<L.GeoJSON | null>(null);
  const run = useRef(0);

  const toggle = (id: CompanyLayer) => setShown((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));
  const close = useCallback(() => {
    run.current++;
    setProperty(null);
    setMessage("");
    setBusy(false);
  }, []);

  const find = useCallback(async (query: Record<string, string>) => {
    const mine = ++run.current;
    setBusy(true);
    setMessage("");
    try {
      const found = await apiRequest<Property>(`/gis/property?${new URLSearchParams(query)}`);
      if (mine !== run.current) return;
      setProperty(found);
    } catch (error) {
      if (mine !== run.current) return;
      setProperty(null);
      setMessage(error instanceof TypeError ? "Could not reach the server. Try again." : error instanceof Error ? error.message : "Try again.");
    }
    setBusy(false);
  }, []);
  const findAccount = async (account: string) => find({ account: account.trim() });

  const findAt = (longitude: number, latitude: number) => find({ longitude: longitude.toFixed(6), latitude: latitude.toFixed(6) });

  const key = shown.join();
  useEffect(() => {
    if (!map) return;
    // One late picture is not a problem. Only say so when nothing of a layer arrives.
    const arrived = new Set<string>();
    const layers = key.split(",").filter(Boolean).map((id) =>
      L.tileLayer
        .wms(`${API_URL}/gis/map`, { layers: id, format: "image/png", transparent: true, maxZoom: 21, minZoom: id === "properties" ? PROPERTY_ZOOM : 0, zIndex: id === "branches" ? 10 : 11 })
        .on("tileload", () => {
          arrived.add(id);
          setMapProblem("");
        })
        .on("tileerror", () => arrived.size === 0 && setMapProblem("The company's map could not be loaded. It only works inside the office network."))
        .addTo(map)
    );
    return () => layers.forEach((layer) => layer.remove());
  }, [map, key]);

  const clickable = shown.includes("properties");
  useEffect(() => {
    if (!map || !clickable) return;
    const onClick = (event: L.LeafletMouseEvent) => {
      if (map.getZoom() < PROPERTY_ZOOM) return;
      void find({ longitude: event.latlng.lng.toFixed(6), latitude: event.latlng.lat.toFixed(6) });
    };
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [map, clickable, find]);

  // Draw the chosen property, and bring it into view when it came from a search
  useEffect(() => {
    outline.current?.remove();
    outline.current = null;
    if (!map || !property?.outline) return;
    const shape = L.geoJSON(property.outline, { interactive: false, style: { color: "#C0392B", weight: 4, fillOpacity: 0.05 } }).addTo(map);
    outline.current = shape;
    const bounds = shape.getBounds();
    if (bounds.isValid() && (map.getZoom() < PROPERTY_ZOOM || !map.getBounds().contains(bounds))) map.fitBounds(bounds, { maxZoom: 18 });
    return () => {
      shape.remove();
    };
  }, [map, property]);

  return { shown, toggle, property, message: message || mapProblem, busy, findAccount, findAt, close };
}
