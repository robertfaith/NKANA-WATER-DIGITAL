import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { sendWaiting, useOutbox } from "../../services/outbox";
import { useSession } from "../../services/session";

const RETRY_MS = 30_000;

/** Quietly sends waiting reports: when the app opens, when it comes back, and every 30 seconds while any are left. */
export default function OutboxSender() {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const left = useOutbox().some((draft) => !draft.problem);

  useEffect(() => {
    if (!signedIn) return;
    void sendWaiting();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void sendWaiting();
    });
    const online = () => void sendWaiting();
    if (Platform.OS === "web") window.addEventListener("online", online);
    return () => {
      subscription.remove();
      if (Platform.OS === "web") window.removeEventListener("online", online);
    };
  }, [signedIn]);

  useEffect(() => {
    if (!signedIn || !left) return;
    const timer = setInterval(() => void sendWaiting(), RETRY_MS);
    return () => clearInterval(timer);
  }, [signedIn, left]);

  return null;
}
