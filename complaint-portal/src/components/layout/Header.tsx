import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  IoCalendarOutline,
  IoChevronDownOutline,
  IoLogOutOutline,
  IoMenuOutline,
  IoNotificationsOutline,
  IoPersonOutline,
  IoSearchOutline,
  IoSettingsOutline,
} from "react-icons/io5";

import type { DashboardUser } from "../../types/dashboard";
import { useUnreadCount } from "../../data/notificationsStore";

interface TopbarProps {
  user?: DashboardUser;
  onMenuClick?: () => void;
  onLogout?: () => void;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function Topbar({
  user = {
    name: "Employee Name",
    role: "Customer Service Officer",
    unreadNotifications: 0,
  },
  onMenuClick,
  onLogout,
}: TopbarProps) {
  const unread = useUnreadCount();
  const navigate = useNavigate();
  const location = useLocation();
  const onComplaints = location.pathname === "/complaints";
  const urlQuery = onComplaints ? new URLSearchParams(location.search).get("q") ?? "" : "";
  const [searchQuery, setSearchQuery] = useState(urlQuery);

  // Follow the URL when it changes some other way (a link, the back button, leaving the page)
  const [lastKey, setLastKey] = useState(location.key);
  if (lastKey !== location.key) {
    setLastKey(location.key);
    const typedHere = (location.state as { typed?: boolean } | null)?.typed === true;
    if (!typedHere && searchQuery !== urlQuery) setSearchQuery(urlQuery);
  }

  const search = (value: string) => {
    setSearchQuery(value);
    navigate(value ? `/complaints?q=${encodeURIComponent(value)}` : "/complaints", {
      replace: onComplaints,
      state: { typed: true },
    });
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Close the profile menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="print:hidden flex h-16 shrink-0 items-center gap-3 bg-(--foam) px-4 pt-2 sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open sidebar"
        className="rounded-lg p-2 text-[#263F51] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] lg:hidden"
      >
        <IoMenuOutline size={24} />
      </button>

      {/* Global search */}
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          search(searchQuery.trim());
        }}
        className="flex h-10 min-w-0 max-w-md flex-1 items-center gap-2 rounded-full border border-transparent bg-white px-4 shadow-[0_6px_18px_-12px_rgb(7_31_82/0.35)] transition focus-within:border-[#159BB4] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#159BB4]/15"
      >
        <button
          type="submit"
          aria-label="Search"
          className="shrink-0 text-[#6F8190]"
        >
          <IoSearchOutline size={18} aria-hidden="true" />
        </button>
        <input
          type="search"
          aria-label="Search complaints"
          placeholder="Search complaints"
          value={searchQuery}
          onChange={(event) => search(event.target.value)}
          className="h-full w-full min-w-0 bg-transparent text-sm text-[#18384D] outline-none placeholder:text-[#7F8E99]"
        />
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        <p className="hidden items-center gap-2 text-sm text-[#5F6F7B] xl:flex">
          <IoCalendarOutline size={17} aria-hidden="true" />
          {today}
        </p>

        {/* Notifications */}
        <Link
          to="/notifications"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          className="relative rounded-lg p-2 text-[#263F51] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
        >
          <IoNotificationsOutline size={22} />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C0392B] px-1 text-[10px] font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>

        {/* Profile dropdown */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B3B9C] text-sm font-bold text-white">
              {getInitials(user.name)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-semibold leading-4 text-[#102F46]">
                {user.name}
              </span>
              <span className="block text-xs text-[#5F6F7B]">{user.role}</span>
            </span>
            <IoChevronDownOutline
              size={16}
              className={`hidden text-[#6F7F8A] transition sm:block ${menuOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl border border-[#E4EBF0] bg-white py-1 shadow-lg"
            >
              <Link
                to="/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-[#263F51] hover:bg-[#F1F5F8]"
              >
                <IoPersonOutline size={17} aria-hidden="true" />
                My profile
              </Link>
              <Link
                to="/settings"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-[#263F51] hover:bg-[#F1F5F8]"
              >
                <IoSettingsOutline size={17} aria-hidden="true" />
                Settings
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout?.();
                }}
                className="flex w-full items-center gap-2 border-t border-[#EEF2F5] px-4 py-2.5 text-sm text-[#9B2C20] hover:bg-[#FDF3F1]"
              >
                <IoLogOutOutline size={17} aria-hidden="true" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;