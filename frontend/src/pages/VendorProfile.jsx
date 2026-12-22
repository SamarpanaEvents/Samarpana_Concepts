import { useEffect, useState } from "react";
import { Link, useParams, useMatch, useSearchParams } from "react-router-dom";
import { getCondolenceExample } from "../lib/condolenceExamples";
import { categoryName, isService, isTradition } from "../lib/condolence";
import { toast } from "sonner";
import { BadgeCheck, CalendarDays, CheckCircle2, Loader2, MapPin, ShoppingBag, Star, XCircle } from "lucide-react";
import { api, formatApiError, inr } from "../lib/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { Reveal, Eyebrow } from "../components/Reveal";

export default function VendorProfile() {
  const condolence = useMatch("/condolence/vendor/:id");
  const { id } = useParams();
  const [params] = useSearchParams();
  const demo = Boolean(condolence) && params.get("demo") === "1";
  const [vendor, setVendor] = useState(null);
  const [missing, setMissing] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", event_date: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [offer, setOffer] = useState("");
  const [sent, setSent] = useState(false);
  const { addItem, setOpen } = useCart();
  const { user } = useAuth();

  const [blockedDates, setBlockedDates] = useState([]);

  useEffect(() => {
    setVendor(null); setMissing(false); setSent(false); setOffer(""); setBlockedDates([]);
    setForm({ name: "", phone: "", event_date: "", notes: "" });
    if (demo) {
      const example = getCondolenceExample(id);
      setVendor(example);
      setMissing(!example);
      return;
    }
    const controller = new AbortController();
    const options = { signal: controller.signal };
    api.get(`/vendors/${id}`, options).then((r) => setVendor(r.data)).catch(() => {
      if (!controller.signal.aborted) setMissing(true);
    });
    api.get(`/vendors/${id}/availability`, options).then((r) => setBlockedDates(r.data.blocked_dates || [])).catch(() => {});
    return () => controller.abort();
  }, [id, demo]);

  if (missing) return (
    <main className="py-32 text-center">
      <p className="font-serif text-3xl text-pine">This vendor profile has moved</p>
      <a href={demo ? "/condolence?demo=1" : condolence ? "/condolence" : "/services/all"} className="mt-4 inline-block rounded-full bg-pine px-7 py-3 text-sm font-semibold text-ivory">Browse all vendors</a>
    </main>
  );
  if (!vendor) return <main className="py-32 text-center text-sage">Loading profile…</main>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const quickEnquiry = async (e) => {
    e.preventDefault();
    if (demo) {
      setSent({ demo: true, notes: form.notes, offer });
      return;
    }
    if (user?.role !== "family") return;
    setSending(true);
    try {
      const { data } = await api.post("/enquiries", {
        ...form, district: vendor.district,
        items: [{
          vendor_id: vendor.id, vendor_name: vendor.name,
          title: condolence ? "Custom condolence request" : "Direct enquiry",
          price: vendor.starting_price,
          mode: condolence ? "condolence" : "celebration",
          ...(condolence && offer ? { offered_price: Number(offer) } : {}),
        }],
      });
      setSent(data);
      toast.success("Enquiry sent");
    } catch (error) {
      toast.error(error.response?.data?.detail ? formatApiError(error.response.data.detail) : "Could not send enquiry. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="pb-24">
      {condolence && <Link to={demo ? "/condolence?demo=1" : "/condolence"} className="block px-5 py-4 text-sm text-pine">← All condolence services</Link>}
      <section className="relative h-[46vh] min-h-[340px] overflow-hidden bg-pine">
        <img src={condolence ? vendor.image || process.env.PUBLIC_URL + "/condolence-memorial.jpg" : vendor.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/20" />
        <div className="absolute bottom-0 left-0 right-0">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 pb-10">
            <Eyebrow light>{demo ? "Sample Condolence provider" : condolence ? "Condolence services" : vendor.categories?.filter((id) => !isTradition(id)).map(categoryName).join(" · ").replaceAll("-", " ")}</Eyebrow>
            <h1 className="mt-3 font-serif text-4xl sm:text-6xl font-medium tracking-tight text-ivory flex flex-wrap items-center gap-3" data-testid="vendor-profile-name">
              {vendor.name}
              {vendor.verified && <BadgeCheck className="h-8 w-8 text-gold" />}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ivory/75">{vendor.tagline}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        {condolence && <div className="pb-16 pt-8 text-pine">
          <p>{vendor.categories.filter(isService).map(categoryName).join(" · ")}</p>
          {vendor.categories.some(isTradition) && <p className="mt-2 break-words">Traditions supported — {vendor.categories.filter(isTradition).map(categoryName).join(", ")}</p>}
        </div>}
        {!demo && <div className="-mt-8 grid gap-4 sm:grid-cols-4">
          {[
            [vendor.rating > 0 ? `${vendor.rating.toFixed(1)} ★` : "New", `${vendor.reviews_count} reviews`],
            [`${vendor.years} yrs`, "in the craft"],
            [vendor.response_time, "typical response"],
            [vendor.starting_price ? inr(vendor.starting_price) : "On request", "pricing"],
          ].map(([v, l], i) => (
            <Reveal key={l} delay={i * 0.06}>
              <div className="rounded-3xl border border-gold/25 bg-white px-6 py-5 text-center">
                <p className="font-serif text-2xl font-semibold text-pine">{v}</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-widest text-sage">{l}</p>
              </div>
            </Reveal>
          ))}
        </div>}

        <div className="mt-14 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal>
              <h2 className="font-serif text-3xl font-semibold text-pine">About</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-body/85">{vendor.about}</p>
            </Reveal>
            {vendor.gallery?.length > 0 && <>
            <Reveal delay={0.08}>
              <h2 className="mt-12 font-serif text-3xl font-semibold text-pine">Gallery</h2>
            </Reveal>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {(vendor.gallery || []).map((g, i) => (
                <Reveal key={g} delay={i * 0.07} y={20}>
                  <div className={`overflow-hidden rounded-2xl ${i === 0 ? "col-span-2 row-span-2 h-full min-h-[260px]" : "h-[125px]"}`}>
                    <img src={g} alt="" loading="lazy" className="h-full w-full object-cover transition-transform [transition-duration:1.2s] hover:scale-105" />
                  </div>
                </Reveal>
              ))}
            </div>
            </>}
            {vendor.reviews?.length > 0 && <Reveal delay={0.05}>
              <h2 className="mt-12 font-serif text-3xl font-semibold text-pine">What families say</h2>
              <div className="mt-6 space-y-4">
                {(vendor.reviews || []).map((r, i) => (
                  <div key={i} className="rounded-3xl border border-gold/25 bg-sand/40 p-6">
                    <div className="flex gap-0.5 text-gold">
                      {[...Array(5)].map((_, s) => <Star key={s} className={`h-4 w-4 ${s < Math.round(r.rating) ? "fill-gold" : "text-sage/30"}`} />)}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-body/85">“{r.text}”</p>
                    <p className="mt-3 text-xs font-bold uppercase tracking-widest text-golddeep">{r.author}</p>
                  </div>
                ))}
              </div>
            </Reveal>}
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28 space-y-6">
              <Reveal>
                <div className="rounded-3xl bg-pine p-7 text-ivory">
                  <h3 className="font-serif text-2xl font-semibold">Packages</h3>
                  {!vendor.packages?.length && <p className="mt-3 text-sm text-ivory/80">Send an enquiry for service details and pricing.</p>}
                  <div className="mt-5 space-y-4">
                    {(vendor.packages || []).map((p) => (
                      <div key={p.id} className="rounded-2xl border border-ivory/15 bg-ivory/5 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-serif text-lg font-semibold text-gold">{p.title}</h4>
                          <p className="shrink-0 text-sm font-bold">{demo && !p.price ? "Custom quote" : inr(p.price)}</p>
                        </div>
                        <ul className="mt-3 space-y-1.5">
                          {p.features.map((f) => (
                            <li key={f} className="flex items-start gap-2 text-xs leading-relaxed text-ivory/70">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" /> {f}
                            </li>
                          ))}
                        </ul>
                        <button data-testid="add-to-enquiry-btn" onClick={() => { addItem({ vendor_id: vendor.id, vendor_name: vendor.name, title: p.title, price: p.price, image: vendor.image || (condolence ? process.env.PUBLIC_URL + "/condolence-memorial.jpg" : undefined), ...(condolence ? { condolence: true } : {}), ...(demo ? { demo: true } : {}) }); setOpen(true); }}
                          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-xs font-bold uppercase tracking-widest text-ink hover:bg-golddeep hover:text-ivory transition-colors duration-300">
                          <ShoppingBag className="h-4 w-4" /> Add to enquiry basket
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className="mt-5 flex items-center gap-2 text-[11px] text-ivory/50"><MapPin className="h-3.5 w-3.5 text-gold" /> {vendor.district}{vendor.pincode && ` · pincode ${vendor.pincode}`}</p>
                </div>
              </Reveal>

              <Reveal delay={0.08}>
                <div className="rounded-3xl border border-gold/25 bg-white p-7">
                  <h3 className="font-serif text-2xl font-semibold text-pine">{condolence ? "Request a custom service" : "Quick enquiry"}</h3>
                  {demo && <p className="mt-2 text-sm text-sage">Sample enquiry preview. Use fictional contact details.</p>}
                  {sent ? (
                    <div className="py-8 text-center" data-testid="vendor-quick-enquiry-success">
                      <CheckCircle2 className="mx-auto h-14 w-14 text-fern" strokeWidth={1.2} />
                      {sent.demo ? (
                        <div className="mt-3 space-y-2 text-sm text-pine">
                          <p className="font-semibold">Enquiry preview</p>
                          <p className="whitespace-pre-wrap break-words">{sent.notes}</p>
                          {sent.offer && <p>Sample offer {inr(Number(sent.offer))}</p>}
                          <button type="button" onClick={() => setSent(false)} className="underline">Edit preview</button>
                        </div>
                      ) : sent.tracked ? (
                        <Link to="/my-enquiries" className="mt-3 inline-block text-sm font-semibold text-pine underline">View my enquiries</Link>
                      ) : (
                        <p className="mt-3 text-sm text-sage">Sent! Our concierge will reach out about the vendor’s response.</p>
                      )}
                    </div>
                  ) : demo || user?.role === "family" ? (
                    <form onSubmit={quickEnquiry} className="mt-5 space-y-3">
                      <input required placeholder="Your name" value={form.name} onChange={set("name")} data-testid="vendor-enquiry-name"
                        className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3 text-sm outline-none focus:border-gold" />
                      <input required placeholder="Phone / WhatsApp" value={form.phone} onChange={set("phone")} data-testid="vendor-enquiry-phone"
                        className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3 text-sm outline-none focus:border-gold" />
                      <label className="relative block">
                        <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-golddeep" />
                        <input type="date" value={form.event_date} onChange={set("event_date")}
                          className="w-full rounded-xl border border-gold/30 bg-ivory py-3 pl-11 pr-3 text-sm outline-none focus:border-gold" />
                      </label>
                      {form.event_date && blockedDates.includes(form.event_date) && (
                        <p data-testid="vendor-date-unavailable" className="flex items-center gap-2 rounded-xl bg-verm/10 px-4 py-3 text-xs font-semibold text-verm">
                          <XCircle className="h-4 w-4 shrink-0" /> This date is already booked for {vendor.name} — please pick another.
                        </p>
                      )}
                      <textarea aria-label="Request details" required={Boolean(condolence)} placeholder={condolence ? "Which arrangements do you need?" : "Tell them about your event…"} rows={3} value={form.notes} onChange={set("notes")}
                        className="w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3 text-sm outline-none focus:border-gold" />
                      {condolence && (demo || user?.role === "family") && (
                        <label className="block text-sm font-semibold text-pine">
                          Your offer in ₹ (optional)
                          <input type="number" min="1" max="1000000000" step="1" value={offer} onChange={(event) => setOffer(event.target.value)}
                            className="mt-1 w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3" />
                        </label>
                      )}
                      <button type="submit" disabled={sending} data-testid="vendor-enquiry-submit"
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-verm px-6 py-3.5 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-[#a82222] transition-colors disabled:opacity-60">
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : demo ? "Preview enquiry" : "Send enquiry"}
                      </button>
                    </form>
                  ) : (
                    <p className="mt-5 text-sm text-sage">
                      <Link to="/login" className="font-semibold underline">Sign in as a customer</Link> to send an enquiry.
                    </p>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
