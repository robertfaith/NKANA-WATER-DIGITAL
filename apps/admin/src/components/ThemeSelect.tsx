import { chooseTheme, useTheme, type Theme } from "../lib/theme";

export default function ThemeSelect() {
  const theme = useTheme();
  return (
    <select
      aria-label="Appearance"
      value={theme}
      onChange={(event) => chooseTheme(event.target.value as Theme)}
      className="cursor-pointer rounded-lg bg-white/15 px-3 py-2 font-semibold text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
    >
      <option value="light" className="bg-white text-ink">Light</option>
      <option value="dark" className="bg-white text-ink">Dark</option>
      <option value="device" className="bg-white text-ink">Same as this device</option>
    </select>
  );
}
