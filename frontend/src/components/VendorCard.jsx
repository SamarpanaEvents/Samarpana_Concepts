import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BadgeCheck, MapPin, Star, ArrowUpRight } from "lucide-react";
import { inr } from "../lib/api";
import { categoryName, isService, isTradition } from "../lib/condolence";
import FavButton from "./FavButton";

export default function VendorCard({ vendor, cats = {}, delay = 0, condolence = false, demo = false }) {
  const profileUrl = (condolence ? "/condolence/vendor/" : "/vendor/") + vendor.id + (demo ? "?demo=1" : "");
  const image = vendor.image || (condolence ? process.env.PUBLIC_URL + "/condolence-memorial.jpg" : undefined);
  return (
    <motion.div initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}>
      <Link to={profileUrl} data-testid={`vendor-card-${vendor.id}`}
        className="group block overflow-hidden rounded-3xl border border-gold/25 bg-white transition-shadow duration-500 hover:shadow-[0_24px_60px_rgba(8,40,30,0.14)]">
        <div className="relative h-56 overflow-hidden">
          <img src={image} alt="" loading="lazy"
            className="h-full w-full object-cover transition-transform [transition-duration:1.2s] ease-out group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
          <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-ivory/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-pine backdrop-blur">
            {demo ? "Sample listing" : condolence && !vendor.verified ? "Provider" : <><BadgeCheck className="h-3.5 w-3.5 text-golddeep" /> Verified</>}
          </span>
          {vendor.rating > 0 ? (
            <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-ink/70 px-3 py-1.5 text-xs font-semibold text-ivory backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {vendor.rating.toFixed(1)}
            </span>
          ) : !demo && (
            <span className="absolute right-4 top-4 rounded-full bg-goldsoft px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-golddeep">New</span>
          )}
          <div className="absolute bottom-4 left-4 flex flex-wrap gap-1.5 pr-16">
            {(vendor.categories || []).filter(condolence ? isService : (id) => !isTradition(id)).slice(0, 2).map((c) => (
              <span key={c} className="rounded-full bg-ivory/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-pine backdrop-blur">
                {cats[c] || categoryName(c)}
              </span>
            ))}
          </div>
          {!demo && <div className="absolute bottom-4 right-4">
            <FavButton vendorId={vendor.id} />
          </div>}
        </div>
        <div className="p-5">
          <h3 className="font-serif text-xl font-semibold text-pine leading-tight">{vendor.name}</h3>
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-sage">{vendor.tagline}</p>
          {condolence && vendor.categories?.some(isTradition) && <p className="mt-2 text-xs text-sage">
            Traditions supported · {vendor.categories.filter(isTradition).map(categoryName).join(", ")}
          </p>}
          <div className="mt-4 flex items-center justify-between border-t border-gold/15 pt-4">
            <div>
              <p className="flex items-center gap-1 text-xs text-sage"><MapPin className="h-3.5 w-3.5 text-golddeep" />{vendor.district}</p>
              <p className="mt-1 text-sm font-bold text-pine">{vendor.starting_price ? `${demo ? "Sample price from" : "From"} ${inr(vendor.starting_price)}` : "Price on request"}</p>
            </div>
            <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-golddeep transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              View profile <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
