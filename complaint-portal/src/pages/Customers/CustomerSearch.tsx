import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { headRow, inputClass, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { useComplaints } from "../../data/complaintsStore";
import { showProblem } from "../../data/problemStore";
import { apiRequest } from "../../services/api";
import type { Customer } from "../../types/complaints";

import bannerImage from "../../assets/slide45.jfif";

interface CustomerSearchProps {
  title?: string;
  subtitle?: string;
}

function CustomerSearch({
  title = "Customer Search",
  subtitle = "Find a customer by name, account number, meter or phone number",
}: CustomerSearchProps) {
  const complaints = useComplaints();
  const [search, setSearch] = useState("");

  const [visible, setVisible] = useState<Customer[] | null>(null);

  // Looks through every customer on the server, a moment after typing stops
  useEffect(() => {
    let current = true;
    const timer = window.setTimeout(() => {
      apiRequest<Customer[]>(`/customers?q=${encodeURIComponent(search.trim())}`)
        .then((rows) => current && setVisible(rows))
        .catch((error: unknown) => current && showProblem(error));
    }, 250);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title={title} subtitle={subtitle} image={bannerImage} />

      <input
        type="search"
        aria-label="Search customers"
        placeholder="Name, account, meter or phone number"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className={`${inputClass} sm:max-w-md`}
      />

      <section className="overflow-x-auto rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className={headRow}>
              {["Account", "Customer", "Phone", "Address", "Active", "Total", "Actions"].map((name) => (
                <th key={name} scope="col" className="px-5 py-3">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F5] text-[#4F6270]">
            {visible?.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center">No customers match your search.</td>
              </tr>
            )}
            {visible?.map((customer) => {
              const theirs = complaints.filter((c) => c.customerAccount === customer.accountNumber);
              const account = encodeURIComponent(customer.accountNumber);

              return (
                <tr key={customer.accountNumber}>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#102F46]">{customer.accountNumber}</td>
                  <td className="px-5 py-4">{customer.name}</td>
                  <td className="px-5 py-4">{customer.phone}</td>
                  <td className="px-5 py-4">{customer.address}</td>
                  <td className="px-5 py-4">{theirs.filter((c) => c.status !== "Resolved").length}</td>
                  <td className="px-5 py-4">{theirs.length}</td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {theirs.length > 0 ? <Link to={`/customer-history/${account}`} className={textLink}>History</Link> : "No complaints"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {visible?.length === 50 && <p className="text-sm text-[#5F6F7B]">Showing the first 50. Type more to narrow it down.</p>}
    </div>
  );
}

export default CustomerSearch;
