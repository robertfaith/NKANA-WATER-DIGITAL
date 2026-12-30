
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  IoLogOutOutline,
  IoMenuOutline,
  IoCloseOutline,
} from "react-icons/io5";

import Waves from "../common/Waves";
import Logo from "../../assets/NkanaLogo.png";

import { accessCountStore, applicationCountStore } from "../../data/outagesStore";
import {
  findActivePath,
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
  const counts: Record<string, number> = { "/access-requests": accessCountStore.use(), "/applications": applicationCountStore.use() };

  const closeSidebar = () => {
    if (onClose) onClose();
    else setInternalOpen(false);
  };

  const navigation = sidebarConfig[userRole] ?? [];

  const activePath = findActivePath(navigation, pathname);

  const sidebarContent = (
    <div className="flex h-full flex-col">

      {/* Logo */}
      <div className="flex shrink-0 items-center gap-3 px-5 pb-5 pt-6">
        <img
          src={Logo}
          alt="Nkana Water Logo"
          className="h-13 w-13 rounded-full bg-white object-contain p-0.5"
        />

        <div>
          <p className="font-display text-lg font-extrabold leading-tight">Nkana Water</p>
          <p className="text-xs text-[#A9DDEA]">Complaint portal</p>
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

      {/* Dynamic Navigation */}
      <nav className="thin-scroll flex-1 space-y-5 overflow-y-auto pb-6 pl-3 pt-2">
        {navigation.map((section) => (
          <div key={section.title}>
            <p className="mb-1 px-4 text-xs font-semibold lowercase text-[#A9C4E8] first-letter:uppercase">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const active = item.path === activePath;
                const Icon = item.icon;
                const waiting = counts[item.path] ?? 0;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={closeSidebar}
                    className={`group relative flex items-center gap-3 rounded-l-full py-2.5 pl-4 pr-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6FD0E2] ${
                      active
                        ? "nav-active font-bold"
                        : "font-medium text-[#D6E4F7] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon
                      size={19}
                      className={`shrink-0 ${
                        active
                          ? "text-[#0B3B9C]"
                          : "text-[#8FC9E6] group-hover:text-white"
                      }`}
                    />

                    <span className="flex-1 truncate">
                      {item.label}
                    </span>
                    {waiting > 0 && (
                      <span className="rounded-full bg-[#C0392B] px-2 py-0.5 text-xs font-bold text-white" aria-label={`${waiting} waiting`}>
                        {waiting}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Who is signed in */}
      <div className="relative shrink-0 overflow-hidden px-5 pb-6 pt-4">
        <Waves height={92} />
        <div className="relative flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold" title={staffId}>{staffName}</p>
            <p className="truncate text-xs text-[#D6E4F7]">{staffRole}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#071F52]/60 transition hover:bg-[#C0392B] focus-visible:outline-2 focus-visible:outline-white"
          >
            <IoLogOutOutline size={20} aria-hidden="true" />
          </button>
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
        className={`print:hidden fixed inset-y-0 left-0 z-50 h-screen w-65 shrink-0 -translate-x-full overflow-hidden bg-linear-to-b from-[#0B3B9C] to-[#071F52] text-white transition-transform duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : ""
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}

export default Sidebar;
