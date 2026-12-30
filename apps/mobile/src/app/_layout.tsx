import { Stack } from "expo-router";
import OutboxSender from "../components/common/OutboxSender";

export default function RootLayout() {
  return (
    <>
      <OutboxSender />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
