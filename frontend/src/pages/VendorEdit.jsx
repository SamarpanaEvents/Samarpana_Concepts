import { CITIES } from "../lib/locations";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Loader2, Save, X } from "lucide-react";
import { api, formatApiError, inr } from "../lib/api";
import CondolenceFields from "../components/CondolenceFields";
import VendorModes from "../components/VendorModes";
import { loadCelebrationCategories } from "../lib/celebrationCategories";
import { categoryName, isCelebrationCategory, isService, isTradition, selectedVendorCategories } from "../lib/condolence";
import { Eyebrow } from "../components/Reveal";

export default function VendorEdit() {
  const [cats, setCats] = useState(null);
  const [form, setForm] = useState(null);
  const [traditions, setTraditions] = useState("");
  const [modes, setModes] = useState({ celebrations: true, condolence: false });
  const [legacyUncategorized, setLegacyUncategorized] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadCelebrationCategories().then(setCats);
    api.get("/vendor/profile").then((r) => {
      const categories = r.data.categories || [];
      const condolence = categories.some(isService);
      const celebrations = categories.some(isCelebrationCategory);
      setModes({ celebrations: celebrations || !condolence, condolence });
      setLegacyUncategorized(!celebrations && !condolence);
      setTraditions(categories.filter(isTradition).map(categoryName).join(", "));
      setForm(r.data);
    }).catch((e) => toast.error(formatApiError(e.response?.data?.detail)));
  }, []);

  if (!form) return <main className="py-32 text-center text-sage" data-testid="vendor-edit-loading">Loading your profile…</main>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setNum = (k) => (e) => setForm({ ...form, [k]: parseFloat(e.target.value) || 0 });
  const setGallery = (e) => setForm({ ...form, gallery: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) });

  const toggleCat = (id) => {
    const categories = form.categories || [];
    setForm({ ...form, categories: categories.includes(id) ? categories.filter((c) => c !== id) : [...categories, id] });
  };

  const setPkg = (i, k, v) => {
    const pkgs = [...(form.packages || [])];
    pkgs[i] = { ...pkgs[i], [k]: v };
    setForm({ ...form, packages: pkgs });
  };
  const addPkg = () => setForm({ ...form, packages: [...(form.packages || []), { id: `pkg-${Date.now()}`, title: "", price: 0, features: [""] }] });
  const removePkg = (i) => setForm({ ...form, packages: (form.packages || []).filter((_, x) => x !== i) });

  const save = async (e) => {
    e.preventDefault();
    let categories;
    try {
      categories = selectedVendorCategories(form.categories || [], modes, traditions, legacyUncategorized);
    } catch (error) {
      toast.error(error.message);
      return;
    }
    setBusy(true);
    try {
      await api.patch("/vendor/profile", { ...form, categories });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3 text-sm outline-none focus:border-gold";

  return (
    <main className="pt-14 pb-24" data-testid="vendor-edit-page">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <Eyebrow>Edit profile</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-pine">{form.name}</h1>
        <p className="mt-2 text-sm text-sage">Changes go live on your public listing the moment you save.</p>

        <form onSubmit={save} className="mt-10 space-y-8">
          <section className="space-y-4 rounded-3xl border border-gold/25 bg-white p-7">
            <h2 className="font-serif text-2xl font-semibold text-pine">Basics</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input placeholder="Business name" data-testid="edit-name" value={form.name || ""} onChange={set("name")} className={field} />
              <input placeholder="Tagline" data-testid="edit-tagline" value={form.tagline || ""} onChange={set("tagline")} className={field} />
            </div>
            <textarea rows={3} placeholder="About your work" data-testid="edit-about" value={form.about || ""} onChange={set("about")} className={field} />
            <div className="grid gap-4 sm:grid-cols-2">
              <select data-testid="edit-district" value={form.district || ""} onChange={set("district")} className={field}>
                {CITIES.map((d) => <option key={d}>{d}</option>)}
              </select>
              <input placeholder="Pincode" data-testid="edit-pincode" value={form.pincode || ""} onChange={set("pincode")} className={field} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <input type="number" placeholder="Years in the craft" data-testid="edit-years" value={form.years || ""} onChange={setNum("years")} className={field} />
              <input placeholder="Typical response time" data-testid="edit-response-time" value={form.response_time || ""} onChange={set("response_time")} className={field} />
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-gold/25 bg-white p-7">
            <VendorModes modes={modes} setModes={setModes} />
            {modes.celebrations && <div>
              <h2 className="mb-2 text-sm font-semibold text-pine">Celebrations categories</h2>
              <div className="flex flex-wrap gap-2">
              {!cats && <p role="status" className="text-sm text-sage">Loading categories…</p>}
              {cats?.map((c) => {
                const on = (form.categories || []).includes(c.id);
                return (
                  <button key={c.id} type="button" data-testid={`edit-category-${c.id}`}
                    onClick={() => toggleCat(c.id)}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-300 ${on ? "border-pine bg-pine text-ivory" : "border-gold/30 bg-ivory text-pine hover:border-gold"}`}>
                    {c.title}
                  </button>
                );
              })}
              </div>
            </div>}
            {modes.condolence && <CondolenceFields categories={form.categories || []} toggle={toggleCat} traditions={traditions} setTraditions={setTraditions} />}
          </section>

          <section className="space-y-4 rounded-3xl border border-gold/25 bg-white p-7">
            <h2 className="font-serif text-2xl font-semibold text-pine">Pricing</h2>
            <input type="number" placeholder="Starting price (₹)" data-testid="edit-starting-price" value={form.starting_price || ""} onChange={setNum("starting_price")} className={field} />
            <div className="space-y-4">
              {(form.packages || []).map((p, i) => (
                <div key={p.id || i} className="rounded-2xl border border-gold/20 bg-ivory p-5" data-testid={`edit-package-${i}`}>
                  <div className="flex items-start justify-between gap-3">
                    <input placeholder="Package title" value={p.title} onChange={(e) => setPkg(i, "title", e.target.value)} className={field} data-testid={`edit-package-title-${i}`} />
                    <button type="button" onClick={() => removePkg(i)} aria-label="Remove package" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-verm hover:bg-verm/10">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <input type="number" placeholder="Price (₹)" value={p.price || ""} onChange={(e) => setPkg(i, "price", parseFloat(e.target.value) || 0)} className={`${field} mt-3`} data-testid={`edit-package-price-${i}`} />
                  <input placeholder="Features, comma-separated" value={(p.features || []).join(", ")} onChange={(e) => setPkg(i, "features", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} className={`${field} mt-3`} />
                </div>
              ))}
              <button type="button" onClick={addPkg} data-testid="edit-add-package"
                className="w-full rounded-2xl border border-dashed border-gold/50 py-4 text-sm font-semibold text-golddeep hover:bg-goldsoft/50 transition-colors">
                + Add a package
              </button>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-gold/25 bg-white p-7">
            <h2 className="font-serif text-2xl font-semibold text-pine">Photos</h2>
            <input placeholder="Hero image URL" data-testid="edit-image" value={form.image || ""} onChange={set("image")} className={field} />
            <textarea rows={3} placeholder="Gallery image URLs, comma-separated" value={(form.gallery || []).join(", ")} onChange={setGallery} className={field} />
          </section>

          <button type="submit" disabled={busy} data-testid="edit-save"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-pine px-8 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4" /> Save profile</>}
          </button>
        </form>
      </div>
    </main>
  );
}
