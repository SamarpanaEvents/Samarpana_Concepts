import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, Sparkles, Car } from "lucide-react";
import { Reveal, Eyebrow } from "../Reveal";

const OFFERS = [
  { img: "https://images.unsplash.com/photo-1570907870057-e1e338bc0665?w=1200&q=80&auto=format&fit=crop", icon: Car, title: "The Wedding Season Edit", sub: "Vintage cars & guest fleets with seasonal rates", to: "/services/travel-assistance" },
  { img: "https://images.pexels.com/photos/34598092/pexels-photo-34598092.jpeg?auto=compress&cs=tinysrgb&w=1200", icon: Sparkles, title: "Bring the Energy", sub: "Chenda melam, DJ nights & live entertainment", to: "/services/entertainments" },
  { img: "https://images.unsplash.com/photo-1715285977649-4a83c0820399?w=1200&q=80&auto=format&fit=crop", icon: Heart, title: "Photography for Every Ritual", sub: "Candid, film & traditional packages for 2026 dates", to: "/services/photographers" },
];

const MUHURTHAMS = [
  ["Sun", "Feb 1, 2026", "Kumbham"], ["Sun", "Feb 15, 2026", "Kumbham"], ["Sun", "Mar 8, 2026", "Meenam"],
  ["Sun", "Apr 26, 2026", "Medam"], ["Sun", "May 10, 2026", "Edavam"], ["Sun", "Jun 21, 2026", "Mithunam"],
  ["Fri", "Nov 20, 2026", "Vrischikam"], ["Wed", "Dec 2, 2026", "Dhanu"],
];

const SERVICES = [
  { key: "catering", label: "Sadya catering", per: "₹650 / guest", on: true },
  { key: "venue", label: "Venue & mandapam", per: "₹90,000", on: true },
  { key: "photographers", label: "Photography & film", per: "₹75,000", on: true },
  { key: "event-decorations", label: "Décor & florals", per: "₹85,000", on: true },
  { key: "entertainments", label: "Entertainment", per: "₹40,000", on: false },
];

export default function OffersAndTools() {
  const [guests, setGuests] = useState(400);
  const [on, setOn] = useState(Object.fromEntries(SERVICES.map((s) => [s.key, s.on])));

  const total = SERVICES.reduce((sum, s) => {
    if (!on[s.key]) return sum;
    return sum + (s.key === "catering" ? 650 * guests : parseInt(s.per.replace(/[^\d]/g, ""), 10));
  }, 0);

  return (
    <section className="bg-sand/50 border-y border-gold/15">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28 space-y-24">
        <div>
          <Reveal>
            <Eyebrow>Find the best offers this season</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-pine">The Wedding Season Edit</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {OFFERS.map((o, i) => (
              <Reveal key={o.title} delay={i * 0.1}>
                <Link to={o.to} data-testid={`offer-card-${i}`}
                  className="group relative block clip-frame overflow-hidden h-[340px]">
                  <img src={o.img} alt={o.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform [transition-duration:1.4s] group-hover:scale-[1.07]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
                  <span className="absolute inset-3 border border-gold/50 transition-all duration-500 group-hover:inset-4" />
                  <div className="absolute bottom-0 left-0 right-0 p-7">
                    <o.icon className="h-6 w-6 text-gold" />
                    <h3 className="mt-3 font-serif text-2xl font-semibold text-ivory">{o.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ivory/70">{o.sub}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
                      View offer <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>

        <div id="tools" className="scroll-mt-28">
          <Reveal>
            <Eyebrow>Smart, simple and free</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-pine text-balance">
              Planning tools to organise your big day
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-3xl border border-gold/25 bg-white p-7 sm:p-9">
                <h3 className="font-serif text-2xl font-semibold text-pine">Muhurtham Finder</h3>
                <p className="mt-1.5 text-sm text-sage">Auspicious wedding dates for 2026 — sample list; always confirm with your astrologer.</p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {MUHURTHAMS.map((m, i) => (
                    <Link to="/services/all" key={m[1]} data-testid={`muhurtham-date-card-${i}`}
                      className="group rounded-2xl border border-gold/25 bg-sand/50 p-4 transition-all duration-300 hover:border-gold hover:bg-goldsoft/40">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-golddeep">{m[0]}</p>
                      <p className="mt-1 font-serif text-lg font-semibold text-pine">{m[1]}</p>
                      <p className="text-[11px] text-sage">{m[2]}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="h-full rounded-3xl bg-pine p-7 sm:p-9 text-ivory">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-serif text-2xl font-semibold">Budget Estimator</h3>
                  <p className="font-serif text-3xl sm:text-4xl font-semibold text-gold" data-testid="budget-calculator-total">
                    ₹{new Intl.NumberFormat("en-IN").format(total)}
                  </p>
                </div>
                <label className="mt-7 block text-xs font-bold uppercase tracking-widest text-ivory/60">Guests · {guests.toLocaleString("en-IN")}</label>
                <input type="range" min="100" max="2500" step="50" value={guests} data-testid="budget-calculator-slider"
                  onChange={(e) => setGuests(parseInt(e.target.value, 10))}
                  className="mt-3 w-full accent-[#C59B27] cursor-pointer" />
                <div className="mt-7 space-y-2.5">
                  {SERVICES.map((s) => (
                    <button key={s.key} data-testid={`budget-service-toggle-${s.key}`} onClick={() => setOn({ ...on, [s.key]: !on[s.key] })}
                      className={`flex w-full items-center justify-between rounded-2xl border px-5 py-3.5 text-sm transition-all duration-300 ${on[s.key] ? "border-gold/60 bg-ivory/10 text-ivory" : "border-ivory/15 text-ivory/45"}`}>
                      <span className="flex items-center gap-3">
                        <span className={`grid h-5 w-5 place-items-center rounded-full border ${on[s.key] ? "border-gold bg-gold text-ink" : "border-ivory/30"}`}>
                          {on[s.key] && "✓"}
                        </span>
                        {s.label}
                      </span>
                      <span className="text-xs font-semibold">{on[s.key] ? (s.key === "catering" ? `₹${(650 * guests).toLocaleString("en-IN")}` : s.per) : "—"}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-6 text-[11px] leading-relaxed text-ivory/45">Indicative planning estimate only. Actual quotes come directly from vendors — Samarpana never adds markups.</p>
              </div>
            </Reveal>
          </div>
        </div>

        <div id="how" className="scroll-mt-28">
          <Reveal className="text-center">
            <Eyebrow>Simple process</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-pine">Enquire a vendor in 3 steps</h2>
          </Reveal>
          <div className="relative mt-14 grid gap-10 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-8 hidden border-t border-dashed border-gold/40 md:block" />
            {[
              ["01", "Find vendors", "Search by city or pincode to discover verified professionals near you."],
              ["02", "Compare & choose", "Browse profiles, portfolios, packages and reviews to pick the best fit."],
              ["03", "Send one enquiry", "Add packages to your basket and move to a confirmed booking with concierge help."],
            ].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 0.12} className="relative text-center md:text-left">
                <span className="relative z-10 inline-grid h-16 w-16 place-items-center rounded-full bg-pine font-serif text-2xl font-semibold text-gold">{n}</span>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-pine">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-sage md:pr-8">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
