import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { Reveal, Eyebrow } from "../components/Reveal";
import VendorCard from "../components/VendorCard";

export default function CategoryPage() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState(null);
  const [districts, setDistricts] = useState([]);
  const district = params.get("district") || "All Karnataka";
  const q = params.get("q") || "";

  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data)).catch(() => {});
    api.get("/cities").then((r) => setDistricts(r.data)).catch(() => {});
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    setVendors(null);
    const query = { condolence: false };
    if (slug !== "all") query.category = slug;
    if (district !== "All Karnataka") query.district = district;
    if (q) query.q = q;
    api.get("/vendors", { params: query }).then((r) => setVendors(r.data)).catch(() => setVendors([]));
  }, [slug, district, q]);

  const cat = categories.find((c) => c.id === slug);
  const title = slug === "all" ? "Every vendor, every area" : cat?.title || "Vendors";
  const sub = slug === "all"
    ? "Browse verified event professionals across Karnataka — filter by area to see who's near you."
    : cat?.blurb || "Verified event professionals across Karnataka.";

  const setDistrict = (d) => {
    const next = new URLSearchParams(params);
    if (d === "All Karnataka") next.delete("district"); else next.set("district", d);
    setParams(next, { replace: true });
  };

  return (
    <main className="pt-14 pb-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow>{slug === "all" ? "Browse vendors" : "Category"}</Eyebrow>
          <h1 className="mt-3 font-serif text-4xl sm:text-6xl font-medium tracking-tight text-pine text-balance">{title}</h1>
          <p className="mt-3 max-w-xl text-sm sm:text-base text-sage">{sub}</p>
          {slug === "all" && q && (
            <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-golddeep">Showing results for “{q}”</p>
          )}
        </Reveal>

        <div className="no-scrollbar mt-9 flex gap-2 overflow-x-auto pb-2" data-testid="district-filter-row">
          {["All Karnataka", ...districts].map((d) => (
            <button key={d} data-testid={`district-chip-${d.toLowerCase().replace(/[^a-z]+/g, "-")}`} onClick={() => setDistrict(d)}
              className={`shrink-0 rounded-full border px-4.5 px-5 py-2.5 text-xs font-semibold tracking-wide transition-all duration-300 ${district === d ? "border-pine bg-pine text-ivory" : "border-gold/30 bg-white text-pine hover:border-gold"}`}>
              {d}
            </button>
          ))}
        </div>

        {vendors === null ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => <div key={i} className="h-96 animate-pulse rounded-3xl bg-sand/70" />)}
          </div>
        ) : vendors.length === 0 ? (
          <div className="mt-16 rounded-3xl border border-dashed border-gold/40 bg-sand/40 py-20 text-center" data-testid="vendors-empty-state">
            <p className="font-serif text-2xl text-pine">No vendors here yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-sage">
              Try another area, or clear your search — new professionals join Samarpana every week.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-8 text-xs font-bold uppercase tracking-widest text-sage" data-testid="vendors-count">{vendors.length} vendors found</p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vendors.map((v, i) => <VendorCard key={v.id} vendor={v} cats={Object.fromEntries(categories.map((c) => [c.id, c.title]))} delay={(i % 3) * 0.07} />)}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
