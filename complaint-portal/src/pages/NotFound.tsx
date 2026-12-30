import { Link } from "react-router-dom";

import { primaryButton } from "../components/common/styles";

export default function NotFound() {
  return (
    <div className="p-4 sm:p-6">
      <section className="rounded-2xl border border-[#E4EBF0] bg-white p-10 text-center shadow-sm">
        <h1 className="text-xl font-bold text-[#102F46]">Page not found</h1>
        <p className="mb-6 mt-2 text-sm text-[#5F6F7B]">The link may be wrong, or the page has moved.</p>
        <Link to="/dashboard" className={primaryButton}>Go to the dashboard</Link>
      </section>
    </div>
  );
}
