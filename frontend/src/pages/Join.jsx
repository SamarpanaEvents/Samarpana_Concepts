import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { formatApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import GoogleSignIn from "../components/GoogleSignIn";
import PasswordInput from "../components/PasswordInput";
import { Eyebrow } from "../components/Reveal";

export default function Join() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(form);
      toast.success("Welcome to Samarpana — your shortlist awaits");
      navigate("/", { replace: true });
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
          <Eyebrow>Create account</Eyebrow>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-pine">Join the celebration</h1>
          <p className="mt-3 text-sm text-sage">Save favourite vendors, keep your enquiry basket, plan at your pace.</p>
        </div>

        <form onSubmit={submit} data-testid="register-form" className="mt-9 space-y-4 rounded-3xl border border-gold/25 bg-white p-7 sm:p-8">
          <input required placeholder="Your name" data-testid="register-name" value={form.name} onChange={set("name")}
            className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
          <input type="email" required placeholder="Email" data-testid="register-email" value={form.email} onChange={set("email")}
            className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
          <PasswordInput autoComplete="new-password" required minLength={8} placeholder="Password (min 8 characters)" data-testid="register-password" value={form.password} onChange={set("password")}
            className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
          <button type="submit" disabled={busy} data-testid="register-submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-verm px-6 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-[#a82222] transition-colors disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
          </button>
        </form>

        <GoogleSignIn />

        <p className="mt-8 text-center text-sm text-sage">
          Already have an account? <Link to="/login" data-testid="join-to-login-link" className="font-bold text-golddeep hover:text-gold">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
