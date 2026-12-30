import { useEffect, useState } from "react";
import L from "leaflet";

import { ESRI_MAX_ZOOM, esriCredit, esriPictures, esriRoads, hasEsriKey } from "../utils/esriTiles";
import { getCopyright, GoogleRefusal, hasGoogleKey, openGoogleView, tileUrl, type GoogleView } from "../utils/googleTiles";

export type MapView = "street" | GoogleView;

/** Satellite pictures always need a key: the company's own from Google or from Esri. */
export const hasSatellite = hasGoogleKey || hasEsriKey;
export const mapViews: { id: MapView; label: string }[] = [
  { id: "street", label: "Street map" },
  ...(hasGoogleKey ? [{ id: "roads" as const, label: "Google roads" }] : []),
  { id: "satellite", label: "Satellite" },
  { id: "satelliteRoads", label: "Satellite with roads" },
];

const SAVED = "nkana_map_view";

function firstView(): MapView {
  try {
    const saved = localStorage.getItem(SAVED);
    if (hasSatellite && mapViews.some((view) => view.id === saved)) return saved as MapView;
  } catch {
    // The browser does not allow saving. The street map is fine.
  }
  return "street";
}

/** Draws the chosen background under the points, and remembers the choice on this computer. */
export function useBaseMap(map: L.Map | null) {
  const [view, setView] = useState<MapView>(firstView);
  const [problem, setProblem] = useState("");
  /** Kept apart, so the street map loading does not hide it. */
  const [refused, setRefused] = useState("");

  const chooseView = (next: MapView) => {
    setProblem("");
    setRefused("");
    setView(next);
    try {
      localStorage.setItem(SAVED, next);
    } catch {
      // Only a convenience
    }
  };

  useEffect(() => {
    if (!map) return;
    let active = true;
    const layers: L.TileLayer[] = [];
    let credit = "";
    let updateCredit: (() => void) | null = null;

    const add = (url: string, options: L.TileLayerOptions, offline: string) => {
      layers.push(
        L.tileLayer(url, options)
          .on("tileerror", () => active && setProblem(offline))
          .on("tileload", () => active && setProblem(""))
          .addTo(map)
      );
    };

    if (view === "street") {
      add(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' },
        "The street map needs internet. The points are still correct."
      );
    } else if (!hasGoogleKey) {
      const offline = "Some satellite pictures could not be loaded. Check the internet and the ArcGIS key. The points are still correct.";
      add(esriPictures, { maxZoom: 21, maxNativeZoom: ESRI_MAX_ZOOM, attribution: esriCredit }, offline);
      if (view === "satelliteRoads") layers.push(L.tileLayer(esriRoads, { maxZoom: 21, tileSize: 512, zoomOffset: -1, zIndex: 2 }).addTo(map));
    } else {
      openGoogleView(view)
        .then((session) => {
          if (!active) return;
          add(tileUrl(session), { maxZoom: 21, maxNativeZoom: 20, attribution: "Google Maps" }, "Some Google pictures could not be loaded. The points are still correct.");
          updateCredit = () => {
            getCopyright(session, map.getBounds(), map.getZoom())
              .then((next) => {
                if (!active || next === credit) return;
                if (credit) map.attributionControl.removeAttribution(credit);
                // Shown as text, never as HTML
                credit = next.replace(/[<>&]/g, "");
                if (credit) map.attributionControl.addAttribution(credit);
              })
              .catch(() => undefined);
          };
          map.on("moveend", updateCredit);
          updateCredit();
        })
        .catch((error: unknown) => {
          if (!active) return;
          setView("street");
          setRefused(
            `${error instanceof GoogleRefusal ? `Google did not allow this map. ${error.message}` : "Google could not be reached. Check the internet."} Showing the street map.`
          );
        });
    }

    return () => {
      active = false;
      layers.forEach((layer) => layer.remove());
      if (updateCredit) map.off("moveend", updateCredit);
      if (credit) map.attributionControl.removeAttribution(credit);
    };
  }, [map, view]);

  return { view, chooseView, problem: refused || problem };
}
