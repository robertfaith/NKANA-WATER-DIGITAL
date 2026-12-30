import { useState, type FormEvent } from "react";

import { roleLabels, sidebarConfig, type UserRole } from "../../config/sidebarConfig";
import { settingsStore } from "../../data/settingsStore";
import type { Staff } from "../../types/complaints";
import { inputClass, labelClass, primaryButton, secondaryButton } from "../common/styles";
import Modal from "./Modal";

interface RoleDialogProps {
  member: Staff;
  /** Answers true when it was saved. */
  onSave: (role: UserRole, branch: string | null) => Promise<boolean>;
  onClose: () => void;
}

/** Only system administrators see this. The server checks it again. */
function RoleDialog({ member, onSave, onClose }: RoleDialogProps) {
  const { branches } = settingsStore.use();
  const current = member.loginRole;
  const [role, setRole] = useState<UserRole>(current ?? "CUSTOMER_SERVICE");
  const [branch, setBranch] = useState(member.branch ?? "");
  const [busy, setBusy] = useState(false);

  const needsBranch = role === "BRANCH_MANAGER" && branch === "";
  const unchanged = role === current && branch === (member.branch ?? "");
  const screens = sidebarConfig[role].flatMap((section) => section.items.map((item) => item.label));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (needsBranch || unchanged) return;
    setBusy(true);
    if (!(await onSave(role, branch || null))) setBusy(false);
  };

  return (
    <Modal title={`Role for ${member.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="space-y-5 px-6 py-6">
          <div>
            <label htmlFor="member-role" className={labelClass}>Role</label>
            <select id="member-role" data-autofocus value={role} onChange={(event) => setRole(event.target.value as UserRole)} className={inputClass}>
              {(Object.keys(sidebarConfig) as UserRole[]).map((name) => (
                <option key={name} value={name}>{roleLabels[name]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="member-branch" className={labelClass}>Branch</label>
            <select id="member-branch" value={branch} onChange={(event) => setBranch(event.target.value)} className={inputClass}>
              <option value="">No branch</option>
              {branches.map((name) => <option key={name}>{name}</option>)}
            </select>
            {needsBranch && <p className="mt-2 text-sm text-[#9B2C20]">Choose the branch this person manages.</p>}
          </div>
          <div className="rounded-xl bg-[#F3F8FC] p-4 text-sm leading-6 text-[#4F6270]">
            <p className="font-semibold text-[#102F46]">What a {roleLabels[role]} can open</p>
            <p className="mt-1">{screens.join(", ")}</p>
          </div>
          {role === "SYSTEM_ADMIN" && current !== "SYSTEM_ADMIN" && (
            <p className="rounded-xl bg-[#FCF1DC] p-4 text-sm font-medium text-[#8A5A00]">
              A system administrator can change everyone's role and all settings. Give this to very few people.
            </p>
          )}
          <p className="text-sm text-[#5F6F7B]">
            {member.canSignIn
              ? `${member.name} will be signed out and gets the new role at the next sign-in.`
              : `${member.name} does not have a login yet. The role is kept for when they get one.`}
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-[#E4EBF0] px-6 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={secondaryButton}>Cancel</button>
          <button type="submit" disabled={busy || needsBranch || unchanged} className={primaryButton}>Save role</button>
        </div>
      </form>
    </Modal>
  );
}

export default RoleDialog;
