import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { api } from "../../lib/api";
import { Reveal, Eyebrow } from "../Reveal";
import VendorCard from "../VendorCard";

export default function Spotlight({ cats }) {
  const [vendors, setVendors] = useState([]);

  useEffect(() => {
    api.get("/vendors", { params: { condolence: false, featured: true, limit: 8 } })
      .then((r) => setVendors(r.data))
      .catch(() => setVendors([]));
  }, []);

  return (
    <section id="spotlight" className="mx-auto max-w-7xl scroll-mt-24 px-5 sm:px-8 py-20 sm:py-28">
      <Reveal className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow>Vendors</Eyebrow>
          <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-pine">
            On spotlight <em className="italic text-golddeep">today</em>
          </h2>
          <p className="mt-2 max-w-lg text-sm text-sage">Featuring some of our most active and trusted vendors for this season.</p>
        </div>
        <Link to="/services/all" data-testid="spotlight-view-all"
          className="inline-flex items-center gap-2 rounded-full border border-pine/25 px-6 py-3 text-xs font-bold uppercase tracking-widest text-pine hover:bg-pine hover:text-ivory transition-colors duration-300">
          Browse all vendors <ArrowRight className="h-4 w-4" />
        </Link>
      </Reveal>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {vendors.map((v, i) => <VendorCard key={v.id} vendor={v} cats={cats} delay={(i % 4) * 0.08} />)}
      </div>

      <Reveal delay={0.1}>
        <div className="relative mt-24 overflow-hidden rounded-[2.5rem] bg-ink px-8 py-16 sm:px-16 text-center">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-gold/20" />
          <div className="pointer-events-none absolute -left-24 -bottom-24 h-80 w-80 rounded-full border border-gold/20" />
          <Eyebrow light>For vendors</Eyebrow>
          <h2 className="mx-auto mt-4 max-w-2xl font-serif text-3xl sm:text-5xl font-medium tracking-tight text-ivory text-balance">
            Are you an event professional? <em className="italic text-gold">List your craft</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ivory/65">
            Reach thousands of families planning celebrations across Karnataka. Listing is free —
            our concierge brings you qualified enquiries, not cold calls.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link to="/register" data-testid="spotlight-register-vendor-btn"
              className="rounded-full bg-gold px-8 py-4 text-sm font-bold uppercase tracking-widest text-ink hover:bg-golddeep hover:text-ivory transition-colors duration-300">
              Register as a vendor
            </Link>
            <a href="mailto:hello@samarpanaconcepts.in"
              className="rounded-full border border-ivory/30 px-8 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:border-gold hover:text-gold transition-colors duration-300">
              Talk to concierge
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
