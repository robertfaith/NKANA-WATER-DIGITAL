import { Link } from "react-router-dom";

import { card, secondaryButton, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { roleLabels } from "../../config/sidebarConfig";
import { useAuth } from "../../context/AuthContext";

import bannerImage from "../../assets/slide45.jfif";

function Profile() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const rows = [
    ["Name", user.staffName],
    ["Staff ID", user.staffId || "Not provided"],
    ["Email", user.email ?? "Not provided"],
    ["Role", roleLabels[user.userRole]],
    ["Branch", user.branch ?? "Not provided"],
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="My Profile" subtitle="Your account details" image={bannerImage} />
      <section className={card}>
        <dl className="divide-y divide-[#EEF2F5] text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-[#6F7F8A]">{label}</dt>
              <dd className="text-right font-medium text-[#102F46]">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-[#6F7F8A]">
          Ask a system administrator if any of these details are wrong.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
          <button type="button" className={secondaryButton} onClick={() => void logout()}>Sign out</button>
          <Link to="/change-password" className={textLink}>Change password</Link>
          <Link to="/notifications" className={textLink}>Notifications</Link>
          <Link to="/settings" className={textLink}>Settings</Link>
        </div>
      </section>
    </div>
  );
}

export default Profile;
