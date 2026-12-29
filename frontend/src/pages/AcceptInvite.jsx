import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthCard, { authButton, authField } from "../components/AuthCard";
import { acceptInvite } from "../services/api";
import { startAdminSession } from "../services/session";

export default function AcceptInvite() {
  const navigate = useNavigate();
  const token = useLocation().hash.slice(1);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState(token ? "" : "Open this page from the link in your invitation email.");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== again) {
      setError("The two passwords are not the same");
      return;
    }
    setBusy(true);
    setError("");
    try {
      startAdminSession(await acceptInvite(token, password));
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Join Handler" text="Choose a password. You will log in with your email and this password." error={error}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium text-gray-700">
          Password (8 characters or more)
          <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authField} />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Password again
          <input type="password" required autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={authField} />
        </label>
        <button disabled={busy || !token} className={authButton}>{busy ? "Creating..." : "Create my account"}</button>
      </form>
    </AuthCard>
  );
}
