import { Link } from "react-router-dom";

import { useCustomer } from "../../data/customersData";
import type { Complaint } from "../../types/complaints";
import { card, textLink } from "../common/styles";

function CustomerPanel({ complaint }: { complaint: Complaint }) {
  const customer = useCustomer(complaint.customerAccount);

  return (
    <section className={card}>
      <h2 className="text-base font-semibold text-[#102F46]">Customer</h2>
      {customer ? (
        <>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              ["Name", customer.name],
              ["Account", customer.accountNumber],
              ["Phone", complaint.contactNumber ?? customer.phone],
              ["Address", customer.address || "Not recorded"],
              ["Branch", complaint.branch],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-[#6F7F8A]">{label}</dt>
                <dd className="text-right font-medium text-[#263F51]">{value}</dd>
              </div>
            ))}
          </dl>
          <Link
            to={`/customer-history/${encodeURIComponent(customer.accountNumber)}`}
            className={`mt-4 inline-block text-sm ${textLink}`}
          >
            View customer history
          </Link>
        </>
      ) : (
        <p className="mt-3 text-sm text-[#5F6F7B]">No customer is linked to this complaint.</p>
      )}
    </section>
  );
}

export default CustomerPanel;
