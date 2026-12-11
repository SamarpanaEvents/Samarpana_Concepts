import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { api, formatApiError } from "../lib/api";
import PasswordInput from "./PasswordInput";

const fieldClass = "w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold";

export default function PasswordRecovery({ initialEmail = "", token, vendorSetup = false }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const resetting = Boolean(token);
  const title = vendorSetup ? (resetting ? "Set your vendor password" : "Set up your vendor account") : resetting ? "Choose a new password" : "Forgot password?";

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (resetting && password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      if (resetting) {
        const { data } = await api.post("/auth/reset-password", { token, password });
        setUser(null);
        toast.success("Password updated. Sign in with your new password.");
        navigate("/login", { replace: true, state: { email: data.email } });
      } else {
        const { data } = await api.post("/auth/forgot-password", { email, vendor_setup: vendorSetup });
        setMessage(data.message);
      }
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="px-5 pb-24 pt-14">
      <section className="mx-auto max-w-md rounded-3xl border border-gold/25 bg-white p-7 sm:p-8">
        <h1 className="font-serif text-3xl font-medium text-pine">{title}</h1>
        {!resetting && !message && (
          <p className="mt-2 text-sm text-sage">{"Enter your email to receive a " + (vendorSetup ? "vendor setup link after approval." : "password reset link.")}</p>
        )}
        {message ? (
          <p role="status" className="mt-5 text-sm text-pine">{message}</p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            {resetting ? (
              <>
                <PasswordInput aria-label="New password" placeholder="New password"
                  autoComplete="new-password" minLength={8} maxLength={72} required
                  value={password} onChange={(e) => setPassword(e.target.value)} className={fieldClass} />
                <PasswordInput aria-label="Confirm new password" placeholder="Confirm new password"
                  autoComplete="new-password" minLength={8} maxLength={72} required
                  value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className={fieldClass} />
              </>
            ) : (
              <input aria-label="Email" placeholder="Email" type="email" autoComplete="email" required
                value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
            )}
            {error && <p role="alert" className="text-sm text-verm">{error}</p>}
            <button type="submit" disabled={busy}
              className="w-full rounded-full bg-pine px-6 py-4 text-sm font-bold text-ivory hover:bg-ink disabled:opacity-60">
              {busy ? "Please wait…" : resetting ? (vendorSetup ? "Set password" : "Reset password") : (vendorSetup ? "Send setup link" : "Send reset link")}
            </button>
          </form>
        )}
        <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-golddeep">
          <Link to="/login" replace>Back to sign in</Link>
          {resetting && <Link to={vendorSetup ? "/register?setup=1" : "/login?forgot=1"} replace>Request a new link</Link>}
        </div>
      </section>
    </main>
  );
}
