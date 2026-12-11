import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { formatApiError } from "../lib/api";
import { useAuth, roleHome } from "../context/AuthContext";
import GoogleSignIn from "../components/GoogleSignIn";
import PasswordRecovery from "../components/PasswordRecovery";
import PasswordInput from "../components/PasswordInput";
import { Eyebrow } from "../components/Reveal";

export default function Login() {
  const { hash, state } = useLocation();
  const [email, setEmail] = useState(state?.email || "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const [search] = useSearchParams();
  const googleError = search.get("google_error");
  const resetToken = new URLSearchParams(hash.slice(1)).get("reset");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}`);
      navigate(roleHome(user), { replace: true });
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  if (resetToken || search.get("forgot") === "1") {
    return <PasswordRecovery key={resetToken || "forgot"} initialEmail={email} token={resetToken} />;
  }

  return (
    <main className="pt-14 pb-24">
      <div className="mx-auto max-w-md px-5">
        <div className="text-center">
          <Eyebrow>Sign in</Eyebrow>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-pine">Welcome back</h1>
          <p className="mt-3 text-sm text-sage">Sign in to manage your shortlist, basket or vendor dashboard.</p>
        </div>

        <form onSubmit={submit} data-testid="login-form" className="mt-9 space-y-4 rounded-3xl border border-gold/25 bg-white p-7 sm:p-8">
          <input type="email" required placeholder="Email" data-testid="login-email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
          <PasswordInput autoComplete="current-password" required placeholder="Password" data-testid="login-password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
          <div className="text-right">
            <Link to="/login?forgot=1" data-testid="login-forgot-password-link"
              className="text-sm font-semibold text-golddeep hover:underline">Forgot password?</Link>
          </div>
          <button type="submit" disabled={busy} data-testid="login-submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-pine px-6 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
          </button>
        </form>

        <GoogleSignIn />
        {googleError && (
          <p role="alert" className="mt-3 text-sm text-verm">
            {googleError === "existing"
              ? "This email already has an account. Sign in using your existing method."
              : "Google sign-in could not be completed. Try again."}
          </p>
        )}

        <p className="mt-8 text-center text-sm text-sage">
          New to Samarpana? <Link to="/join" data-testid="login-to-join-link" className="font-bold text-golddeep hover:text-gold">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
