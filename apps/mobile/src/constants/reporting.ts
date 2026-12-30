/** GPS keeps improving until it is at least this accurate. */
export const TARGET_ACCURACY_METRES = 5;
/** After this long, the best reading so far is used. */
export const GPS_TIMEOUT_MS = 30_000;
/** Readings worse than this are refused, because a crew could not find the place. */
export const MAX_ACCURACY_METRES = 50;
