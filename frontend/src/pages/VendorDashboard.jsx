import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CalendarDays, CheckCircle2, Clock, Inbox, MapPin, Pencil, Phone, XCircle } from "lucide-react";
import { api, formatApiError, inr } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Eyebrow } from "../components/Reveal";

const CHIP = {
  pending: "bg-goldsoft text-golddeep",
  accepted: "bg-fern/10 text-fern",
  declined: "bg-verm/10 text-verm",
};

export default function VendorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    api.get("/vendor/dashboard").then((r) => setData(r.data)).catch((e) => toast.error(formatApiError(e.response?.data?.detail)));
  }, []);

  const setStatus = async (enquiryId, itemId, status) => {
    setBusyId(itemId);
    try {
      await api.patch("/vendor/enquiries/status", { enquiry_id: enquiryId, item_id: itemId, status });
      setData((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => e.id !== enquiryId ? e : {
          ...e, items: e.items.map((i) => i.id !== itemId ? i : { ...i, status }),
        }),
      }));
      toast.success(status === "accepted" ? "Marked as accepted" : "Marked as declined");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusyId("");
    }
  };

  if (!data) return <main className="py-32 text-center text-sage" data-testid="vendor-dashboard-loading">Loading dashboard…</main>;

  const { vendor, enquiries } = data;
  const counts = enquiries.reduce((acc, e) => {
    e.items.forEach((i) => { acc[i.status] = (acc[i.status] || 0) + 1; });
    return acc;
  }, { pending: 0, accepted: 0, declined: 0 });

  return (
    <main className="pt-14 pb-24" data-testid="vendor-dashboard">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <Eyebrow>Vendor dashboard</Eyebrow>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-pine">{vendor.name}</h1>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-4 py-2 text-xs font-semibold text-pine">
              <MapPin className="h-3.5 w-3.5 text-golddeep" /> {vendor.district}
            </span>
          </div>
          <div className="flex gap-2.5">
            <Link to="/vendor-edit" data-testid="dashboard-edit-profile"
              className="inline-flex items-center gap-2 rounded-full border border-pine/25 px-5 py-3 text-xs font-bold uppercase tracking-widest text-pine hover:bg-pine hover:text-ivory transition-colors">
              <Pencil className="h-4 w-4" /> Edit profile
            </Link>
            <Link to="/vendor-calendar" data-testid="dashboard-calendar"
              className="inline-flex items-center gap-2 rounded-full bg-pine px-5 py-3 text-xs font-bold uppercase tracking-widest text-ivory hover:bg-ink transition-colors">
              <CalendarDays className="h-4 w-4" /> Availability
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          {[["Pending", counts.pending || 0, "text-golddeep"], ["Accepted", counts.accepted || 0, "text-fern"], ["Declined", counts.declined || 0, "text-verm"]].map(([label, val, color]) => (
            <div key={label} className="rounded-3xl border border-gold/25 bg-white px-6 py-5 text-center" data-testid={`dashboard-stat-${label.toLowerCase()}`}>
              <p className={`font-serif text-3xl font-semibold ${color}`}>{val}</p>
              <p className="mt-1 text-[11px] uppercase tracking-widest text-sage">{label}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-14 flex items-center gap-2 font-serif text-2xl font-semibold text-pine">
          <Inbox className="h-5 w-5 text-gold" /> Enquiries
        </h2>

        {enquiries.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-gold/40 bg-sand/40 py-16 text-center" data-testid="vendor-dashboard-empty">
            <Inbox className="mx-auto h-10 w-10 text-gold/50" strokeWidth={1.3} />
            <p className="mt-3 font-serif text-xl text-pine">No enquiries yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-sage">When a family adds one of your packages to an enquiry, it appears here instantly.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {enquiries.map((e) => (
              <div key={e.id} className="rounded-3xl border border-gold/25 bg-white p-6" data-testid={`vendor-enquiry-card-${e.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-serif text-xl font-semibold text-pine">{e.name}</p>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-sage">
                      <a href={`tel:${e.phone}`} className="flex items-center gap-1.5 font-semibold text-pine hover:text-golddeep"><Phone className="h-3.5 w-3.5" />{e.phone}</a>
                      {e.event_date && <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-golddeep" />{e.event_date}</span>}
                      {e.district && <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-golddeep" />{e.district}</span>}
                      <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-golddeep" />{(e.created_at || "").slice(0, 10)}</span>
                    </div>
                  </div>
                  <span className="rounded-full bg-sand px-3 py-1.5 font-mono text-[10px] tracking-widest text-golddeep">{e.id}</span>
                </div>
                {e.notes && <p className="mt-3 rounded-2xl bg-sand/60 px-4 py-3 text-sm leading-relaxed text-body/85">“{e.notes}”</p>}

                <div className="mt-4 space-y-3">
                  {e.items.map((i) => (
                    <div key={i.id || i.title} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/20 bg-ivory px-4 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-body">{i.title}</p>
                        <p className="text-xs text-sage">{i.price ? `from ${inr(i.price)}` : "Custom quote"}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest ${CHIP[i.status] || CHIP.pending}`} data-testid={`item-status-${i.id}`}>
                          {i.status || "pending"}
                        </span>
                        {i.status !== "accepted" && (
                          <button data-testid={`item-accept-${i.id}`} disabled={busyId === i.id} onClick={() => setStatus(e.id, i.id, "accepted")}
                            className="flex items-center gap-1.5 rounded-full bg-fern px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-ivory hover:bg-pine transition-colors disabled:opacity-50">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                          </button>
                        )}
                        {i.status !== "declined" && (
                          <button data-testid={`item-decline-${i.id}`} disabled={busyId === i.id} onClick={() => setStatus(e.id, i.id, "declined")}
                            className="flex items-center gap-1.5 rounded-full border border-verm/40 px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-verm hover:bg-verm hover:text-ivory transition-colors disabled:opacity-50">
                            <XCircle className="h-3.5 w-3.5" /> Decline
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-10 text-center text-xs text-sage">Signed in as {user?.email}</p>
      </div>
    </main>
  );
}
