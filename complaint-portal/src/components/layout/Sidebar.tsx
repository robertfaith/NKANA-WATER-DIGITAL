
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  IoLogOutOutline,
  IoMenuOutline,
  IoCloseOutline,
  IoChevronForwardOutline,
} from "react-icons/io5";

import Logo from "../../assets/NkanaLogo.png";

import {
  sidebarConfig,
  type UserRole,
} from "../../config/sidebarConfig";

interface SidebarProps {
  staffName?: string;
  staffRole?: string;
  staffId?: string;
  userRole?: UserRole;
  onLogout?: () => void;
  isOpen?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}

function Sidebar({
  staffName = "Employee Name",
  staffRole = "Employee",
  staffId = "NW-0001",
  userRole = "SYSTEM_ADMIN",
  onLogout,
  isOpen,
  onOpen,
  onClose,
}: SidebarProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const mobileOpen = isOpen ?? internalOpen;
  const { pathname } = useLocation();

  const closeSidebar = () => {
    if (onClose) onClose();
    else setInternalOpen(false);
  };

  useEffect(() => {
    closeSidebar();
  }, [pathname]);

  const navigation = sidebarConfig[userRole] ?? [];

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return pathname === path;
    }

    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">

      {/* Logo */}
      <div className="flex h-[90px] shrink-0 items-center gap-3 border-b border-white/10 px-6">
        <img
          src={Logo}
          alt="Nkana Water Logo"
          className="h-12 w-12 object-contain"
        />

        <div>
          <h2 className="text-sm font-extrabold tracking-wider text-white">
            NKANA WATER
          </h2>
          <p className="mt-1 text-[9px] tracking-[0.18em] text-[#8ED8E9]">
            DIGITAL SERVICES
          </p>
        </div>

        <button
          type="button"
          onClick={closeSidebar}
          className="ml-auto text-white/60 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <IoCloseOutline size={23} />
        </button>
      </div>

      {/* Employee Profile */}
      <div className="mx-3 mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8ED8E9]/20 bg-[#087E9A]/30 text-lg font-bold text-[#8ED8E9]">
          {staffName.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {staffName}
          </p>

          <p className="mt-0.5 truncate text-[11px] text-blue-200/60">
            {staffRole}
          </p>

          <span className="mt-1 inline-block rounded-full bg-[#159BB4]/20 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-[#8ED8E9]">
            {staffId}
          </span>
        </div>
      </div>

      {/* Navigation heading */}
      <div className="px-5 pb-2 pt-7">
        <p className="text-[10px] font-bold tracking-[0.16em] text-blue-200/40">
          NAVIGATION
        </p>
      </div>

      {/* Dynamic Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-5">
        {navigation.map((section) => (
          <div key={section.title}>
            <p className="mb-2 px-3 text-[9px] font-semibold tracking-[0.15em] text-blue-200/35">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(item.path);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`group relative flex items-center gap-3 rounded-lg px-3 py-3 text-[13px] font-medium transition-all duration-200 ${
                      active
                        ? "bg-[#159BB4]/20 text-[#8ED8E9]"
                        : "text-blue-100/65 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#8ED8E9]" />
                    )}

                    <Icon
                      size={19}
                      className={`shrink-0 ${
                        active
                          ? "text-[#8ED8E9]"
                          : "text-blue-200/50 group-hover:text-white"
                      }`}
                    />

                    <span className="flex-1 truncate">
                      {item.label}
                    </span>

                    {active && (
                      <IoChevronForwardOutline
                        size={14}
                        className="text-[#8ED8E9]/70"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Logout */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] font-medium text-blue-100/65 transition hover:bg-red-500/10 hover:text-red-300"
        >
          <IoLogOutOutline size={19} />
          <span>Log Out</span>
        </button>

        <div className="mt-3 text-center text-[9px] tracking-wider text-blue-200/30">
          NKANA WATER DIGITAL © {new Date().getFullYear()}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile menu button */}
      {isOpen === undefined && (
        <button
          type="button"
          onClick={() => (onOpen ? onOpen() : setInternalOpen(true))}
          className="fixed left-4 top-4 z-40 rounded-lg bg-[#082B46] p-2.5 text-white shadow-lg lg:hidden"
          aria-label="Open sidebar"
        >
          <IoMenuOutline size={23} />
        </button>
      )}

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#031C30]/60 backdrop-blur-sm lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-screen w-[260px] shrink-0 -translate-x-full overflow-hidden border-r border-white/10 bg-gradient-to-b from-[#0A3452] via-[#082B46] to-[#031C30] text-white shadow-xl transition-transform duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : ""
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}

export default Sidebar;
