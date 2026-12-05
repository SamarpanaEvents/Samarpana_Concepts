import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { api } from "../lib/api";
import { useFavorites } from "../context/FavoritesContext";
import VendorCard from "../components/VendorCard";
import { Eyebrow, Reveal } from "../components/Reveal";

export default function Shortlists() {
  const { vendors, refresh } = useFavorites();
  const [cats, setCats] = useState({});

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    api.get("/categories").then((r) => setCats(Object.fromEntries(r.data.map((c) => [c.id, c.title])))).catch(() => {});
  }, []);

  return (
    <main className="pt-14 pb-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow>Your shortlist</Eyebrow>
          <h1 className="mt-3 font-serif text-4xl sm:text-6xl font-medium tracking-tight text-pine">
            Saved with a <em className="italic text-golddeep">heart</em>
          </h1>
          <p className="mt-3 max-w-xl text-sm sm:text-base text-sage">Every vendor you've hearted, ready whenever you are.</p>
        </Reveal>

        {vendors.length === 0 ? (
          <div className="mt-14 rounded-3xl border border-dashed border-gold/40 bg-sand/40 py-20 text-center" data-testid="shortlists-empty">
            <Heart className="mx-auto h-12 w-12 text-gold/50" strokeWidth={1.3} />
            <p className="mt-4 font-serif text-2xl text-pine">No saved vendors yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-sage">Tap the heart on any vendor card and they'll be waiting for you here.</p>
            <a href="/services/all" className="mt-6 inline-block rounded-full bg-pine px-7 py-3 text-sm font-semibold text-ivory hover:bg-ink">Browse vendors</a>
          </div>
        ) : (
          <>
            <p className="mt-8 text-xs font-bold uppercase tracking-widest text-sage" data-testid="shortlists-count">{vendors.length} saved</p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vendors.map((v, i) => <VendorCard key={v.id} vendor={v} cats={cats} delay={(i % 3) * 0.07} />)}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
