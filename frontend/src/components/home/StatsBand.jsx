import { useEffect, useRef, useState } from "react";
import { animate, useInView } from "framer-motion";
import { BadgeCheck, ShieldCheck, Headphones } from "lucide-react";
import { Reveal } from "../Reveal";

const STATS = [
  { counter: "verified_vendors", label: "Verified Karnataka vendors", sub: "Curated through 3-tier vetting" },
  { to: 9, suffix: "", label: "Areas covered", sub: "Across Bengaluru and nearby towns" },
  { to: 16, suffix: "", label: "Specialised categories", sub: "From mantapa décor to wedding oota" },
  { counter: "completed_celebrations", label: "Celebrations completed", sub: "Confirmed by our concierge team" },
];

const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);

const CountUp = ({ to, suffix }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 2.2, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setVal(v) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>{fmt(Math.round(val))}{suffix}</span>;
};

const TRUST = [
  { icon: BadgeCheck, title: "Verified vendors", sub: "Every profile vetted by our team" },
  { icon: ShieldCheck, title: "Protected enquiries", sub: "Your details stay between us" },
  { icon: Headphones, title: "Concierge support", sub: "A real human, seven days a week" },
];

export default function StatsBand({ stats }) {
  return (
    <section className="bg-pine text-ivory">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-2 gap-y-10 lg:grid-cols-4">
          {STATS.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.1} className={`px-2 sm:px-8 ${i !== 0 ? "lg:border-l lg:border-gold/25" : ""}`}>
              <p className="font-serif text-4xl sm:text-5xl font-semibold text-gold" data-testid={`stat-value-${i}`}>
                {s.counter
                  ? (stats ? fmt(stats[s.counter]) : "—")
                  : <CountUp to={s.to} suffix={s.suffix} />}
              </p>
              <p className="mt-2 text-sm font-semibold text-ivory/90">{s.label}</p>
              <p className="mt-1 text-xs text-ivory/50">{s.sub}</p>
            </Reveal>
          ))}
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-3 border-t border-ivory/10 pt-10">
          {TRUST.map((t, i) => (
            <Reveal key={t.title} delay={i * 0.08} className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/40 text-gold">
                <t.icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">{t.title}</p>
                <p className="mt-0.5 text-xs text-ivory/55">{t.sub}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
