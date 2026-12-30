import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { card, primaryButton } from "../../components/common/styles";

/** Applications have their own site (apps/admin), with the same sign-in. */
const site = (import.meta.env.VITE_ADMIN_URL as string | undefined)?.replace(/\/$/, "") ?? `${window.location.protocol}//${window.location.hostname}:5174`;

export default function WaterApplications() {
  const address = site + useLocation().pathname;
  useEffect(() => {
    window.location.assign(address);
  }, [address]);

  return (
    <div className="p-4 sm:p-6">
      <section className={`max-w-lg ${card}`}>
        <h1 className="text-xl font-bold text-[#102F46]">Opening water applications</h1>
        <p className="mb-5 mt-2 text-sm leading-6 text-[#5F6F7B]">They are on their own site. If it does not open, check that the window called "Nkana 4 - Applications" is running.</p>
        <a href={address} className={primaryButton}>Open water applications</a>
      </section>
    </div>
  );
}
