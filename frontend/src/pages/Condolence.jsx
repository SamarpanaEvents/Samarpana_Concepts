import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { api, inr } from "../lib/api";
import { categoryName, isService, isTradition, services } from "../lib/condolence";
import { filterCondolenceExamples } from "../lib/condolenceExamples";
import { CITIES } from "../lib/locations";
import { useCart } from "../context/CartContext";

const field = "mt-2 block w-full rounded-xl border border-pine/20 bg-white p-3 text-sm font-normal text-pine focus:outline-pine";
const flowers = "https://images.unsplash.com/photo-1768878288889-95ce4b661540";
const candle = "https://images.unsplash.com/photo-1619378352777-1742dc62b564";
const featuredServices = [
  { id: "care:planning", title: "Funeral coordination", photo: candle },
  { id: "care:rites", title: "Last rites & ritual leaders", photo: candle },
  { id: "care:flowers", title: "Flowers & wreaths", photo: flowers },
  { id: "care:memorial", title: "Prayer & remembrance", photo: flowers },
];

export default function Condolence() {
  const { addItem, setOpen } = useCart();
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [tradition, setTradition] = useState("");
  const [vendors, setVendors] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [searchParams] = useSearchParams();
  const demoPreview = searchParams.get("demo") === "1";
  const showExamples = demoPreview || (process.env.NODE_ENV === "development" && failed);
  const visibleProviders = showExamples ? filterCondolenceExamples(category, district, tradition) : vendors;

  useEffect(() => {
    if (demoPreview) return;
    const controller = new AbortController();
    setFailed(false);
    setVendors(null);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/vendors", {
          params: { condolence: true, category, district, tradition, limit: 200 },
          signal: controller.signal,
          timeout: 5000,
        });
        if (!controller.signal.aborted) setVendors(data.filter((v) => v.categories.some(isService)));
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, district, tradition, attempt, demoPreview]);

  const providerHeading = useRef(null);
  const scrollToProviders = () => providerHeading.current?.focus();

  return (
    <main className="min-h-[70vh] text-pine">
      <section className="relative isolate flex min-h-[68svh] items-center overflow-hidden bg-ink text-ivory">
        <img src={process.env.PUBLIC_URL + "/condolence-memorial.jpg"} alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[72%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/95 via-ink/70 to-ink/25" aria-hidden="true" />
        <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-24">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold">Condolence services in Karnataka</p>
          <h1 className="mt-5 max-w-2xl font-serif text-4xl leading-[1.05] tracking-tight sm:text-6xl">Funeral &amp; <em className="text-gold">remembrance</em> services</h1>
          <p className="mt-4 max-w-lg leading-relaxed text-ivory/80">
            Find local help with immediate arrangements, last rites and memorial gatherings.
            Customs vary by family. Confirm the details and availability directly with your provider.
          </p>
          <form onSubmit={(event) => { event.preventDefault(); scrollToProviders(); }}
            className="mt-8 grid max-w-4xl gap-3 rounded-3xl border border-gold/30 bg-ivory/95 p-3 text-sm font-semibold text-pine shadow-xl backdrop-blur-md sm:grid-cols-2 lg:grid-cols-[1fr_0.8fr_1.2fr_auto] lg:items-end lg:rounded-[2rem]">
            <label>Service
              <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All services</option>
                {Object.entries(services).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label>Location
              <select className={field} value={district} onChange={(e) => setDistrict(e.target.value)}>
                <option value="">All Karnataka</option>
                {CITIES.map((city) => <option key={city}>{city}</option>)}
              </select>
            </label>
            <label>Community or caste tradition (optional)
              <input type="search" className={field} value={tradition} onChange={(e) => setTradition(e.target.value)}
                placeholder="e.g. Lingayat, Jain, Catholic" />
            </label>
          <button type="submit" className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-pine px-5 py-3 font-bold text-ivory hover:bg-ink">
              <Search size={16} aria-hidden="true" /> Browse providers
            </button>
          </form>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
      <section className="mt-8" aria-label="Browse condolence services">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {featuredServices.map((service) => (
            <button key={service.id} type="button" onClick={() => setCategory(category === service.id ? "" : service.id)}
              aria-pressed={category === service.id}
              className="overflow-hidden rounded-2xl border border-pine/20 bg-white text-left hover:border-pine aria-pressed:ring-2 aria-pressed:ring-pine">
              <img src={`${service.photo}?auto=format&fit=crop&w=520&h=280&q=78`} alt="" loading="lazy"
                className="h-24 w-full bg-pine/15 object-cover sm:h-32" />
              <span className="block px-3 py-3 text-sm font-semibold">{service.title}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="flex items-center justify-between gap-2">
        <h2 ref={providerHeading} tabIndex={-1} className="scroll-mt-44 font-serif text-2xl">Service providers</h2>
        {(category || district || tradition) && (
          <button className="text-sm underline" onClick={() => {
            setCategory("");
            setDistrict("");
            setTradition("");
          }}>Clear filters</button>
        )}
      </div>
      <div role="status" className="mt-4 text-sm text-sage">
        {demoPreview && <p>Showing fictional sample listings. <Link to="/condolence" className="underline">Back to live providers</Link></p>}
        {!demoPreview && failed && <p>
          {showExamples ? "The provider directory is offline. Showing fictional sample listings for local testing." : "Could not load providers."}{" "}
          <button className="underline" onClick={() => setAttempt((previous) => previous + 1)}>Try again</button>
        </p>}
        {!failed && !visibleProviders && <p>Finding providers.</p>}
        {visibleProviders?.length === 0 && <p>
          {category || district || tradition ? "No matching providers. Try a broader search or clear the filters."
            : "No condolence providers have listed their services yet."}
        </p>}
        {!showExamples && (failed || visibleProviders?.length === 0) && (
          <Link to="/condolence?demo=1" className="mt-2 inline-block underline">Preview sample vendors</Link>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {visibleProviders?.map((vendor) => (
          <article key={vendor.id} className="rounded-2xl border border-pine/15 bg-white p-6">
            <h3 className="font-serif text-2xl">{vendor.name}</h3>
            <p className="my-3 flex items-center gap-1 text-sm text-sage"><MapPin size={15} />{vendor.district}</p>
            <p className="mb-2 text-sm font-semibold">
              {vendor.starting_price > 0 ? `${showExamples ? "Sample price from" : "From"} ${inr(vendor.starting_price)}` : "Price on request"}
            </p>
            <p>{vendor.categories.filter(isService).map(categoryName).join(" · ")}</p>
            {vendor.categories.some(isTradition) && <p className="mt-3 break-words text-sm text-sage">
              Traditions supported — {vendor.categories.filter(isTradition).map(categoryName).join(", ")}
            </p>}
            {showExamples ? (
              <details className="mt-4 rounded-xl border border-pine/15 p-3">
                <summary className="cursor-pointer text-sm font-semibold">View sample services</summary>
                <ul className="mt-3 space-y-2">
                  {vendor.categories.filter(isService).map((id, index) => (
                    <li key={id} className="flex flex-wrap items-center justify-between gap-2 border-t border-pine/10 pt-2 text-sm">
                      <span>{categoryName(id)} <small className="block text-sage">
                        {index === 0 ? `Sample price ${inr(vendor.starting_price)}` : "Sample custom quote"}
                      </small></span>
                      <button type="button" className="rounded-full bg-pine px-3 py-2 text-xs font-semibold text-ivory"
                        aria-label={`Add ${categoryName(id)} to basket`}
                        onClick={() => {
                          addItem({ vendor_id: vendor.id, vendor_name: vendor.name, title: categoryName(id), price: index === 0 ? vendor.starting_price : 0, demo: true });
                          setOpen(true);
                        }}>
                        Add to basket
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <Link to={"/condolence/vendor/" + vendor.id} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold underline"
                aria-label={"View profile for " + vendor.name}>
                View provider <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            )}
          </article>
        ))}
      </div>
      </div>
    </main>
  );
}
