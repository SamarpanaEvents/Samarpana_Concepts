import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../lib/api";
import { isService, services } from "../lib/condolence";
import { filterCondolenceExamples } from "../lib/condolenceExamples";
import { CITIES } from "../lib/locations";
import VendorCard from "../components/VendorCard";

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
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [tradition, setTradition] = useState("");
  const [vendors, setVendors] = useState(null);
  const [failed, setFailed] = useState(false);
  const [directoryEmpty, setDirectoryEmpty] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [searchParams] = useSearchParams();
  const demoPreview = searchParams.get("demo") === "1";
  const showExamples = demoPreview || failed || directoryEmpty;
  const visibleProviders = showExamples ? filterCondolenceExamples(category, district, tradition) : vendors;

  useEffect(() => {
    if (demoPreview) return;
    const controller = new AbortController();
    setFailed(false);
    setDirectoryEmpty(false);
    setVendors(null);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/vendors", {
          params: { condolence: true, category, district, tradition, limit: 200 },
          signal: controller.signal,
          timeout: 5000,
        });
        const matches = data.filter((v) => v.categories.some(isService));
        let empty = matches.length === 0;
        if (empty && (category || district || tradition.trim())) {
          const { data: directory } = await api.get("/vendors", {
            params: { condolence: true, limit: 200 },
            signal: controller.signal,
            timeout: 5000,
          });
          empty = !directory.some((vendor) => vendor.categories.some(isService));
        }
        if (!controller.signal.aborted) {
          setDirectoryEmpty(empty);
          setVendors(matches);
        }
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
            <button key={service.id} type="button" onClick={() => { setCategory(category === service.id ? "" : service.id); scrollToProviders(); }}
              aria-pressed={category === service.id}
              className="group relative isolate min-h-36 overflow-hidden rounded-3xl bg-pine text-left text-ivory aria-pressed:ring-2 aria-pressed:ring-pine md:min-h-48">
              <img src={`${service.photo}?auto=format&fit=crop&w=520&h=280&q=78`} alt="" loading="lazy"
                className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform group-hover:scale-105" />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/50 to-transparent" aria-hidden="true" />
              <span className="absolute inset-x-0 bottom-0 p-4 font-serif text-xl font-semibold">{service.title}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="mt-10 flex items-center justify-between gap-2">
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
          The provider directory is offline. Showing sample vendors.{" "}
          <button className="underline" onClick={() => setAttempt((previous) => previous + 1)}>Try again</button>
        </p>}
        {!demoPreview && directoryEmpty && <p>Showing sample vendors until live providers are available.</p>}
        {!visibleProviders && <p>Finding providers.</p>}
        {visibleProviders?.length === 0 && <p>
          {category || district || tradition ? "No matching providers. Try a broader search or clear the filters."
            : "No condolence providers have listed their services yet."}
        </p>}
      </div>
      {!visibleProviders && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-96 animate-pulse rounded-3xl bg-sand/70" />)}
        </div>
      )}
      {visibleProviders?.length > 0 && (
        <>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-sage">{visibleProviders.length} providers found</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProviders.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} condolence demo={showExamples} />
            ))}
          </div>
        </>
      )}
      </div>
    </main>
  );
}
