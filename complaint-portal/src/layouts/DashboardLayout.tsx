import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import { roleLabels, type UserRole } from "../config/sidebarConfig";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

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
  const { user } = useAuth();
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

  const userRole = (user?.userRole ?? "CUSTOMER_SERVICE") as UserRole;
  const staffName = user?.staffName ?? "Employee Name";
  const staffRole = roleLabels[userRole];
  const staffId = user?.staffId ?? "";
  const headerUser = { name: staffName, role: staffRole, unreadNotifications: 0 };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F4F7FA]">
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

      <div className="flex min-w-0 flex-1 flex-col">
        <Header user={headerUser} onMenuClick={() => setSidebarOpen(true)} onLogout={handleLogout} />
        <main className="flex-1 overflow-y-auto">
          <div className="w-full space-y-[10px] px-[5px] py-[10px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
