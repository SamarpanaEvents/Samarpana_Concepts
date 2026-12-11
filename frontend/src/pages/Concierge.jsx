import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Eyebrow } from "../components/Reveal";
import PasswordInput from "../components/PasswordInput";

export default function Concierge() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [leads, setLeads] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [inviting, setInviting] = useState("");

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    api.get("/concierge/leads").then((r) => setLeads(r.data.leads || [])).catch(() => {});
    api.get("/concierge/enquiries").then((r) => setEnquiries(r.data.enquiries || [])).catch(() => {});
  }, [isAdmin]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(email, password);
      if (u.role !== "admin") toast.error("This panel is for the concierge team only");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  const sendInvite = async (leadId, email) => {
    const approving = email !== undefined;
    setInviting(leadId);
    try {
      const action = approving ? "approve" : "resend-invite";
      const { data } = await api.post('/concierge/leads/' + leadId + '/' + action, approving ? { email } : undefined);
      if (approving) {
        setLeads((prev) => prev.map((lead) => lead.id === leadId
          ? { ...lead, status: "approved", email: data.email, needs_password_setup: true }
          : lead));
      }
      if (data.invite_sent) {
        toast.success("Setup link sent to " + data.email);
      } else {
        toast.error("No new setup link was sent. Check the email settings or retry in two minutes.");
      }
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setInviting("");
    }
  };

  if (!isAdmin) {
    return (
      <main className="pt-14 pb-24">
        <div className="mx-auto max-w-md px-5">
          <div className="text-center">
            <Eyebrow>Concierge panel</Eyebrow>
            <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight text-pine">Team sign in</h1>
            <p className="mt-3 text-sm text-sage">Approve vendor applications and watch every enquiry land.</p>
          </div>
          <form onSubmit={submit} data-testid="concierge-login-form" className="mt-9 space-y-4 rounded-3xl border border-gold/25 bg-white p-7 sm:p-8">
            <input type="email" required placeholder="Concierge email" data-testid="concierge-login-email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
            <PasswordInput autoComplete="current-password" required placeholder="Password" data-testid="concierge-login-password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
            <button type="submit" disabled={busy} data-testid="concierge-login-submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-pine px-6 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ShieldCheck className="h-4 w-4" /> Sign in</>}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-14 pb-24" data-testid="concierge-panel">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <Eyebrow>Concierge panel</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-pine">Good day, {user.name}</h1>

        <h2 className="mt-12 font-serif text-2xl font-semibold text-pine">Vendor applications</h2>
        <div className="mt-5 space-y-4">
          {leads.length === 0 && <p className="rounded-3xl border border-dashed border-gold/40 bg-sand/40 px-6 py-10 text-center text-sm text-sage">No applications yet.</p>}
          {leads.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-gold/25 bg-white p-5" data-testid={`lead-card-${l.id}`}>
              <div>
                <p className="font-serif text-lg font-semibold text-pine">{l.business_name}</p>
                <p className="mt-0.5 text-xs text-sage">{l.owner_name} · {l.phone} · {l.district || "—"} · {(l.categories || []).join(", ") || "no category"}</p>
                <p className="mt-0.5 text-[11px] text-sage/80">{l.email || "no email"} · {l.id}</p>
              </div>
              {l.status === "approved" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 rounded-full bg-fern/10 px-4 py-2 text-xs font-semibold text-fern">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                  </span>
                  {l.needs_password_setup && (
                    <button type="button" disabled={Boolean(inviting)} onClick={() => sendInvite(l.id)}
                      className="rounded-full border border-gold/30 px-4 py-2 text-xs font-semibold text-pine disabled:opacity-60">
                      {inviting === l.id ? "Sending…" : "Resend setup link"}
                    </button>
                  )}
                </div>
              ) : (
                <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => {
                  event.preventDefault();
                  sendInvite(l.id, new FormData(event.currentTarget).get("email"));
                }}>
                  <input type="email" name="email" aria-label="Vendor sign-in email" placeholder="Vendor sign-in email"
                    defaultValue={l.email || ""} required className="rounded-xl border border-gold/30 px-3 py-2 text-sm" />
                  <button data-testid={'lead-approve-' + l.id} disabled={Boolean(inviting)}
                    className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-ink disabled:opacity-60">
                    {inviting === l.id ? "Sending…" : "Approve and send setup link"}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>

        <h2 className="mt-14 font-serif text-2xl font-semibold text-pine">Latest enquiries</h2>
        <div className="mt-5 space-y-3">
          {enquiries.length === 0 && <p className="rounded-3xl border border-dashed border-gold/40 bg-sand/40 px-6 py-10 text-center text-sm text-sage">No enquiries yet.</p>}
          {enquiries.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-white px-5 py-4" data-testid={`concierge-enquiry-${e.id}`}>
              <div>
                <p className="text-sm font-semibold text-body">{e.name} · <span className="text-sage">{e.phone}</span></p>
                <p className="mt-0.5 text-xs text-sage">{e.id} · {(e.items || []).length} item(s) · {e.district || "—"} · {(e.created_at || "").slice(0, 10)}</p>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-golddeep">{e.status}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
