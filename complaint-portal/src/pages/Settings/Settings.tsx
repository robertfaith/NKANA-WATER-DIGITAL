import { Link } from "react-router-dom";

import ThemePicker from "../../components/common/ThemePicker";
import PageBanner from "../../components/layout/PageBanner";
import { sidebarConfig, type SidebarItem } from "../../config/sidebarConfig";
import { useAuth } from "../../context/AuthContext";

import bannerImage from "../../assets/slide45.jfif";

const descriptions: Record<string, string> = {
  "/profile": "Your account details",
  "/notifications": "Assignments, escalations and resolved complaints",
  "/staff": "Add, edit and deactivate staff",
  "/departments": "Who handles complaints in each department",
  "/roles": "What each role can open",
  "/categories": "How complaints are grouped",
  "/sla": "Resolution targets for each priority",
  "/audit-logs": "Who changed what, and when",
};

export default function Settings() {
  const { user } = useAuth();
  const menu = user ? sidebarConfig[user.userRole].flatMap((section) => section.items) : [];

  // Everyone gets their profile and notifications; the rest depends on the role's own menu
  const all = Object.values(sidebarConfig).flat().flatMap((section) => section.items);
  const always = ["/profile", "/notifications"]
    .map((path) => all.find((item) => item.path === path))
    .filter((item): item is SidebarItem => item !== undefined);
  const items = [
    ...always,
    ...menu.filter((item) => item.path in descriptions && !always.some((a) => a.path === item.path)),
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Settings" subtitle="Your account and portal configuration" image={bannerImage} />
      <ThemePicker />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ path, label, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className="flex items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm transition hover:border-[#159BB4] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/20"
          >
            <Icon size={24} className="shrink-0 text-[#087E9A]" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-[#102F46]">{label}</span>
              <span className="block text-xs text-[#6F7F8A]">{descriptions[path]}</span>
            </span>
          </Link>
        ))}
      </div>
      <p className="text-xs text-[#6F7F8A]">
        For security, you are signed out after 15 minutes without activity.
      </p>
    </div>
  );
}
