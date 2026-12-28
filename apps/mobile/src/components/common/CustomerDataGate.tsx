import { ReactNode, useEffect } from "react";
import { customerStore, useCustomerError, useCustomerStatus } from "../../services/customerStore";
import AppButton from "./AppButton";
import GateMessage from "./GateMessage";
import LoadingScreen from "./LoadingScreen";

export default function CustomerDataGate({ children }: { children: ReactNode }) {
  const status = useCustomerStatus();
  const error = useCustomerError();

  useEffect(() => {
    if (status === "idle") void customerStore.load();
  }, [status]);

  if (status === "idle" || status === "loading") return <LoadingScreen message="Loading your account…" />;
  if (status === "error") {
    return (
      <GateMessage title="Could not load your account" message={error ?? "Please try again."}>
        <AppButton label="Try again" onPress={() => customerStore.load()} />
      </GateMessage>
    );
  }
  return <>{children}</>;
}
