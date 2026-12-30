import { useState } from "react";
import { Link } from "react-router-dom";

import PasswordForm from "../../components/common/PasswordForm";
import { card, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";

import bannerImage from "../../assets/slide45.jfif";

export default function ChangePassword() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Change Password" subtitle="Other devices using your account will be signed out" image={bannerImage} />
      <section className={`max-w-lg ${card}`}>
        {saved ? (
          <p role="status" className="text-sm font-medium text-[#17724A]">
            Your password was changed. <Link to="/profile" className={textLink}>Back to My Profile</Link>
          </p>
        ) : (
          <PasswordForm currentLabel="Current password" submitLabel="Change password" onDone={() => setSaved(true)} />
        )}
      </section>
    </div>
  );
}
