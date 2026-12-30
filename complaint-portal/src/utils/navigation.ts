import { metresBetween, type Point } from "./geo";

type Pair = [longitude: number, latitude: number];
export interface RouteStep {
  type: string;
  modifier?: string;
  exit?: number;
  name: string;
  /** Metres from this turn to the next one. */
  distance: number;
  at: Pair;
}
export interface RoadRoute {
  distance: number;
  /** Seconds. */
  duration: number;
  line: Pair[];
  steps: RouteStep[];
}

export const distanceText = (metres: number) =>
  metres >= 10_000 ? `${Math.round(metres / 1000)} km` : metres >= 950 ? `${(metres / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(metres / 10) * 10)} m`;
/** The same, for the voice. */
const spokenDistance = (metres: number) => distanceText(metres).replace(" km", " kilometres").replace(" m", " metres").replace(/\.0 /, " ");
export const timeText = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

/** What to do at a turn, in plain words. */
export function instruction({ type, modifier, exit, name }: RouteStep): string {
  const onto = name ? ` onto ${name}` : "";
  const on = name ? ` on ${name}` : "";
  if (type === "arrive") return modifier === "left" || modifier === "right" ? `You have arrived. It is on your ${modifier}` : "You have arrived";
  if (type === "depart") return `Start driving${on}`;
  if (type === "roundabout" || type === "rotary") return `At the roundabout, take exit ${exit ?? 1}${onto}`;
  if (modifier === "uturn") return `Turn around${on}`;
  if (type === "new name" || (type === "continue" && modifier === "straight") || modifier === "straight" || !modifier) return `Go straight${on}`;
  if (type === "fork") return `Keep ${modifier.replace("slight ", "")}${onto}`;
  if (type === "merge") return `Join${name ? ` ${name}` : " the road"}`;
  if (modifier.startsWith("slight ")) return `Turn slightly ${modifier.slice(7)}${onto}`;
  if (modifier.startsWith("sharp ")) return `Turn sharply ${modifier.slice(6)}${onto}`;
  return `Turn ${modifier}${onto}`;
}

const toPoint = ([longitude, latitude]: Pair): Point => ({ longitude, latitude });

/** Where someone is along the route, how far from it, and which turn comes next. */
export function progressOn(route: RoadRoute, here: Point) {
  let away = Infinity;
  let done = 0;
  let before = 0;
  for (let i = 1; i < route.line.length; i++) {
    const a = toPoint(route.line[i - 1]);
    const b = toPoint(route.line[i]);
    const length = metresBetween(a, b);
    // The nearest place on this piece of road, on a flat piece of earth around it
    const scale = Math.cos((a.latitude * Math.PI) / 180);
    const [x, y] = [(b.longitude - a.longitude) * scale, b.latitude - a.latitude];
    const [px, py] = [(here.longitude - a.longitude) * scale, here.latitude - a.latitude];
    const part = length === 0 ? 0 : Math.min(1, Math.max(0, (px * x + py * y) / (x * x + y * y)));
    const gap = metresBetween(here, { longitude: a.longitude + (b.longitude - a.longitude) * part, latitude: a.latitude + (b.latitude - a.latitude) * part });
    if (gap < away) {
      away = gap;
      done = before + length * part;
    }
    before += length;
  }
  // The first step starts at zero. The next turn is the first one still in front of us.
  // Scaled, in case the service measures the road a little differently.
  const scale = before / (route.steps.reduce((sum, step) => sum + step.distance, 0) || before || 1);
  let start = 0;
  let next = route.steps.length - 1;
  let toNext = Math.max(0, before - done);
  for (let i = 0; i < route.steps.length; i++) {
    if (i > 0 && start > done + 5) {
      next = i;
      toNext = start - done;
      break;
    }
    start += route.steps[i].distance * scale;
  }
  const left = Math.max(0, before - done);
  return { away, next, toNext, left, time: before === 0 ? 0 : (route.duration * left) / before };
}

/** Says it once when a turn becomes the next one, and again just before it. */
export function voiceFor(route: RoadRoute, next: number, toNext: number): { key: string; text: string } | null {
  const step = route.steps[next];
  if (!step) return null;
  const words = instruction(step);
  if (step.type === "arrive") return toNext <= 40 ? { key: `${next}-now`, text: words } : { key: `${next}-soon`, text: `In ${spokenDistance(toNext)}, you will arrive` };
  if (toNext <= 60) return { key: `${next}-now`, text: words };
  return { key: `${next}-soon`, text: `In ${spokenDistance(toNext)}, ${words[0].toLowerCase()}${words.slice(1)}` };
}
