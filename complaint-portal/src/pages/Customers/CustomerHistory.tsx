import { useNavigate, useParams } from "react-router-dom";

import { card, inputClass, labelClass } from "../../components/common/styles";
import ComplaintsTable from "../../components/complaints/ComplaintsTable";
import PageBanner from "../../components/layout/PageBanner";
import { useCustomer, useCustomers } from "../../data/customersData";
import { useComplaints } from "../../data/complaintsStore";

import bannerImage from "../../assets/slide45.jfif";

function CustomerHistory() {
  const { account } = useParams<{ account: string }>();
  const navigate = useNavigate();
  const complaints = useComplaints();
  const customers = useCustomers();
  const customer = useCustomer(account);
  const path = `/customer-history/${encodeURIComponent(account ?? "")}`;

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Customer History"
        subtitle="Everything a customer has reported"
        image={bannerImage}
      />

      <section className={card}>
        <label htmlFor="customer" className={labelClass}>Customer</label>
        <select
          id="customer"
          value={customer?.accountNumber ?? ""}
          onChange={(event) =>
            navigate(`/customer-history/${encodeURIComponent(event.target.value)}`)
          }
          className={`${inputClass} sm:max-w-md`}
        >
          <option value="" disabled>Select a customer</option>
          {customers.map((item) => (
            <option key={item.accountNumber} value={item.accountNumber}>
              {item.name} · {item.accountNumber}
            </option>
          ))}
        </select>

        {account && !customer && (
          <p className="mt-3 text-sm text-[#9B2C20]">Account {account} has not reported anything.</p>
        )}
        {customer && (
          <p className="mt-5 text-sm text-[#4F6270]">{[customer.phone, customer.address].filter(Boolean).join(", ")}</p>
        )}
      </section>

      {customer && (
        <ComplaintsTable
          key={customer.accountNumber}
          complaints={complaints.filter((c) => c.customerAccount === customer.accountNumber)}
          actionLabel="View"
          origin={{ from: path, label: "Customer History" }}
          emptyMessage="This customer has not reported anything."
        />
      )}
    </div>
  );
}

export default CustomerHistory;
