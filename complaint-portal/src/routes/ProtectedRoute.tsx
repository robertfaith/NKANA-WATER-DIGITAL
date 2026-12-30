import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

import LoadingScreen from "../components/common/LoadingScreen";
import { useAuth } from "../context/AuthContext";
import FirstPassword from "../pages/Auth/FirstPassword";
import { MIN_LOADING_MS } from "../utils/minimumTime";

/** Sends people who are not signed in to the login page. Signing in always opens the dashboard. */
export default function ProtectedRoute() {
  const { status, user } = useAuth();
  // Only the first check after opening the portal is held for the minimum time
  const [holding, setHolding] = useState(status === "loading");

  useEffect(() => {
    if (!holding) return;
    const timer = window.setTimeout(() => setHolding(false), MIN_LOADING_MS);
    return () => window.clearTimeout(timer);
  }, [holding]);

  if (status === "loading" || (holding && status === "authenticated")) {
    return <LoadingScreen message="Opening your workspace" />;
  }
  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }
  if (user?.mustChangePassword) return <FirstPassword />;
  return <Outlet />;
}
