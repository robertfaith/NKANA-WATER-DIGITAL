import { Redirect } from "expo-router";
import { useEffect } from "react";
import LoadingScreen from "../components/common/LoadingScreen";
import GuestApplications from "../screens/applications/GuestApplications";
import { sessionStore, useSession } from "../services/session";

/** Applying without an account. Someone who is signed in gets their own screen. */
export default function Apply() {
  const { status } = useSession();
  useEffect(() => {
    sessionStore.ensureRestored();
  }, []);

  if (status === "restoring") return <LoadingScreen />;
  if (status === "authenticated") return <Redirect href="/service/water-application" />;
  return <GuestApplications />;
}
