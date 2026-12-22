const publicUrl = process.env.PUBLIC_URL || "";

export default function Logo({ onDark = false, home = "/" }) {
  return (
    <a href={home} aria-label={home === "/condolence" ? "Samarpana Concepts condolence services" : "Samarpana Concepts home"} data-testid="header-brand-logo"
      className="inline-flex shrink-0 items-center gap-2.5 sm:gap-3">
      <img src={publicUrl + (onDark ? "/logo-footer.webp" : "/Logo2.webp")} alt="" width="48" height="48"
        className={onDark ? "h-14 w-14" : "h-10 w-10 rounded-lg sm:h-12 sm:w-12"} />
      <span className="leading-none">
        <span className={`block font-serif text-lg font-semibold tracking-tight sm:text-xl ${onDark ? "text-ivory" : "text-pine"}`}>
          Samarpana
        </span>
        <span className={`mt-1 block font-mono text-[9px] uppercase tracking-[0.24em] ${onDark ? "text-ivory/80" : "text-golddeep"}`}>
          Concepts
        </span>
      </span>
    </a>
  );
}
