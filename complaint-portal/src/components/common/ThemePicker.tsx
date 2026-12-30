import { IoDesktopOutline, IoMoonOutline, IoSunnyOutline } from "react-icons/io5";

import { chooseTheme, useTheme, type Theme } from "../../utils/theme";
import { card } from "./styles";

const choices: { id: Theme; label: string; icon: typeof IoSunnyOutline }[] = [
  { id: "light", label: "Light", icon: IoSunnyOutline },
  { id: "dark", label: "Dark", icon: IoMoonOutline },
  { id: "device", label: "Same as this device", icon: IoDesktopOutline },
];

export default function ThemePicker() {
  const theme = useTheme();
  return (
    <section className={card}>
      <fieldset>
        <legend className="font-display text-lg font-bold text-[#102F46]">Appearance</legend>
        <p className="mt-1 text-sm text-[#5F6F7B]">Saved in this browser. The water applications site changes too.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {choices.map(({ id, label, icon: Icon }) => (
            <label
              key={id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-semibold transition has-focus-visible:ring-4 has-focus-visible:ring-[#159BB4]/25 ${
                theme === id ? "border-[#159BB4] bg-[#F0FAFC] text-[#087E9A]" : "border-[#C9D6DE] bg-white text-[#263F51] hover:bg-[#F1F5F8]"
              }`}
            >
              <input type="radio" name="theme" value={id} checked={theme === id} onChange={() => chooseTheme(id)} className="sr-only" />
              <Icon size={22} aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
