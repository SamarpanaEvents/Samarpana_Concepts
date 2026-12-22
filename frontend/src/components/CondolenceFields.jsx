import { isService, services } from "../lib/condolence";

export default function CondolenceFields({ categories, toggle, traditions, setTraditions }) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-semibold text-pine">Condolence services</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(services).map(([id, name]) => (
          <label key={id} className="flex items-center gap-2 text-sm text-pine">
            <input type="checkbox" className="h-4 w-4 accent-pine" checked={categories.includes(id)}
              onChange={() => toggle(id)} />
            {name}
          </label>
        ))}
      </div>
      {categories.some(isService) && (
        <label className="block text-sm text-pine">
          Traditions and community customs you can support (optional)
          <input className="my-2 w-full rounded-xl border border-gold/30 bg-ivory px-4 py-3"
            value={traditions} onChange={(event) => setTraditions(event.target.value)}
            placeholder="e.g. Lingayat, Tamil Brahmin, Jain, Janazah" maxLength={500} />
          <span className="text-xs text-sage">Separate names with commas. These services appear on your public listing.</span>
        </label>
      )}
    </fieldset>
  );
}
