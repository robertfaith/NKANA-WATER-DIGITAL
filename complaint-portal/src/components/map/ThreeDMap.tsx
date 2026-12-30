import { useEffect, useRef, useState } from "react";
import maplibregl, { type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { Property } from "../../hooks/useCompanyMap";
import { API_URL } from "../../services/api";
import type { Complaint } from "../../types/complaints";
import { ESRI_MAX_ZOOM, esriCredit, esriPictures, hasEsriKey } from "../../utils/esriTiles";
import { getCopyright, hasGoogleKey, openGoogleView, tileUrl } from "../../utils/googleTiles";
import { colourOf, leakPopup } from "../../utils/leakPopup";

export interface Place {
  longitude: number;
  latitude: number;
  /** As the flat map counts it. This one counts one less for the same size. */
  zoom: number;
}

interface ThreeDMapProps {
  start: Place;
  complaints: Complaint[];
  showProperties: boolean;
  property: Property | null;
  onMove: (place: Place) => void;
  onProperty: (longitude: number, latitude: number) => void;
  onOpen: (complaint: Complaint) => void;
}

const server = new URL(API_URL, window.location.origin).href;
const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

/** Pictures on the ground, buildings raised from OpenStreetMap, and the company's plots on top. */
async function makeStyle(): Promise<{ style: StyleSpecification; session: string | null; note: string }> {
  let session: string | null = null;
  let note = "";
  if (hasGoogleKey)
    session = await openGoogleView("satellite").catch(() => {
      note = "Google did not allow the satellite pictures, so another map is shown. Choose Satellite on the flat map to see why.";
      return null;
    });
  return {
    session,
    note,
    style: {
      version: 8,
      sources: {
        ground: session
          ? { type: "raster", tiles: [tileUrl(session)], tileSize: 256, maxzoom: 20, attribution: "Google Maps" }
          : hasEsriKey
          ? { type: "raster", tiles: [esriPictures], tileSize: 256, maxzoom: ESRI_MAX_ZOOM, attribution: esriCredit }
          : { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19, attribution: "© OpenStreetMap contributors" },
        plots: { type: "raster", tiles: [`${server}/gis/map?layers=properties&width=256&bbox={bbox-epsg-3857}`], tileSize: 256, minzoom: 15, maxzoom: 21 },
        buildings: { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: "Buildings: OpenFreeMap © OpenMapTiles, data from OpenStreetMap" },
        chosen: { type: "geojson", data: empty },
      },
      layers: [
        { id: "ground", type: "raster", source: "ground" },
        { id: "plots", type: "raster", source: "plots" },
        { id: "chosen", type: "line", source: "chosen", paint: { "line-color": "#C0392B", "line-width": 5 } },
        {
          id: "buildings", type: "fill-extrusion", source: "buildings", "source-layer": "building", minzoom: 14,
          paint: {
            "fill-extrusion-color": "#E9E2D8",
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], 4],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            // Light enough to see the real roof through it
            "fill-extrusion-opacity": session || hasEsriKey ? 0.55 : 0.85,
          },
        },
      ],
    },
  };
}

export default function ThreeDMap({ start, complaints, showProperties, property, onMove, onProperty, onOpen }: ThreeDMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const [problem, setProblem] = useState("");
  // The map is made once. These always point at the newest functions.
  const latest = useRef({ onMove, onProperty, onOpen, start });
  useEffect(() => {
    latest.current = { ...latest.current, onMove, onProperty, onOpen };
  });

  useEffect(() => {
    let active = true;
    let created: maplibregl.Map | null = null;
    void makeStyle().then(({ style, session, note }) => {
      if (!active || !box.current) return;
      setProblem(note);
      const { longitude, latitude, zoom } = latest.current.start;
      try {
        created = new maplibregl.Map({
          container: box.current,
          style,
          center: [longitude, latitude],
          zoom: Math.max(zoom - 1, 15.5),
          pitch: 60,
          bearing: -20,
          maxPitch: 75,
          maxZoom: 20,
          attributionControl: false,
          // The company's plots are only given to people who are signed in
          transformRequest: (url) => (url.startsWith(server) ? { url, credentials: "include" } : { url }),
        });
      } catch {
        setProblem("This computer or browser cannot show 3D. Please use the flat map.");
        return;
      }
      const m = created;
      const attribution = new maplibregl.AttributionControl({ compact: false });
      m.addControl(attribution);
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-left");
      m.on("load", () => active && setMap(m));
      m.on("moveend", () => {
        const { lng, lat } = m.getCenter();
        latest.current.onMove({ longitude: lng, latitude: lat, zoom: m.getZoom() + 1 });
      });
      m.on("click", (event) => latest.current.onProperty(event.lngLat.lng, event.lngLat.lat));

      if (session) {
        // Google asks for the owners of the pictures on screen to be named
        const credit = document.createElement("div");
        credit.className = "maplibregl-ctrl rounded bg-white/85 px-2 py-0.5 text-xs text-[#263F51]";
        m.addControl({ onAdd: () => credit, onRemove: () => credit.remove() }, "bottom-left");
        const update = () => {
          const b = m.getBounds();
          void getCopyright(session, b, m.getZoom() + 1).then((text) => active && (credit.textContent = `Google Maps ${text}`), () => undefined);
        };
        m.on("moveend", update);
        update();
      }
    });
    return () => {
      active = false;
      setMap(null);
      created?.remove();
    };
  }, []);

  useEffect(() => {
    map?.setLayoutProperty("plots", "visibility", showProperties ? "visible" : "none");
  }, [map, showProperties]);

  const outline = property?.outline ?? null;
  useEffect(() => {
    if (!map) return;
    map.getSource<maplibregl.GeoJSONSource>("chosen")?.setData(outline ? { type: "Feature", properties: {}, geometry: outline } : empty);
    if (!outline || outline.type === "GeometryCollection") return;
    const bounds = new maplibregl.LngLatBounds();
    (outline.coordinates.flat(Infinity) as number[]).forEach((_, i, all) => {
      const size = depthOf(outline.coordinates);
      if (i % size === 0) bounds.extend([all[i], all[i + 1]]);
    });
    if (!bounds.isEmpty() && !map.getBounds().contains(bounds.getCenter())) map.easeTo({ center: bounds.getCenter(), zoom: Math.max(map.getZoom(), 17) });
  }, [map, outline]);

  useEffect(() => {
    if (!map) return;
    const markers = complaints.map((complaint) => {
      const pin = document.createElement("button");
      pin.type = "button";
      pin.setAttribute("aria-label", `${complaint.reference}: ${complaint.subject}`);
      pin.style.cssText = `width:22px;height:22px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgb(0 0 0 / .45);cursor:pointer;background:${colourOf(complaint)}`;
      // So a click on a leak does not also open the property under it
      pin.addEventListener("click", (event) => {
        event.stopPropagation();
        marker.togglePopup();
      });
      const marker = new maplibregl.Marker({ element: pin })
        .setLngLat([complaint.gps!.longitude, complaint.gps!.latitude])
        .setPopup(new maplibregl.Popup({ offset: 16, maxWidth: "240px" }).setDOMContent(leakPopup(complaint, { open: () => latest.current.onOpen(complaint) })));
      marker.addTo(map);
      return marker;
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [map, complaints]);

  return (
    <div className="relative h-full w-full">
      <div ref={box} className="h-full w-full bg-[#DCE7EE]" aria-label="3D map of reported problems" />
      {problem && <p role="status" className="absolute inset-x-3 top-3 z-10 ml-12 rounded-lg bg-white/95 px-4 py-2 text-sm font-medium text-[#8A5A00] shadow">{problem}</p>}
    </div>
  );
}

/** How many numbers each point has: two, or three with a height. */
function depthOf(coordinates: unknown): number {
  let level = coordinates as unknown[];
  while (Array.isArray(level[0])) level = level[0];
  return level.length;
}
