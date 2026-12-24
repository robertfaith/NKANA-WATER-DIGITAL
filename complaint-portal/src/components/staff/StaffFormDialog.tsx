import { useState, type FormEvent, type ReactNode } from "react";
import { IoAlertCircleOutline } from "react-icons/io5";

import { departmentOptions } from "../../data/staffOptions";
import type { StaffInput } from "../../data/staffStore";
import type { Department, Staff } from "../../types/complaints";
import Modal from "./Modal";

interface StaffFormDialogProps {
  mode: "add" | "edit";
  initial?: Staff;
  /** Every other staff member, used to catch duplicate emails. */
  others: Staff[];
  onSubmit: (input: StaffInput) => void;
  onClose: () => void;
}

type Errors = Partial<Record<"name" | "role" | "department" | "email", string>>;

const control = (hasError: boolean) =>
  `h-12 w-full rounded-lg border bg-white px-4 text-sm text-[#18384D] outline-none transition placeholder:text-[#7F8E99] focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15 ${
    hasError ? "border-[#C0392B]" : "border-[#C9D6DE]"
  }`;

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[#263F51]">
        {label}
        <span className="ml-0.5 text-[#C0392B]" aria-hidden="true">
          *
        </span>
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-xs text-[#9B2C20]">
          <IoAlertCircleOutline size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

function StaffFormDialog({ mode, initial, others, onSubmit, onClose }: StaffFormDialogProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [role, setRole] = useState(initial?.role ?? "");
  const [department, setDepartment] = useState<Department | "">(initial?.department ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const found: Errors = {};
    const cleanEmail = email.trim();

    if (!name.trim()) found.name = "Enter the staff member's full name.";
    if (!role.trim()) found.role = "Enter their job title.";
    if (!department) found.department = "Choose a department.";

    if (!cleanEmail) {
      found.email = "Enter an email address.";
    } else if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      found.email = "Enter a valid email address.";
    } else if (
      others.some((member) => member.email?.toLowerCase() === cleanEmail.toLowerCase())
    ) {
      found.email = "Another staff member already uses this email.";
    }

    setErrors(found);

    const first = (["name", "role", "department", "email"] as const).find((key) => found[key]);
    if (first) {
      document.getElementById(`staff-${first}`)?.focus();
      return;
    }

    onSubmit({
      name: name.trim(),
      role: role.trim(),
      department: department as Department,
      email: cleanEmail,
    });
  };

  return (
    <Modal title={mode === "add" ? "Add staff member" : "Edit staff member"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-5 px-6 py-6">
          <Field id="staff-name" label="Full name" error={errors.name}>
            <input
              id="staff-name"
              data-autofocus
              type="text"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "staff-name-error" : undefined}
              className={control(!!errors.name)}
            />
          </Field>

          <Field id="staff-role" label="Job title" error={errors.role}>
            <input
              id="staff-role"
              type="text"
              autoComplete="off"
              placeholder="e.g. Field Technician"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              aria-invalid={errors.role ? true : undefined}
              aria-describedby={errors.role ? "staff-role-error" : undefined}
              className={control(!!errors.role)}
            />
          </Field>

          <Field id="staff-department" label="Department" error={errors.department}>
            <select
              id="staff-department"
              value={department}
              onChange={(event) => setDepartment(event.target.value as Department | "")}
              aria-invalid={errors.department ? true : undefined}
              aria-describedby={errors.department ? "staff-department-error" : undefined}
              className={control(!!errors.department)}
            >
              <option value="">Select a department</option>
              {departmentOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field id="staff-email" label="Email address" error={errors.email}>
            <input
              id="staff-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "staff-email-error" : undefined}
              className={control(!!errors.email)}
            />
          </Field>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-[#E4EBF0] px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-lg border border-[#C9D6DE] bg-white px-6 text-sm font-semibold text-[#263F51] hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/20"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-11 rounded-lg bg-[#087E9A] px-6 text-sm font-bold text-white hover:bg-[#066780] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/30"
          >
            {mode === "add" ? "Add staff member" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default StaffFormDialog;
