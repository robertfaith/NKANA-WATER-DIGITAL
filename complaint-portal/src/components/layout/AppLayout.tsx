import { useEffect, useState, type ReactNode } from "react";

// Adjust this path to wherever your existing Sidebar lives.
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

import { currentUser } from "../../data/dashboardData";

/**
 * Shared page shell: existing Sidebar (drawer below lg, fixed column from lg),
 * Topbar, and an independently scrolling main area.
 */
function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F3F6F9]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#031C30]/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-200 motion-reduce:transition-none lg:static lg:z-auto lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={currentUser} onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] space-y-6 p-4 sm:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
