import { Redirect, useRouter } from "expo-router";
import { useEffect } from "react";
import { SessionUnreachable } from "../components/common/SessionGate";
import LoadingScreen from "../components/common/LoadingScreen";
import LoginScreen from "../../Login";
import { lookupAccount, requestOtp, verifyOtp } from "../services/api";
import { sessionStore, useSession } from "../services/session";

export default function Index() {
  const router = useRouter();
  const { status, message } = useSession();

  useEffect(() => {
    sessionStore.ensureRestored();
  }, []);

  if (status === "restoring") return <LoadingScreen message="Checking your session…" />;
  if (status === "unreachable") return <SessionUnreachable message={message} />;
  if (status === "authenticated") return <Redirect href="/dashboard" />;

  return (
    <LoginScreen
      onOpenApplication={() => router.push("/apply")}
      onLookupAccount={lookupAccount}
      onRequestOtp={async (req) => {
        await requestOtp(req);
      }}
      onVerifyOtp={async (req, code) => {
        const r = await verifyOtp(req, code);
        if (r.status === "approved") {
          await sessionStore.signIn(r.token); // validated with /auth/me before it is kept
          router.replace("/dashboard");
        }
        return { status: r.status };
      }}
    />
  );
}
