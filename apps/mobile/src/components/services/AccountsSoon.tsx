import { useRouter } from "expo-router";
import { ReactNode } from "react";
import { useCustomerStore } from "../../services/customerStore";
import AppButton from "../common/AppButton";
import GateMessage from "../common/GateMessage";

/** Bills and payments, only once they are really connected. An empty screen would look like "you owe nothing". */
export default function AccountsSoon({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { customer } = useCustomerStore();
  if (customer.accountsReady !== false) return <>{children}</>;
  return (
    <GateMessage title="Coming soon" message="Bills and payments are not in the app yet. Please keep paying the way you do now.">
      <AppButton label="Back to Services" onPress={() => router.replace("/services")} />
    </GateMessage>
  );
}
