/**
 * Satellite pictures from Esri (ArcGIS Location Platform), used when there is no Google key.
 *   VITE_ARCGIS_KEY=...   in complaint-portal/.env, then start the portal again.
 * Its free plan stops at the monthly limit instead of sending a bill. Anyone using the portal can
 * see this key, so limit it to basemaps and to the portal's address.
 */
const KEY: string = (import.meta.env.VITE_ARCGIS_KEY ?? "").trim();
export const hasEsriKey = KEY !== "";

const token = encodeURIComponent(KEY);
export const esriPictures = `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${token}`;
/** Roads and names to put over the pictures. These squares are twice as large. */
export const esriRoads = `https://static-map-tiles-api.arcgis.com/arcgis/rest/services/static-basemap-tiles-service/v1/arcgis/imagery/labels/static/tile/{z}/{y}/{x}?token=${token}`;
/** Closer than this there are no sharper pictures, so the last ones are made larger. */
export const ESRI_MAX_ZOOM = 19;
export const esriCredit = "Powered by Esri. Sources: Esri, Vantor, Earthstar Geographics, and the GIS User Community";
