import { useState } from "react";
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

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await apiRequest<void>("/auth/logout", { method: "POST" });
    } catch {
      // Clear the local session even if the API request fails.
    } finally {
      navigate("/login", { replace: true });
    }
  };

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
