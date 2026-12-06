const ITEMS = [
  "Karnataka Weddings", "Wedding Oota", "Dollu Kunitha", "Jasmine Mantapa Décor", "Candid Photography",
  "Arishina Shastra", "Heritage Venues", "Yakshagana", "Nischayathartha", "Gruhapravesha",
];

const Glyph = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-gold shrink-0" fill="currentColor" aria-hidden="true">
    <path d="M12 0c1 6 6 11 12 12-6 1-11 6-12 12-1-6-6-11-12-12C6 11 11 6 12 0z" />
  </svg>
);

export default function Marquee() {
  return (
    <div className="relative overflow-hidden border-y border-gold/25 bg-pine py-5" aria-hidden="true">
      <div className="flex w-max animate-marquee items-center gap-10 pr-10">
        {[0, 1].map((half) => (
          <div key={half} className="flex items-center gap-10">
            {ITEMS.map((item) => (
              <span key={`${half}-${item}`} className="flex items-center gap-10">
                <span className="font-serif italic text-xl sm:text-2xl text-ivory/90 whitespace-nowrap">{item}</span>
                <Glyph />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
