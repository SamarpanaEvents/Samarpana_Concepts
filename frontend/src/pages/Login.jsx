import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { api, formatApiError } from "../lib/api";
import { useAuth, roleHome } from "../context/AuthContext";
import { Eyebrow } from "../components/Reveal";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { login, googleAuth } = useAuth();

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
          <input type="password" required placeholder="Password" data-testid="login-password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
          <button type="submit" disabled={busy} data-testid="login-submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-pine px-6 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
          </button>
        </form>

        <div className="my-6 flex items-center gap-4">
          <span className="h-px flex-1 bg-gold/25" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-sage">or</span>
          <span className="h-px flex-1 bg-gold/25" />
        </div>

        <button onClick={googleAuth} data-testid="google-login-btn"
          className="flex w-full items-center justify-center gap-3 rounded-full border border-pine/25 bg-white px-6 py-4 text-sm font-bold text-pine hover:border-gold transition-colors duration-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>
          Continue with Google
        </button>

        <p className="mt-8 text-center text-sm text-sage">
          New to Samarpana? <Link to="/join" data-testid="login-to-join-link" className="font-bold text-golddeep hover:text-gold">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
