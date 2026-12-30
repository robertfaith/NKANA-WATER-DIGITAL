/**
 * Makes src/dark.css: the dark colours, worked out from the light ones that the screens really use.
 * Run "npm run colours" after using a new colour in a screen. Nothing in the light look changes.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import postcss from "postcss";
import { build } from "vite";

const SURFACE = [18, 34, 56]; // cards, the same as #ffffff below
/** Greys and blues have fixed partners. Everything else is worked out below. */
const backgrounds = {
  "#ffffff": "#122238", "#f7f9fb": "#182b45", "#f9fbfc": "#152740", "#fafbfc": "#152740", "#f4f7fa": "#182b45", "#f3f6f9": "#182b45", "#f3f8fc": "#182b45",
  "#f1f5f8": "#1d3350", "#eef2f5": "#20374f", "#edf4fa": "#0b1729", "#e6eef4": "#20374f", "#e6edf2": "#223a54", "#e4ebf0": "#26405c", "#e9eff3": "#223a54", "#dce5eb": "#2b4663", "#dce7ee": "#20374f",
  "#c5d3dc": "#4a647f", "#082b46": "#2a5f8f", "#18384d": "#2a5f8f",
};
const borders = { "#e4ebf0": "#25405d", "#eef2f5": "#1f3650", "#c9d6de": "#38556f", "#dce5eb": "#2b4663", "#e6edf2": "#25405d", "#c5d3dc": "#3b5873", "#d7e1e7": "#2b4663", "#e1ebf2": "#25405d", "#ffffff": "#122238" };

const toHsl = ([r, g, b]) => {
  [r, g, b] = [r / 255, g / 255, b / 255];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d === 0) return [0, 0, l];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
};
const toRgb = ([h, s, l]) => {
  const part = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [part(0), part(8), part(4)];
};
const hex = (rgb) => `#${rgb.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
const read = (text) => [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16));

function darkText(light) {
  const [h, s, l] = toHsl(read(light));
  if (l > 0.7) return null; // already light, made for a blue background
  // Ink and greys keep their order, from strongest to faintest
  const grey = h > 190 && h < 220 && (s < 0.35 || l < 0.2);
  if (grey) return l < 0.22 ? "#e8f0f7" : l < 0.3 ? "#d3dfe9" : l < 0.42 ? "#b7c8d6" : l < 0.52 ? "#a3b6c6" : "#93a8ba";
  return hex(toRgb([h, Math.min(s, 0.8), h > 200 && h < 280 ? 0.78 : 0.7]));
}
function darkBackground(light) {
  if (backgrounds[light]) return backgrounds[light];
  const [h, s, l] = toHsl(read(light));
  if (l < 0.8) return null; // buttons and markers keep their colour
  const tint = toRgb([h, Math.min(Math.max(s, 0.45), 0.7), 0.42]);
  const strength = l > 0.95 ? 0.18 : 0.32; // a pale tint stays a pale one
  return hex(SURFACE.map((n, i) => Math.round(n * (1 - strength) + tint[i] * strength)));
}
function darkBorder(light) {
  if (borders[light]) return borders[light];
  const [h, s, l] = toHsl(read(light));
  return l < 0.75 ? null : hex(toRgb([h, Math.min(s, 0.45), 0.34]));
}

const white = (value) => value.replace(/^var\(--color-white\)$|^#fff$/i, "#ffffff");
function convert(prop, raw) {
  const value = white(raw.trim());
  if (!/^#[0-9a-f]{6}$/i.test(value)) return null;
  const light = value.toLowerCase();
  if (prop === "color") return light === "#ffffff" ? null : darkText(light);
  if (prop === "background-color") return darkBackground(light);
  if (/^border(-(top|right|bottom|left|inline|block)(-(start|end))?)?-color$/.test(prop)) return darkBorder(light);
  return null;
}

// Tailwind writes the styles for every class in use. Read them from a real build.
const out = mkdtempSync(join(tmpdir(), "colours-"));
await build({ logLevel: "error", build: { outDir: out, emptyOutDir: true, cssMinify: false } });
const css = readdirSync(join(out, "assets")).filter((f) => f.endsWith(".css") && !/three|maplibre/i.test(f)).map((f) => readFileSync(join(out, "assets", f), "utf8")).join("\n");
rmSync(out, { recursive: true, force: true });

const rules = new Map();
postcss.parse(css).walkDecls((decl) => {
  const rule = decl.parent;
  if (rule.type !== "rule" && rule.type !== "atrule") return;
  // Build the whole selector, also when Tailwind nests ":hover" inside a class
  let selector = "";
  const around = [];
  for (let node = rule; node && node.type !== "root"; node = node.parent) {
    if (node.type === "rule") selector = selector.includes("&") ? selector.replaceAll("&", node.selector) : selector ? `${node.selector} ${selector}` : node.selector;
    else if (node.type === "atrule" && node.name !== "layer") around.unshift(`@${node.name} ${node.params}`);
  }
  if (!/^(:where\()?\./.test(selector) || /html\.dark|\.leaflet|print/.test(selector + around)) return;
  const next = convert(decl.prop, decl.value);
  if (next) rules.set(`${around.join("|")}§${selector}§${decl.prop}`, next);
});

const lines = [...rules].map(([key, value]) => {
  const [around, selector, prop] = key.split("§");
  const body = `html.dark :is(${selector}) { ${prop}: ${value}; }`.replace(/:is\((\.[^\s,>()]+(?:::?[\w-]+)?)\)/, "$1");
  return around ? `${around.split("|").reduceRight((inside, at) => `${at} { ${inside} }`, body)}` : body;
});
// Plain ones first, so ":hover" and "active" ones still win
lines.sort((a, b) => Number(/:(hover|focus|active|disabled)/.test(a)) - Number(/:(hover|focus|active|disabled)/.test(b)));
writeFileSync("src/dark.css", `/* Made by scripts/dark-colours.mjs. Do not edit by hand. Paper always stays white. */\n@media screen {\n${lines.map((l) => `  ${l}`).join("\n")}\n}\n`);
console.log(`${lines.length} dark colours written to src/dark.css`);
