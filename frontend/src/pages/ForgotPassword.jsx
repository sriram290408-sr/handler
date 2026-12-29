import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthCard, { authButton, authField } from "../components/AuthCard";
import { changePassword, forgotPassword, verifyResetCode } from "../services/api";
import { startAdminSession } from "../services/session";

const label = "block text-sm font-medium text-gray-700";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState("email"); // email, code, password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (e) => {
    e.preventDefault();
    run(async () => {
      await forgotPassword(email);
      setStep("code");
    });
  };

  const checkCode = (e) => {
    e.preventDefault();
    run(async () => {
      setSession(await verifyResetCode(email, code));
      setStep("password");
    });
  };

  const enter = (data) => {
    startAdminSession(data);
    navigate("/dashboard");
  };

  const save = (e) => {
    e.preventDefault();
    if (password !== again) {
      setError("The two passwords are not the same");
      return;
    }
    run(async () => enter(await changePassword(password, session.access_token)));
  };

  if (step === "email") {
    return (
      <AuthCard title="Forgot password" text="Enter your admin email. We will send a login code to it." error={error}>
        <form onSubmit={sendCode} className="space-y-4">
          <label className={label}>
            Email address
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={authField} />
          </label>
          <button disabled={busy} className={authButton}>{busy ? "Sending..." : "Send code"}</button>
        </form>
      </AuthCard>
    );
  }

  if (step === "code") {
    return (
      <AuthCard title="Enter the code" text={`If ${email} has an admin account, a 6-digit code has been sent to it. Check spam too.`} error={error}>
        <form onSubmit={checkCode} className="space-y-4">
          <label className={label}>
            Code
            <input inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className={authField} />
          </label>
          <button disabled={busy} className={authButton}>{busy ? "Checking..." : "Log in"}</button>
          <button type="button" onClick={() => { setStep("email"); setCode(""); setError(""); }} className="w-full font-semibold text-gray-600">
            Use a different email or send again
          </button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set your password" text="Choose a new password, or keep your current one." error={error}>
      <form onSubmit={save} className="space-y-4">
        <label className={label}>
          New password (8 characters or more)
          <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authField} />
        </label>
        <label className={label}>
          New password again
          <input type="password" required autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={authField} />
        </label>
        <button disabled={busy} className={authButton}>{busy ? "Saving..." : "Change password"}</button>
        <button type="button" onClick={() => enter(session)} className="w-full rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50">
          Keep my current password
        </button>
      </form>
    </AuthCard>
  );
}
