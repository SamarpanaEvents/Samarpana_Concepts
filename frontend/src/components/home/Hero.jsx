import { CITIES } from "../../lib/locations";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { MapPin, Search } from "lucide-react";
import { MaskedLines } from "../Reveal";
import { useState } from "react";

export default function Hero({ completedCelebrations }) {
  const ref = useRef(null);
  const [cat, setCat] = useState("all");
  const [place, setPlace] = useState("");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const search = (e) => {
    e.preventDefault();
    const q = place.trim() ? `?q=${encodeURIComponent(place.trim())}` : "";
    window.location.href = `/services/${cat}${q}`;
  };

  return (
    <section ref={ref} className="relative flex min-h-[100svh] items-center overflow-hidden bg-ink">
      <motion.div style={{ y: bgY }} className="absolute inset-0">
        <img src="https://images.unsplash.com/photo-1727430256509-0f897d6f4765?w=1900&q=80&auto=format&fit=crop" alt="Karnataka wedding celebration"
          className="h-full w-full animate-kenburns object-cover" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/35 to-ink/90" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-transparent to-transparent" />

      <motion.div style={{ opacity: contentOpacity }} className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-28 sm:px-8">
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.8 }}
          className="font-mono text-[11px] sm:text-xs uppercase tracking-[0.3em] text-gold">
          Karnataka's celebration concierge
        </motion.p>

        <h1 className="mt-5 font-serif font-medium leading-[1.05] tracking-tight text-ivory text-4xl sm:text-6xl lg:text-6xl max-w-3xl">
          <MaskedLines delay={0.35}
            lines={[
              <>Find perfect vendors</>,
              <>for your <em className="italic text-gold">dream event</em>,</>,
              <>the Karnataka way.</>,
            ]}
          />
        </h1>

        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }}
          className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-ivory/75">
          Discover, compare and book top-rated event professionals near you — weddings, Karnataka wedding oota,
          receptions, corporate galas and every celebration between.
        </motion.p>

        <motion.form onSubmit={search} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.8 }}
          className="mt-7 max-w-2xl rounded-3xl border border-gold/30 bg-ivory/95 p-3 shadow-[0_24px_70px_rgba(8,40,30,0.35)] backdrop-blur-md sm:rounded-full sm:p-2.5 sm:flex sm:items-center sm:gap-2">
          <select data-testid="hero-category-select" value={cat} onChange={(e) => setCat(e.target.value)}
            className="w-full sm:w-auto rounded-2xl bg-transparent px-4 py-3 text-sm font-semibold text-pine outline-none">
            <option value="all">All categories</option>
            <option value="photographers">Photographers</option>
            <option value="venue">Venues & Auditoriums</option>
            <option value="catering">Catering & Karnataka Oota</option>
            <option value="makeup-styling">Makeup & Styling</option>
            <option value="event-decorations">Event Decorations</option>
            <option value="mehandi">Mehandi Designers</option>
            <option value="anchor-emcee">Anchor / Emcee</option>
            <option value="travel-assistance">Travel Assistance</option>
            <option value="entertainments">Entertainments</option>
            <option value="live-performances">Live Performances</option>
            <option value="event-management">Event Management</option>
            <option value="cakes-desserts">Cakes & Desserts</option>
            <option value="printing-invitations">Printing & Invitations</option>
            <option value="gifts-keepsakes">Gifts & Keepsakes</option>
            <option value="fashion-jewellery">Fashion & Jewellery Rentals</option>
            <option value="event-coordinators">Event Coordinators</option>
          </select>
          <div className="my-1 hidden h-6 w-px bg-gold/30 sm:block" />
          <div className="relative flex-1">
            <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-golddeep" />
            <input data-testid="hero-search-input" value={place} onChange={(e) => setPlace(e.target.value)}
              placeholder="Enter your city or pincode"
              className="w-full rounded-2xl bg-transparent py-3.5 pl-11 pr-4 text-sm text-body outline-none placeholder:text-sage/80" />
          </div>
          <button type="submit" data-testid="hero-search-submit-btn"
            className="mt-2 sm:mt-0 flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-pine px-7 py-3.5 text-sm font-bold text-ivory hover:bg-ink transition-colors duration-300">
            <Search className="h-4 w-4" /> Browse vendors
          </button>
        </motion.form>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: 0.8 }} className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-ivory/50 mr-1">Popular</span>
          {CITIES.map((c) => (
            <a key={c} href={`/services/all?district=${encodeURIComponent(c)}`} data-testid={`hero-city-chip-${c.toLowerCase().replace(/\s+/g, "-")}`}
              className="rounded-full border border-ivory/25 px-3.5 py-1.5 text-xs font-medium text-ivory/85 hover:border-gold hover:text-gold transition-colors duration-300">
              {c}
            </a>
          ))}
        </motion.div>
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5, duration: 0.9 }}
        className="absolute right-8 top-28 z-10 hidden lg:block">
        <div className="animate-floaty rounded-3xl border border-gold/40 bg-ink/60 px-6 py-5 text-center backdrop-blur-lg">
          <p className="font-serif text-4xl font-semibold text-gold">{completedCelebrations?.toLocaleString("en-IN") ?? "—"}</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-ivory/70">Celebrations completed</p>
        </div>
      </motion.div>
    </section>
  );
}
