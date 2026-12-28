import { Stack } from "expo-router";
import CustomerDataGate from "../../components/common/CustomerDataGate";
import SessionGate from "../../components/common/SessionGate";

/** Full-screen stack above the tabs. Every service route requires a validated session. */
export default function ServiceLayout() {
  return (
    <SessionGate>
      <CustomerDataGate>
        <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />
      </CustomerDataGate>
    </SessionGate>
  );
}
