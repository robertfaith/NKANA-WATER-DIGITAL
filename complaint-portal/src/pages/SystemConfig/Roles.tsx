import { Link } from "react-router-dom";

import PageBanner from "../../components/layout/PageBanner";
import { card, textLink } from "../../components/common/styles";
import { useStaff } from "../../data/staffStore";
import { roleLabels, sidebarConfig, type UserRole } from "../../config/sidebarConfig";

import bannerImage from "../../assets/slide45.jfif";

/** Who has each role, and what the role opens. Roles are given on the Staff Management page. */
export default function Roles() {
  const staff = useStaff();

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Roles & Permissions" subtitle="Who has each role, and what it opens" image={bannerImage} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(sidebarConfig) as UserRole[]).map((role) => {
          const items = sidebarConfig[role].flatMap((section) => section.items);
          return (
            <section key={role} className={card}>
              <h2 className="text-base font-semibold text-[#102F46]">{roleLabels[role]}</h2>
              <p className="mt-1 text-sm text-[#4F6270]">
                {staff.filter((member) => member.loginRole === role && member.active !== false).map((member) => member.name).join(", ") || "Nobody has this role"}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[#4F6270]">
                {items.map(({ path, label, icon: Icon }) => (
                  <li key={path} className="flex items-center gap-2">
                    <Icon size={16} className="text-[#087E9A]" aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="text-sm text-[#5F6F7B]">
        To give someone a role, open <Link to="/staff" className={textLink}>Staff Management</Link> and choose Change role.
      </p>
    </div>
  );
}
