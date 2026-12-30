import { useState, type FormEvent } from "react";

import { createLogin, type NewLogin } from "../../data/staffStore";
import { roleLabels } from "../../config/sidebarConfig";
import type { Staff } from "../../types/complaints";
import { inputClass, labelClass, primaryButton, secondaryButton } from "../common/styles";
import Modal from "./Modal";

/** Creates a login, or a new temporary password for someone who forgot theirs. */
function LoginDialog({ member, onClose }: { member: Staff; onClose: () => void }) {
  // The list refreshes behind this dialog, so remember how it started
  const [reset] = useState(member.canSignIn === true);
  const [staffId, setStaffId] = useState("");
  const [busy, setBusy] = useState(false);
  const [login, setLogin] = useState<NewLogin | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setLogin(await createLogin(member.id, staffId.trim() || undefined));
    setBusy(false);
  };

  if (login) {
    return (
      <Modal title={`Login for ${member.name}`} onClose={onClose}>
        <div className="space-y-5 px-6 py-6">
          <dl className="space-y-4 rounded-xl bg-[#F3F8FC] p-5">
            <div>
              <dt className="text-sm text-[#5F6F7B]">Staff ID</dt>
              <dd className="font-display select-all text-xl font-bold text-[#102F46]">{login.staff.staffId}</dd>
            </div>
            <div>
              <dt className="text-sm text-[#5F6F7B]">Temporary password</dt>
              <dd className="font-display select-all text-2xl font-extrabold tracking-wide text-[#0B3B9C]">{login.password}</dd>
            </div>
          </dl>
          <p className="rounded-xl bg-[#FCF1DC] p-4 text-sm font-medium leading-6 text-[#8A5A00]">
            Write it down now. It is shown only once. Give it to {member.name} in person or by phone, not in a group chat.
          </p>
          <p className="text-sm leading-6 text-[#5F6F7B]">
            It works for {login.days} days. {member.name} has to choose a new password at the first sign-in, so nobody else will know it.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-[#E4EBF0] px-6 py-4 sm:flex-row sm:justify-end">
          {/* Copying is only allowed by browsers on secure addresses */}
          {navigator.clipboard && (
            <button
              type="button"
              className={secondaryButton}
              onClick={() =>
                void navigator.clipboard
                  .writeText(`Staff ID: ${login.staff.staffId}\nTemporary password: ${login.password}`)
                  .then(() => setCopied(true), () => undefined)
              }
            >
              {copied ? "Copied" : "Copy both"}
            </button>
          )}
          <button type="button" className={primaryButton} onClick={onClose}>I have saved it</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={reset ? `Reset password for ${member.name}?` : `Create a login for ${member.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="space-y-5 px-6 py-6 text-sm leading-6 text-[#4F6270]">
          {reset ? (
            <p>
              The current password of {member.staffId} stops working and {member.name} is signed out. You get a new temporary
              password to give them.
            </p>
          ) : (
            <>
              <p>
                {member.name} will sign in as <strong className="text-[#102F46]">{member.loginRole ? roleLabels[member.loginRole] : "staff"}</strong>
                {member.branch && `, ${member.branch}`}. If that is wrong, change the role first.
              </p>
              <div>
                <label htmlFor="new-staff-id" className={labelClass}>Staff ID, if they already have one</label>
                <input
                  id="new-staff-id"
                  data-autofocus
                  value={staffId}
                  maxLength={20}
                  autoComplete="off"
                  onChange={(event) => setStaffId(event.target.value.toUpperCase())}
                  placeholder="Leave empty to get the next number"
                  className={inputClass}
                />
              </div>
            </>
          )}
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-[#E4EBF0] px-6 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={secondaryButton}>Cancel</button>
          <button type="submit" disabled={busy} className={primaryButton}>{reset ? "Reset password" : "Create login"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default LoginDialog;
