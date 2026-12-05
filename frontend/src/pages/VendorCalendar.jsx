import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Loader2, Save } from "lucide-react";
import { api, formatApiError } from "../lib/api";
import { Eyebrow } from "../components/Reveal";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function VendorCalendar() {
  const [blocked, setBlocked] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const today = new Date();
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });

  useEffect(() => {
    api.get("/vendor/availability").then((r) => { setBlocked(r.data.blocked_dates || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const firstDow = (y, m) => new Date(y, m, 1).getDay();

  const toggle = (date) => {
    setBlocked((p) => (p.includes(date) ? p.filter((x) => x !== date) : [...p, date]));
  };

  const save = async () => {
    setBusy(true);
    try {
      await api.put("/vendor/availability", { blocked_dates: blocked });
      toast.success("Availability saved");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  const prev = () => setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 }));
  const next = () => setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 }));

  const cells = [];
  for (let i = 0; i < firstDow(view.y, view.m); i++) cells.push(null);
  for (let d = 1; d <= daysInMonth(view.y, view.m); d++) cells.push(d);

  if (loading) return <main className="py-32 text-center text-sage" data-testid="calendar-loading">Loading calendar…</main>;

  return (
    <main className="pt-14 pb-24" data-testid="vendor-calendar-page">
      <div className="mx-auto max-w-xl px-5 sm:px-8">
        <Eyebrow>Availability</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-pine">Block your dates</h1>
        <p className="mt-2 text-sm text-sage">Click days you're already booked. Families see these as unavailable and can't request them.</p>

        <div className="mt-10 rounded-3xl border border-gold/25 bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <button onClick={prev} data-testid="cal-prev" className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-pine hover:bg-sand">‹</button>
            <p className="font-serif text-2xl font-semibold text-pine">{MONTHS[view.m]} {view.y}</p>
            <button onClick={next} data-testid="cal-next" className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-pine hover:bg-sand">›</button>
          </div>
          <div className="mt-6 grid grid-cols-7 gap-1.5 text-center">
            {DAYS.map((d) => <span key={d} className="text-[10px] font-bold uppercase tracking-widest text-sage py-1">{d}</span>)}
            {cells.map((d, i) => {
              if (d === null) return <span key={`e${i}`} />;
              const date = iso(view.y, view.m, d);
              const isBlocked = blocked.includes(date);
              const isPast = date < iso(today.getFullYear(), today.getMonth(), today.getDate());
              return (
                <button key={date} type="button" data-testid={`cal-day-${date}`} disabled={isPast} onClick={() => toggle(date)}
                  className={`aspect-square rounded-xl text-sm font-semibold transition-all duration-200 ${isPast ? "text-sage/30 cursor-not-allowed" : isBlocked ? "bg-verm text-ivory hover:bg-[#a82222]" : "text-body hover:bg-goldsoft"}`}>
                  {d}
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex items-center gap-5 text-xs text-sage">
            <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-verm" /> Blocked / booked</span>
            <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded border border-gold/40" /> Available</span>
          </div>
          <p className="mt-4 text-xs text-sage"><span className="font-bold text-pine">{blocked.length}</span> date{blocked.length === 1 ? "" : "s"} blocked</p>
        </div>

        <button onClick={save} disabled={busy} data-testid="calendar-save"
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-pine px-8 py-4 text-sm font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4" /> Save availability</>}
        </button>
      </div>
    </main>
  );
}
