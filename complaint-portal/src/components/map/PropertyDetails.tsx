import { Link } from "react-router-dom";
import { IoCloseOutline } from "react-icons/io5";

import type { Property } from "../../hooks/useCompanyMap";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { formatDate } from "../../utils/formatDate";
import { textLink } from "../common/styles";

const kwacha = (value: number) => `K ${value.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const cubic = (value: number | null) => (value === null ? "Not recorded" : value.toLocaleString("en-GB"));

/** What the company's records say about one property. */
export default function PropertyDetails({ property: p, onClose }: { property: Property; onClose: () => void }) {
  const count = useVisibleComplaints().filter((c) => c.customerAccount === p.accountNumber).length;
  const groups: [string, [string, string][]][] = [
    ["Property", [["Address", p.address || "Not recorded"], ["Branch", p.branch ?? "Not known"], ...(p.category ? [["Type", p.category] as [string, string]] : []), ...(p.phone !== undefined ? [["Phone", p.phone || "Not recorded"] as [string, string]] : [])]],
    ["Meter", [
      ["Number", p.meterNumber ?? "No meter"],
      ["Reading", cubic(p.reading)],
      ["Reading before", cubic(p.previousReading)],
      ["Used", p.consumption === null ? "Not recorded" : `${cubic(p.consumption)} m³`],
      ...(p.readingDate ? [["Read on", formatDate(p.readingDate)] as [string, string]] : []),
      ...(p.readingNote ? [["Note", p.readingNote] as [string, string]] : []),
    ]],
  ];
  if (p.money)
    groups.push(["Latest bill", [["Balance before", kwacha(p.money.opening)], ["Bill", kwacha(p.money.charges)], ["Paid", kwacha(p.money.payments)], ["Balance now", kwacha(p.money.balance)]]]);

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
      {groups.map(([title, rows]) => (
        <section key={title} className="mt-5">
          <h3 className="text-sm font-bold text-[#0B3B9C]">{title}</h3>
          <dl className="mt-1 divide-y divide-[#EEF2F5] text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="shrink-0 text-[#5F6F7B]">{label}</dt>
                <dd className="text-right font-medium text-[#102F46]">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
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
