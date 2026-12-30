import { useCallback, useEffect, useState } from "react";

import { card, primaryButton, secondaryButton } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { showProblem } from "../../data/problemStore";
import { syncAll } from "../../data/sync";
import { apiRequest } from "../../services/api";
import { formatDateTime } from "../../utils/formatDateTime";

import bannerImage from "../../assets/slide45.jfif";

interface AccessRequest {
  id: string;
  role: "owner" | "tenant";
  phone: string;
  createdAt: string;
  accountNumber: string;
  customerName: string;
  address: string;
  currentOwnerPhone?: string;
}

/** Customers asking to open an account in the mobile app with a number the company does not know yet. */
export default function AccessRequests() {
  const [requests, setRequests] = useState<AccessRequest[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => apiRequest<AccessRequest[]>("/access-requests").then(setRequests).catch((error: unknown) => {
      setRequests([]);
      showProblem(error);
    }),
    []
  );
  useEffect(() => void load(), [load]);

  const decide = async (request: AccessRequest, approve: boolean) => {
    const question = approve
      ? `Did you check that ${request.phone} really belongs to ${request.customerName}?`
      : `Refuse ${request.phone}? This number will not be able to open the account.`;
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      await apiRequest(`/access-requests/${request.id}`, { method: "POST", body: JSON.stringify({ approve }) });
    } catch (error) {
      showProblem(error);
    }
    await Promise.all([load(), syncAll()]);
    setBusy(false);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="App Access Requests" subtitle="Check who is asking before you let them open an account" image={bannerImage} />
      {requests?.length === 0 && <section className={`text-center text-sm text-[#5F6F7B] ${card}`}>Nobody is waiting for an answer.</section>}
      <ul className="grid gap-5 xl:grid-cols-2">
        {requests?.map((request) => (
          <li key={request.id} className={card}>
            <h2 className="text-lg font-semibold text-[#102F46]">{request.customerName}</h2>
            <p className="text-sm text-[#5F6F7B]">Account {request.accountNumber}, {request.address || "no address recorded"}</p>
            <p className="mt-4 text-sm leading-6 text-[#4F6270]">
              <strong className="text-[#102F46]">{request.phone}</strong> asked to open this account as the{" "}
              {request.role === "owner" ? "owner" : "tenant"} on {formatDateTime(request.createdAt)}.
              {request.role === "owner" && request.currentOwnerPhone &&
                ` Approving replaces the current number, ${request.currentOwnerPhone}, which will be signed out.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" disabled={busy} className={primaryButton} onClick={() => decide(request, true)}>Approve</button>
              <button type="button" disabled={busy} className={secondaryButton} onClick={() => decide(request, false)}>Refuse</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-5 text-[#5F6F7B]">
        Ask for proof first, such as an ID with the same name or a recent bill. Knowing an account number is not proof.
      </p>
    </div>
  );
}
