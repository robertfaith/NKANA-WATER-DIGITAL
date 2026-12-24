import { Link } from "react-router-dom";

import type { Staff } from "../../types/complaints";
import Modal from "./Modal";

interface ConfirmDeactivateDialogProps {
  member: Staff;
  activeComplaints: number;
  onConfirm: () => void;
  onClose: () => void;
}

function ConfirmDeactivateDialog({
  member,
  activeComplaints,
  onConfirm,
  onClose,
}: ConfirmDeactivateDialogProps) {
  return (
    <Modal title={`Deactivate ${member.name}?`} onClose={onClose}>
      <div className="space-y-4 px-6 py-6 text-sm leading-6 text-[#263F51]">
        <p>
          They will no longer appear as an option when assigning complaints. You can
          reactivate them at any time.
        </p>

        {activeComplaints > 0 && (
          <p className="rounded-lg border border-[#F5D9B8] bg-[#FEF6EC] px-4 py-3 text-[#8A3F05]">
            {member.name} still has <strong>{activeComplaints}</strong> active{" "}
            {activeComplaints === 1 ? "complaint" : "complaints"}. They stay assigned to
            this person until you reassign them from the{" "}
            <Link to="/complaints" className="font-semibold underline">
              complaints list
            </Link>
            .
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-[#E4EBF0] px-6 py-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          className="h-11 rounded-lg border border-[#C9D6DE] bg-white px-6 text-sm font-semibold text-[#263F51] hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/20"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-11 rounded-lg bg-[#C0392B] px-6 text-sm font-bold text-white hover:bg-[#9B2C20] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C0392B]/30"
        >
          Deactivate
        </button>
      </div>
    </Modal>
  );
}

export default ConfirmDeactivateDialog;
