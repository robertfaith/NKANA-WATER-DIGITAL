import { Link } from "react-router-dom";
import { IoCloseOutline } from "react-icons/io5";

import type { Property } from "../../hooks/useCompanyMap";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { textLink } from "../common/styles";

/** Whose property it is, and where. */
export default function PropertyDetails({ property: p, onClose }: { property: Property; onClose: () => void }) {
  const count = useVisibleComplaints().filter((c) => c.customerAccount === p.accountNumber).length;
  const rows: [string, string][] = [["Address", p.address || "Not recorded"], ["Branch", p.branch ?? "Not known"], ["Meter", p.meterNumber ?? "No meter"]];
  if (p.category) rows.push(["Type", p.category]);
  if (p.phone !== undefined) rows.push(["Phone", p.phone || "Not recorded"]);

  return (
    <aside aria-label="Property details" className="border-t border-[#E4EBF0] p-5 lg:max-h-[480px] lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#102F46]">{p.name}</h2>
          <p className="text-sm text-[#5F6F7B]">Account {p.accountNumber}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close property details" className="rounded-lg p-1.5 text-[#5F6F7B] hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]">
          <IoCloseOutline size={20} />
        </button>
      </div>
      <dl className="mt-4 divide-y divide-[#EEF2F5] text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-[#5F6F7B]">{label}</dt>
            <dd className="text-right font-medium text-[#102F46]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm text-[#5F6F7B]">
        {count === 0 ? "No complaints from this account." : (
          <Link to={`/customer-history/${encodeURIComponent(p.accountNumber)}`} className={textLink}>
            {count === 1 ? "See 1 complaint" : `See ${count} complaints`} from this account
          </Link>
        )}
      </p>
    </aside>
  );
}
