import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, CalendarDays, CheckCircle2, Loader2, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { api, inr } from "../lib/api";

export default function CartDrawer() {
  const { items, removeItem, open, setOpen } = useCart();
  const { user } = useAuth();
  const canSend = user?.role === "family";
  const enquiryItems = items.filter((item) => !item.demo);
  const previewOnly = items.length > 0 && !enquiryItems.length;
  const { pathname } = useLocation();
  const condolence = pathname === "/condolence" || pathname.startsWith("/condolence/") || items.some((item) => item.condolence);
  const [form, setForm] = useState({ name: "", phone: "", email: "", event_date: "", district: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (previewOnly) {
      setDone({ preview: true, count: items.length });
      return;
    }
    if (!canSend || !enquiryItems.length) return;
    setSending(true);
    try {
      const payload = {
        ...form,
        items: enquiryItems.map((item) => ({
          vendor_id: item.vendor_id,
          vendor_name: item.vendor_name,
          title: item.title,
          price: item.price,
          mode: item.condolence ? "condolence" : "celebration",
        })),
      };
      const res = await api.post("/enquiries", payload);
      setDone(res.data);
      enquiryItems.forEach((item) => removeItem(item.cart_key));
    } catch (err) {
      alert(err?.response?.data?.detail?.[0]?.msg || "Could not send enquiry. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const close = () => { setOpen(false); setTimeout(() => setDone(null), 400); };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}
            className="fixed inset-0 z-[80] bg-ink/60 backdrop-blur-sm" data-testid="enquiry-cart-overlay" />
          <motion.aside data-testid="enquiry-cart-drawer"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed right-0 top-0 z-[90] flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-gold/25 px-6 py-5">
              <h3 className="flex items-center gap-2.5 font-serif text-2xl font-semibold text-pine">
                <ShoppingBag className="h-5 w-5 text-gold" /> Enquiry Basket
              </h3>
              <button onClick={close} aria-label="Close" data-testid="enquiry-cart-close" className="grid h-9 w-9 place-items-center rounded-full border border-gold/40 text-pine hover:bg-sand">
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center" data-testid="enquiry-success">
                <CheckCircle2 className="h-16 w-16 text-fern" strokeWidth={1.2} />
                <h4 className="font-serif text-3xl font-semibold text-pine">{done.preview ? "Enquiry preview" : "Enquiry sent"}</h4>
                <p className="text-sm leading-relaxed text-sage max-w-xs">
                  {done.preview ? "Sample enquiry previewed. No enquiry was sent." : <>
                    Reference <span className="font-mono text-golddeep">{done.id}</span>.{" "}
                    {done.tracked ? "Follow each vendor's response in your account." : "Our concierge will reach out about confirmations."}
                  </>}
                </p>
                {done.tracked && <Link to="/my-enquiries" onClick={close} className="text-sm font-semibold text-pine underline">View my enquiries</Link>}
                <button onClick={close} className="mt-2 rounded-full bg-pine px-7 py-3 text-sm font-semibold text-ivory hover:bg-ink">Continue exploring</button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto px-6 py-5">
                {items.length === 0 ? (
                  <div className="mt-16 text-center">
                    <ShoppingBag className="mx-auto h-14 w-14 text-gold/40" strokeWidth={1.2} />
                    <p className="mt-4 font-serif text-xl text-pine">Your basket is empty</p>
                    <p className="mt-2 text-sm text-sage">Add vendor packages while browsing and send one combined enquiry.</p>
                  </div>
                ) : (
                  <>
                    <ul className="space-y-3">
                      {items.map((i) => (
                        <li key={i.cart_key} className="flex items-center gap-3 rounded-2xl border border-gold/25 bg-white p-3">
                          {i.image && <img src={i.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-golddeep">
                              <BadgeCheck className="h-3.5 w-3.5" /> {i.vendor_name}
                            </p>
                            <p className="truncate text-sm font-semibold text-body">{i.title}</p>
                            {i.demo && <p className="text-xs text-sage">Sample service</p>}
                            <p className="text-xs text-sage">{i.price ? `from ${inr(i.price)}` : "Custom quote"}</p>
                          </div>
                          <button onClick={() => removeItem(i.cart_key)} data-testid={`cart-remove-${i.vendor_id}`} aria-label="Remove item"
                            className="grid h-8 w-8 place-items-center rounded-full text-sage hover:bg-verm/10 hover:text-verm">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {enquiryItems.length !== items.length && (
                      <p className="mt-4 text-sm text-sage">{previewOnly ? "Use fictional contact details to preview your enquiry." : "Only live services are sent with an enquiry."}</p>
                    )}
                    {previewOnly || canSend ? (
                      <form onSubmit={submit} className="mt-6 space-y-3.5" data-testid="enquiry-form">
                        <div className="grid grid-cols-2 gap-3">
                          <input required placeholder="Full name" data-testid="enquiry-form-name" value={form.name} onChange={set("name")}
                            className="rounded-xl border border-gold/30 bg-white px-4 py-3 text-sm outline-none focus:border-gold" />
                          <input required placeholder="Phone / WhatsApp" data-testid="enquiry-form-phone" value={form.phone} onChange={set("phone")}
                            className="rounded-xl border border-gold/30 bg-white px-4 py-3 text-sm outline-none focus:border-gold" />
                        </div>
                        <input type="email" placeholder="Email (optional)" value={form.email} onChange={set("email")}
                          className="w-full rounded-xl border border-gold/30 bg-white px-4 py-3 text-sm outline-none focus:border-gold" />
                        <div className="grid grid-cols-2 gap-3">
                          <label className="relative">
                            <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-golddeep" />
                            <input type="date" aria-label={condolence ? "Service date" : "Event date"} value={form.event_date} onChange={set("event_date")}
                              className="w-full rounded-xl border border-gold/30 bg-white py-3 pl-11 pr-3 text-sm outline-none focus:border-gold" />
                          </label>
                          <input placeholder={condolence ? "Area / service location" : "Area / venue"} value={form.district} onChange={set("district")}
                            className="rounded-xl border border-gold/30 bg-white px-4 py-3 text-sm outline-none focus:border-gold" />
                        </div>
                        <textarea placeholder={condolence ? "Notes on arrangements, timing or family customs" : "Notes — guest count, muhurtham time, preferences…"} rows={3} value={form.notes} onChange={set("notes")}
                          className="w-full rounded-xl border border-gold/30 bg-white px-4 py-3 text-sm outline-none focus:border-gold" />
                        <button type="submit" disabled={sending} data-testid="enquiry-form-submit"
                          className="flex w-full items-center justify-center gap-2 rounded-full bg-verm px-6 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-[#a82222] transition-colors disabled:opacity-60">
                          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : previewOnly ? `Preview enquiry (${items.length})` : `Send enquiry (${enquiryItems.length})`}
                        </button>
                        {!previewOnly && <p className="text-center text-[11px] text-sage">Free to use · No hidden markups · Concierge follows up within hours</p>}
                      </form>
                    ) : (
                      <p className="mt-6 text-sm text-sage">
                        <Link to="/login" onClick={close} className="font-semibold underline">Sign in as a customer</Link> to send your enquiry.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
