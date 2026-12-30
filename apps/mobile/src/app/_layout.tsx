import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import OutboxSender from "../components/common/OutboxSender";
import { useColors, useScheme } from "../constants/theme";

export default function RootLayout() {
  const COLORS = useColors();
  const scheme = useScheme();
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: COLORS.bg } }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <OutboxSender />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.bg } }} />
    </ThemeProvider>
  );
}
