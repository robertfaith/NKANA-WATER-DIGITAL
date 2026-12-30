import { Link } from "react-router-dom";

import { headRow, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { useComplaints } from "../../data/complaintsStore";
import { categories } from "../../utils/reportStats";

import bannerImage from "../../assets/slide45.jfif";

export default function Categories() {
  const complaints = useComplaints();

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="Complaint Categories" subtitle="How complaints are grouped" image={bannerImage} />
      <section className="overflow-x-auto rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className={headRow}>
              {["Category", "Active", "Resolved", "Actions"].map((name) => (
                <th key={name} scope="col" className="px-5 py-3">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F5] text-[#4F6270]">
            {categories.map((name) => {
              const list = complaints.filter((c) => c.category === name);
              const resolved = list.filter((c) => c.status === "Resolved").length;
              return (
                <tr key={name}>
                  <td className="px-5 py-4 font-semibold text-[#102F46]">{name}</td>
                  <td className="px-5 py-4">{list.length - resolved}</td>
                  <td className="px-5 py-4">{resolved}</td>
                  <td className="px-5 py-4">
                    <Link to={`/complaints?q=${encodeURIComponent(name)}`} className={textLink}>
                      View complaints
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[#6F7F8A]">The mobile app decides the category from what the customer chooses.</p>
    </div>
  );
}
