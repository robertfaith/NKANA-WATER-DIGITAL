import { useRouter } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import LoadingScreen from "../common/LoadingScreen";
import { clearToken, getSessionProfile, getToken } from "../../services/api";

export default function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    async function validateSession() {
      const token = await getToken();
      if (!token) {
        router.replace("/");
        return;
      }

      try {
        await getSessionProfile();
        if (active) setAuthenticated(true);
      } catch {
        await clearToken();
        if (active) router.replace("/");
      }
    }

    validateSession();
    return () => {
      active = false;
    };
  }, [router]);

  if (!authenticated) return <LoadingScreen message="Checking your session…" />;
  return children;
}
