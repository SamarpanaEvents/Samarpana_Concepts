import CondolenceFields from "../components/CondolenceFields";
import VendorModes from "../components/VendorModes";
import { loadCelebrationCategories } from "../lib/celebrationCategories";
import { selectedVendorCategories } from "../lib/condolence";
import { CITIES } from "../lib/locations";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2 } from "lucide-react";
import { api } from "../lib/api";
import { Reveal, Eyebrow } from "../components/Reveal";

export default function VendorRegister() {
  const [cats, setCats] = useState(null);
  const [form, setForm] = useState({ business_name: "", owner_name: "", phone: "", email: "", district: CITIES[0], message: "" });
  const [traditions, setTraditions] = useState("");
  const [picked, setPicked] = useState([]);
  const [modes, setModes] = useState({ celebrations: false, condolence: false });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    loadCelebrationCategories().then(setCats);
    window.scrollTo(0, 0);
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggleCat = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = async (e) => {
    e.preventDefault();
    let categories;
    try {
      categories = selectedVendorCategories(picked, modes, traditions);
    } catch (error) {
      toast.error(error.message);
      return;
    }
    setSending(true);
    try {
      const res = await api.post("/vendor-leads", { ...form, categories });
      setDone(res.data);
      toast.success("Application received — welcome aboard!");
    } catch {
      toast.error("Could not submit. Check the required fields and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="pt-14 pb-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <Reveal className="text-center">
          <Eyebrow>For vendors</Eyebrow>
          <h1 className="mt-3 font-serif text-4xl sm:text-6xl font-medium tracking-tight text-pine text-balance">
            List your business <em className="italic text-golddeep">free</em>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-sage">
            Support families across Karnataka with celebrations, funerals and remembrance services.
            Our concierge sends you qualified enquiries — no listing fee, no hidden commission.
          </p>
        </Reveal>

        {done ? (
          <div className="mt-12 rounded-3xl border border-gold/25 bg-white p-12 text-center" data-testid="vendor-lead-success">
            <CheckCircle2 className="mx-auto h-16 w-16 text-fern" strokeWidth={1.2} />
            <h2 className="mt-4 font-serif text-3xl font-semibold text-pine">Application received</h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sage">
              Reference <span className="font-mono text-golddeep">{done.id}</span>. Our onboarding team will
              call you within one working day to verify your details and set up your profile.
            </p>
          </div>
        ) : (
          <Reveal delay={0.1}>
            <form onSubmit={submit} className="mt-12 rounded-3xl border border-gold/25 bg-white p-7 sm:p-10 space-y-4" data-testid="vendor-lead-form">
              <div className="grid gap-4 sm:grid-cols-2">
                <input required placeholder="Business name" value={form.business_name} onChange={set("business_name")} data-testid="vendor-lead-business-name"
                  className="rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
                <input required placeholder="Owner name" value={form.owner_name} onChange={set("owner_name")} data-testid="vendor-lead-owner-name"
                  className="rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <input required placeholder="Phone / WhatsApp" value={form.phone} onChange={set("phone")} data-testid="vendor-lead-phone"
                  className="rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
                <input type="email" placeholder="Email (optional)" value={form.email} onChange={set("email")}
                  className="rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
              </div>
              <select value={form.district} onChange={set("district")} data-testid="vendor-lead-district"
                className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold">
                {CITIES.map((d) => <option key={d}>{d}</option>)}
              </select>
              <VendorModes modes={modes} setModes={setModes} />
              {modes.celebrations && <div>
                <p className="text-xs font-bold uppercase tracking-widest text-sage">Celebrations categories</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!cats && <p role="status" className="text-sm text-sage">Loading categories…</p>}
                  {cats?.map((c) => (
                    <button key={c.id} type="button" data-testid={`vendor-lead-category-${c.id}`} onClick={() => toggleCat(c.id)}
                      className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-300 ${picked.includes(c.id) ? "border-pine bg-pine text-ivory" : "border-gold/30 bg-ivory text-pine hover:border-gold"}`}>
                      {c.title}
                    </button>
                  ))}
                </div>
              </div>}
              {modes.condolence && <CondolenceFields categories={picked} toggle={toggleCat} traditions={traditions} setTraditions={setTraditions} />}
              <textarea placeholder="Tell us about your work (optional)" rows={3} value={form.message} onChange={set("message")}
                className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3.5 text-sm outline-none focus:border-gold" />
              <button type="submit" disabled={sending} data-testid="vendor-lead-form-submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-pine px-8 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors duration-300 disabled:opacity-60">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Register as a vendor"}
              </button>
            </form>
          </Reveal>
        )}
      </div>
    </main>
  );
}
