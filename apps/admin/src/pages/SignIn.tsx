import { useState, type FormEvent } from "react";

import Card from "../components/Card";
import { messageOf } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function SignIn() {
  const { signIn } = useAuth();
  const [staffId, setStaffId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    await signIn(staffId.trim(), password).catch((problem: unknown) => {
      setError(messageOf(problem));
      setBusy(false);
    });
  };

  return (
    <Card title="Water applications" intro="Sign in with the same staff ID and password you use for the complaint portal.">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="staff-id" className="label">Staff ID or email</label>
          <input id="staff-id" required autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} value={staffId} onChange={(e) => setStaffId(e.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" required type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
        </div>
        <label className="flex items-center gap-2 text-sm text-dim">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-4 w-4 accent-teal" />
          Show password
        </label>
        {error && <p role="alert" className="text-sm font-medium text-[#9b2c20]">{error}</p>}
        <button type="submit" disabled={busy} className="button button-main w-full">Sign in</button>
        <p className="text-sm text-dim">Forgot your password? A system administrator can give you a new one.</p>
      </form>
    </Card>
  );
}
