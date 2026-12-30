import { useRouter } from "expo-router";
import { ReactNode } from "react";
import AppButton from "../common/AppButton";
import GateMessage from "../common/GateMessage";
import { useSession } from "../../services/session";

export default function OwnerOnly({
  children,
  title,
  action,
}: {
  children: ReactNode;
  title?: string;
  action?: string;
}) {
  const router = useRouter();
  const { status, user } = useSession();

  if (status === "authenticated" && user?.role !== "owner") {
    return (
      <GateMessage
        title={`${title ?? "Owner service"} unavailable`}
        message={`Only account owners can ${action ?? "use this service"}.`}
      >
        <AppButton label="Back to Services" onPress={() => router.replace("/services")} />
      </GateMessage>
    );
  }

  return <>{children}</>;
}
