import { Stack } from "expo-router";

/** Full-screen stack above the tabs, so the floating tab bar is hidden on these screens. */
export default function ServiceLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />;
}
