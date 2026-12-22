const publicUrl = process.env.PUBLIC_URL || "";

export default function Logo({ onDark = false, home = "/" }) {
  return (
    <a href={home} aria-label={home === "/condolence" ? "Samarpana Concepts condolence services" : "Samarpana Concepts home"} data-testid="header-brand-logo"
      className="inline-flex shrink-0 items-center gap-2.5 sm:gap-3">
      {onDark ? (
        <img src={publicUrl + "/logo-footer.webp"} alt="" width="640" height="455"
          className="h-auto w-64 max-w-full" loading="lazy" decoding="async" />
      ) : (
        <>
          <img src={publicUrl + "/Logo2.webp"} alt="" width="48" height="48"
            className="h-10 w-10 rounded-lg sm:h-12 sm:w-12" />
          <span className="leading-none">
            <span className="block font-serif text-lg font-semibold tracking-tight text-pine sm:text-xl">
              Samarpana
            </span>
            <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.24em] text-golddeep">
              Concepts
            </span>
          </span>
        </>
      )}
    </a>
  );
}
