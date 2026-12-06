import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { api } from "../lib/api";
import { Reveal, Eyebrow } from "../components/Reveal";

export default function Services() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data)).catch(() => {});
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="pt-14 pb-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow>All services</Eyebrow>
          <h1 className="mt-3 max-w-2xl font-serif text-4xl sm:text-6xl font-medium tracking-tight text-pine text-balance">
            What are you <em className="italic text-golddeep">looking for?</em>
          </h1>
          <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-sage">
            Browse the full range of event professional categories — tap any service to explore
            verified vendors near you.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="services-grid">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={(i % 3) * 0.08}>
              <Link to={`/services/${c.id}`} data-testid={`category-item-${c.id}`}
                className="group relative block h-72 overflow-hidden rounded-3xl">
                <img src={c.image} alt={c.title} loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform [transition-duration:1.4s] ease-out group-hover:scale-[1.07]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
                <span className="absolute right-4 top-4 rounded-full bg-ivory/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-pine backdrop-blur">{c.tag}</span>
                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 p-6">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-ivory">{c.title}</h2>
                    <p className="mt-1 text-xs text-ivory/70">{c.kannada && <><span lang="kn">{c.kannada}</span> · </>}{c.count}</p>
                  </div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/50 text-gold transition-all duration-500 group-hover:bg-gold group-hover:text-ink">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-16 flex flex-col sm:flex-row items-center justify-between gap-6 rounded-3xl bg-pine px-8 py-10 text-center sm:text-left">
            <div>
              <h3 className="font-serif text-2xl font-semibold text-ivory">Can't find what you're looking for?</h3>
              <p className="mt-1.5 text-sm text-ivory/65">Tell our concierge what your celebration needs — we'll source it.</p>
            </div>
            <a href="mailto:hello@samarpanaconcepts.in" data-testid="services-contact-strip"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-bold uppercase tracking-widest text-ink hover:bg-golddeep hover:text-ivory transition-colors duration-300">
              <Mail className="h-4 w-4" /> Contact us
            </a>
          </div>
        </Reveal>
      </div>
    </main>
  );
}
