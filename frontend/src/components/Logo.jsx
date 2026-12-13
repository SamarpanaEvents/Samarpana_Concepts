export const LogoMark = ({ className = "w-9 h-9" }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M24 4C24 4 28 14 36 18C28 22 24 32 24 32C24 32 20 22 12 18C20 14 24 4 24 4Z" fill="currentColor" fillOpacity="0.9" />
    <circle cx="24" cy="24" r="18" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 3" />
    <path d="M24 32V44M18 44H30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export default function Logo({ light = false, home = "/" }) {
  return (
    <a href={home} data-testid="header-brand-logo" className="flex items-center gap-3 group">
      <span className={light ? "text-gold" : "text-gold"}>
        <LogoMark className="w-9 h-9 transition-transform duration-500 group-hover:rotate-[18deg]" />
      </span>
      <span className="leading-none">
        <span className={`block font-serif font-semibold text-xl tracking-tight ${light ? "text-ivory" : "text-pine"}`}>
          Samarpana
        </span>
        <span className={`block font-mono text-[9px] tracking-[0.3em] uppercase mt-1 ${light ? "text-ivory/60" : "text-golddeep"}`}>
          Concepts · Karnataka
        </span>
      </span>
    </a>
  );
}
