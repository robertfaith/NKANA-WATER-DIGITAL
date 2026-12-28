import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import type { UserRole } from "../config/sidebarConfig";
import { apiRequest } from "../services/api";

const currentUser = {
  staffName: "Robert Mumba",
  staffRole: "System Administrator",
  staffId: "NW-0001",
  userRole: "SYSTEM_ADMIN" as UserRole,
};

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
  const navigate = useNavigate();
  const inactivityTimerRef = useRef<number | null>(null);

  const handleLogout = useCallback(async () => {
    navigate("/login", { replace: true });

    try {
      await apiRequest<void>("/auth/logout", { method: "POST" });
    } catch {
      // The UI session is cleared even if the API request fails.
    }
  }, [navigate]);

  useEffect(() => {
    const resetInactivityTimer = () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }

      inactivityTimerRef.current = window.setTimeout(() => {
        void handleLogout();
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

  return (
    <div className="flex min-h-screen w-full bg-[#F4F7FA]">
      <Sidebar
        staffName={currentUser.staffName}
        staffRole={currentUser.staffRole}
        staffId={currentUser.staffId}
        userRole={currentUser.userRole}
        isOpen={sidebarOpen}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <main className="min-w-0 flex-1">
        <Header onMenuClick={() => setSidebarOpen(true)} onLogout={handleLogout} />
        <Outlet />
      </main>
    </div>
  );
}
