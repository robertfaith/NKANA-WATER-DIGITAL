import { Redirect } from "expo-router";
import { ReactNode, useEffect } from "react";
import { sessionStore, useSession } from "../../services/session";
import AppButton from "./AppButton";
import GateMessage from "./GateMessage";
import LoadingScreen from "./LoadingScreen";

export function SessionUnreachable({ message }: { message: string | null }) {
  return (
    <GateMessage title="Cannot check your session" message={message ?? "Check your connection and try again."}>
      <AppButton label="Try again" onPress={() => sessionStore.retry()} />
      <AppButton label="Sign out" variant="outline" onPress={() => sessionStore.signOut()} />
    </GateMessage>
  );
}

export default function SessionGate({ children }: { children: ReactNode }) {
  const { status, message } = useSession();

  useEffect(() => {
    sessionStore.ensureRestored();
  }, []);

  if (status === "restoring") return <LoadingScreen message="Checking your session…" />;
  if (status === "unreachable") return <SessionUnreachable message={message} />;
  if (status === "unauthenticated") return <Redirect href="/" />;
  return <>{children}</>;
}
