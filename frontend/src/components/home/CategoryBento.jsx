import { Link } from "react-router-dom";
import { ArrowRight, Camera, Landmark, UtensilsCrossed, Sparkles, Flower2, Feather, Mic, Car, Music, Guitar, Briefcase, Cake, Mail, Gift, Gem, Users } from "lucide-react";
import { Reveal, Eyebrow } from "../Reveal";

const ICONS = { Camera, Landmark, UtensilsCrossed, Sparkles, Flower2, Feather, Mic, Car, Music, Guitar, Briefcase, Cake, Mail, Gift, Gem, Users };
const BIG = ["photographers", "venue", "catering", "makeup-styling", "event-decorations"];

const ImgCard = ({ cat, span, h }) => (
  <Link to={`/services/${cat.id}`} data-testid={`category-item-${cat.id}`}
    className={`group relative block overflow-hidden rounded-3xl ${span} ${h}`}>
    <img src={cat.image} alt={cat.title} loading="lazy"
      className="absolute inset-0 h-full w-full object-cover transition-transform [transition-duration:1.4s] ease-out group-hover:scale-[1.06]" />
    <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent transition-opacity duration-500 group-hover:from-ink/90" />
    <span className="absolute left-5 top-5 rounded-full bg-ivory/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-pine backdrop-blur">{cat.tag}</span>
    <div className="absolute bottom-0 left-0 right-0 p-6">
      <p className="font-serif text-2xl sm:text-3xl font-semibold text-ivory leading-tight">{cat.title}</p>
      <p className="mt-1 text-xs text-ivory/70">{cat.kannada && <><span lang="kn">{cat.kannada}</span> · </>}{cat.count}</p>
      <span className="mt-3 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold opacity-0 -translate-x-2 transition-all duration-500 group-hover:opacity-100 group-hover:translate-x-0">
        Explore <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </div>
  </Link>
);

const Tile = ({ cat }) => {
  const Icon = ICONS[cat.icon] || Sparkles;
  return (
    <Link to={`/services/${cat.id}`} data-testid={`category-item-${cat.id}`}
      className="group flex flex-col justify-between rounded-3xl border border-gold/25 bg-sand/60 p-5 min-h-[150px] transition-all duration-500 hover:bg-pine">
      <span className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-golddeep transition-colors duration-500 group-hover:text-gold">
        <Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
      </span>
      <div>
        <p className="font-serif text-lg font-semibold text-pine transition-colors duration-500 group-hover:text-ivory">{cat.title}</p>
        <p className="mt-0.5 text-[11px] text-sage transition-colors duration-500 group-hover:text-ivory/60">{cat.count}</p>
      </div>
    </Link>
  );
};

export default function CategoryBento({ categories }) {
  if (!categories?.length) return null;
  const big = BIG.map((id) => categories.find((c) => c.id === id)).filter(Boolean);
  const rest = categories.filter((c) => !BIG.includes(c.id));
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8 py-20 sm:py-28" data-testid="category-grid-container">
      <Reveal className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow>What are you looking for?</Eyebrow>
          <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-pine text-balance">
            Every craft your celebration needs, <em className="italic text-golddeep">under one roof</em>
          </h2>
        </div>
        <Link to="/services" className="hidden sm:inline-flex items-center gap-2 rounded-full border border-pine/25 px-6 py-3 text-xs font-bold uppercase tracking-widest text-pine hover:bg-pine hover:text-ivory transition-colors duration-300">
          All 16 categories <ArrowRight className="h-4 w-4" />
        </Link>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-5">
        <Reveal className="md:col-span-8" y={36}><ImgCard cat={big[0]} span="" h="h-[300px] md:h-[620px]" /></Reveal>
        <Reveal className="md:col-span-4" y={36} delay={0.08}><ImgCard cat={big[1]} span="" h="h-[300px] md:h-[620px]" /></Reveal>
        {big.slice(2).map((c, i) => (
          <Reveal key={c.id} className="md:col-span-4" y={30} delay={0.1 + i * 0.06}>
            <ImgCard cat={c} span="" h="h-[280px]" />
          </Reveal>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
        {rest.map((c, i) => (
          <Reveal key={c.id} delay={(i % 4) * 0.06} y={20}><Tile cat={c} /></Reveal>
        ))}
        <Link to="/services" data-testid="category-explore-all"
          className="group flex min-h-[150px] flex-col justify-between rounded-3xl bg-pine p-5 transition-colors duration-500 hover:bg-ink">
          <span className="font-serif text-lg font-semibold text-gold">Explore all 16 →</span>
          <p className="text-[11px] text-ivory/60">Can't find it? Our concierge will source it for you.</p>
        </Link>
      </div>
    </section>
  );
}
