import { useState, type FormEvent } from "react";

import Card from "../components/Card";
import { messageOf } from "../lib/api";
import { useAuth } from "../lib/auth";

/** After signing in with a temporary password. */
export default function NewPassword() {
  const { user, changePassword, signOut } = useAuth();
  const [values, setValues] = useState({ current: "", next: "", again: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (values.next !== values.again) return setError("The two new passwords are not the same.");
    setBusy(true);
    setError("");
    await changePassword(values.current, values.next).catch((problem: unknown) => {
      setError(messageOf(problem));
      setBusy(false);
    });
  };
  const field = (name: keyof typeof values, label: string, autoComplete: string) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} type="password" required autoComplete={autoComplete} value={values[name]} onChange={(e) => setValues({ ...values, [name]: e.target.value })} className="input" />
    </div>
  );

  return (
    <Card title={`Welcome, ${user?.name.split(" ")[0]}`} intro="Choose your own password before you start. Use at least 10 characters, without your name or staff ID.">
      <form onSubmit={submit} className="space-y-5">
        {field("current", "Temporary password", "current-password")}
        {field("next", "New password", "new-password")}
        {field("again", "New password again", "new-password")}
        {error && <p role="alert" className="text-sm font-medium text-[#9b2c20]">{error}</p>}
        <button type="submit" disabled={busy} className="button button-main w-full">Save and continue</button>
        <button type="button" onClick={() => void signOut()} className="link text-sm">Sign out</button>
      </form>
    </Card>
  );
}
