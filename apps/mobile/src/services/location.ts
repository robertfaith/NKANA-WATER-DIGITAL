import * as Location from "expo-location";
import { Platform } from "react-native";
import { GPS_TIMEOUT_MS, MAX_ACCURACY_METRES, TARGET_ACCURACY_METRES } from "../constants/reporting";
import { GpsFix } from "../types/services.types";

const DENIED = "Location is turned off for this app. Allow it in your phone settings, then try again.";
const UNAVAILABLE = "Turn on location (GPS) on your phone, then try again.";
const TOO_WEAK = "The GPS signal is too weak here. Move into the open, away from buildings, then try again.";

type OnFix = (fix: GpsFix) => void;
type OnFail = (message: string) => void;

/** Browser and packaged web build. */
function watchWeb(onFix: OnFix, onFail: OnFail): () => void {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    onFail(UNAVAILABLE);
    return () => undefined;
  }
  const id = navigator.geolocation.watchPosition(
    ({ coords }) =>
      onFix({ latitude: coords.latitude, longitude: coords.longitude, accuracyMetres: coords.accuracy }),
    (e) => {
      if (e.code === e.PERMISSION_DENIED) onFail(DENIED);
      // Anything else can recover, so keep waiting until the timeout
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: GPS_TIMEOUT_MS },
  );
  return () => navigator.geolocation.clearWatch(id);
}

async function watchNative(onFix: OnFix, onFail: OnFail): Promise<() => void> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    onFail(DENIED);
    return () => undefined;
  }
  const watch = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    ({ coords, timestamp }) => {
      // Skip an old reading the phone remembered from somewhere else
      if (coords.accuracy === null || Date.now() - timestamp > 15_000) return;
      onFix({ latitude: coords.latitude, longitude: coords.longitude, accuracyMetres: coords.accuracy });
    },
  );
  return () => watch.remove();
}

/**
 * Finds where the phone is. Resolves as soon as a reading is within TARGET_ACCURACY_METRES,
 * or with the best reading once GPS_TIMEOUT_MS has passed. Rejects with a message to show.
 */
export function findLocation(signal: AbortSignal, onProgress: OnFix): Promise<GpsFix> {
  return new Promise((resolve, reject) => {
    let best: GpsFix | null = null;
    let stop: () => void = () => undefined;
    let done = false;

    const finish = (action: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      stop();
      action();
    };
    const fail = (message: string) => finish(() => reject(new Error(message)));

    const timer = setTimeout(() => {
      const fix = best;
      if (!fix) fail(UNAVAILABLE);
      else if (fix.accuracyMetres > MAX_ACCURACY_METRES) fail(TOO_WEAK);
      else finish(() => resolve(fix));
    }, GPS_TIMEOUT_MS);
    signal.addEventListener("abort", () => fail("Cancelled."));

    const onFix = (fix: GpsFix) => {
      if (done || (best && fix.accuracyMetres >= best.accuracyMetres)) return;
      best = fix;
      onProgress(fix);
      if (fix.accuracyMetres <= TARGET_ACCURACY_METRES) finish(() => resolve(fix));
    };

    const keepStop = (next: () => void) => {
      stop = next;
      if (done) next(); // finished while the watch was still starting
    };
    if (Platform.OS === "web") keepStop(watchWeb(onFix, fail));
    else watchNative(onFix, fail).then(keepStop, () => fail(UNAVAILABLE));
  });
}
