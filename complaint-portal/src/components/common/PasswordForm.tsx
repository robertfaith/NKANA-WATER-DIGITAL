import { useState, type FormEvent } from "react";

import { useAuth } from "../../context/AuthContext";
import { inputClass, labelClass, primaryButton } from "./styles";

interface PasswordFormProps {
  currentLabel: string;
  submitLabel: string;
  onDone?: () => void;
}

function PasswordForm({ currentLabel, submitLabel, onDone }: PasswordFormProps) {
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (next.length < 10) return setError("Use at least 10 characters.");
    if (next !== again) return setError("The two new passwords are not the same.");
    setBusy(true);
    setError("");
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setAgain("");
      onDone?.();
    } catch (problem) {
      setError(problem instanceof TypeError ? "Could not reach the server. Try again." : problem instanceof Error ? problem.message : "Try again.");
    }
    setBusy(false);
  };

  const field = (id: string, label: string, value: string, set: (value: string) => void, autoComplete: string) => (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input
        id={id}
        type={show ? "text" : "password"}
        required
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => {
          set(event.target.value);
          setError("");
        }}
        className={inputClass}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-5 text-left">
      {field("current-password", currentLabel, current, setCurrent, "current-password")}
      {field("new-password", "New password", next, setNext, "new-password")}
      {field("new-password-again", "New password again", again, setAgain, "new-password")}
      <p className="text-sm leading-6 text-[#5F6F7B]">
        Use at least 10 characters. Three or four words that do not belong together are easy to remember and hard to guess.
        Do not use your name or staff ID.
      </p>
      <label className="flex items-center gap-2 text-sm text-[#4F6270]">
        <input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} className="h-4 w-4 accent-[#087E9A]" />
        Show passwords
      </label>
      {error && <p role="alert" className="text-sm font-medium text-[#9B2C20]">{error}</p>}
      <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>{submitLabel}</button>
    </form>
  );
}

export default PasswordForm;
