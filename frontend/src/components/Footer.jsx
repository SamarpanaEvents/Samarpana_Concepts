import { CITIES } from "../lib/locations";
import { Instagram, Facebook, Youtube, Mail, MapPin, Phone } from "lucide-react";
import Logo from "./Logo";

const CAT_LINKS = ["photographers", "venue", "catering", "makeup-styling", "event-decorations", "cakes-desserts"];
const TITLES = { photographers: "Photographers", venue: "Venues", catering: "Catering & Karnataka Oota", "makeup-styling": "Makeup & Styling", "event-decorations": "Event Decorations", "cakes-desserts": "Cakes & Desserts" };

export default function Footer() {
  return (
    <footer className="bg-ink text-ivory">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16 sm:py-20 grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo onDark />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ivory/65">
            Samarpana means devotion — and devotion is what we curate. A trusted marketplace
            connecting Karnataka's families with the finest event professionals, from Karnataka caterers
            to candid cinematographers.
          </p>
          <div className="mt-7 flex gap-3">
            {[Instagram, Facebook, Youtube].map((Icon, i) => (
              <a key={i} href="#" aria-label="Social link" className="grid h-10 w-10 place-items-center rounded-full border border-gold/30 text-gold hover:bg-gold hover:text-ink transition-colors duration-300">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="md:col-span-2">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.25em] text-gold">Explore</h4>
          <ul className="mt-5 space-y-3 text-sm text-ivory/70">
            {CAT_LINKS.map((c) => (
              <li key={c}><a href={`/services/${c}`} className="hover:text-gold transition-colors">{TITLES[c]}</a></li>
            ))}
            <li><a href="/services" className="hover:text-gold transition-colors">All categories</a></li>
          </ul>
        </div>
        <div className="md:col-span-2">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.25em] text-gold">Cities</h4>
          <ul className="mt-5 space-y-3 text-sm text-ivory/70">
            {CITIES.map((c) => (
              <li key={c}><a href={`/services/all?district=${encodeURIComponent(c)}`} className="hover:text-gold transition-colors">{c}</a></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-3">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.25em] text-gold">Concierge</h4>
          <ul className="mt-5 space-y-4 text-sm text-ivory/70">
            <li className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 text-gold/70" />Banashankari, Bengaluru, Karnataka</li>
            <li className="flex items-center gap-3"><Phone className="h-4 w-4 text-gold/70" />+91 484 000 1234</li>
            <li className="flex items-center gap-3"><Mail className="h-4 w-4 text-gold/70" />hello@samarpanaconcepts.in</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-5 sm:px-8 py-6 text-xs text-ivory/45">
          <p>© {new Date().getFullYear()} Samarpana Concepts. All celebrations reserved.</p>
          <p className="font-serif italic text-sm text-gold/60">Crafted with devotion in Karnataka</p>
        </div>
        <p className="mx-auto max-w-7xl px-5 pb-5 text-xs text-ivory/65 sm:px-8">
          Photos by{" "}
          <a className="underline" href="https://commons.wikimedia.org/wiki/File:Bisibele_bath.jpg">Vidya pmysore (Bisi bele bath)</a>
          {" and "}
          <a className="underline" href="https://commons.wikimedia.org/wiki/File:Dollu_Kunitha_Dance.jpg">Sujphotographer (Dollu Kunitha)</a>
          {" · "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
        </p>
      </div>
    </footer>
  );
}
