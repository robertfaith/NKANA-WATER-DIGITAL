import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";

import LoadingScreen from "../components/common/LoadingScreen";
import ProblemToast from "../components/common/ProblemToast";
import { primaryButton } from "../components/common/styles";
import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import { roleLabels, type UserRole } from "../config/sidebarConfig";
import { useAuth } from "../context/AuthContext";
import { syncAll, syncStatus } from "../data/sync";

const REFRESH_MS = 30_000;
const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "pointerdown",
] as const;

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const status = syncStatus.use();

  // Keeps every screen up to date while the tab is open
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void syncAll();
    };
    void syncAll();
    const timer = window.setInterval(refresh, REFRESH_MS);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const inactivityTimerRef = useRef<number | null>(null);

  // Clearing the user makes ProtectedRoute send them to the login page.
  const logoutRef = useRef(logout);
  useEffect(() => {
    logoutRef.current = logout;
  });
  const handleLogout = useCallback(() => void logoutRef.current(), []);

  useEffect(() => {
    const resetInactivityTimer = () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }

      inactivityTimerRef.current = window.setTimeout(() => {
        handleLogout();
      }, INACTIVITY_TIMEOUT_MS);
    };

    resetInactivityTimer();
    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, resetInactivityTimer, { passive: true });
    });

    return () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, resetInactivityTimer);
      });
    };
  }, [handleLogout]);

  const userRole = (user?.userRole ?? "CUSTOMER_SERVICE") as UserRole;
  const staffName = user?.staffName ?? "Employee Name";
  const staffRole = roleLabels[userRole];
  const staffId = user?.staffId ?? "";
  const headerUser = { name: staffName, role: staffRole, unreadNotifications: 0 };

  if (status === "loading") return <LoadingScreen message="Opening your workspace" />;
  if (status === "failed") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-(--foam) p-6 text-center">
        <h1 className="text-2xl font-extrabold text-[#102F46]">The complaints could not be loaded</h1>
        <p className="max-w-md text-[#4F6270]">Check that this computer is connected and that the Nkana Water server is running.</p>
        <button type="button" className={primaryButton} onClick={() => void syncAll()}>Try again</button>
      </main>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-(--foam) print:block print:h-auto print:overflow-visible print:bg-white">
      <Sidebar
        staffName={staffName}
        staffRole={staffRole}
        staffId={staffId}
        userRole={userRole}
        isOpen={sidebarOpen}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col print:block">
        <Header user={headerUser} onMenuClick={() => setSidebarOpen(true)} onLogout={handleLogout} />
        <main className="flex-1 overflow-y-auto print:overflow-visible">
          <div className="mx-auto w-full max-w-[1680px]">
            {status === "offline" && (
              <p role="status" className="mx-4 mt-4 rounded-2xl bg-[#FCF1DC] px-5 py-3 text-sm font-medium text-[#8A5A00] sm:mx-6">
                No connection to the server. This is the last information we have, and changes cannot be saved until it is back.
              </p>
            )}
            <Outlet />
          </div>
        </main>
      </div>
      <ProblemToast />
    </div>
  );
}
