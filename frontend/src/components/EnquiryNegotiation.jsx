import { useState } from "react";
import { api, formatApiError, inr } from "../lib/api";

const events = {
  quoted: "Vendor sent a quote",
  countered: "Customer sent a counteroffer",
  accepted: "accepted",
  declined: "declined",
};

const button = "rounded-full border border-pine/25 px-4 py-2 text-sm font-semibold text-pine hover:bg-sand disabled:opacity-50";
const field = "block w-full rounded-xl border border-gold/35 bg-white px-3 py-2 text-sm";

export default function EnquiryNegotiation({ enquiry, item, vendor = false, onUpdate, onRefresh }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const history = item.history || [];
  const status = item.status || "pending";
  const latest = history[history.length - 1];
  const canOffer = vendor ? enquiry.tracked && ["pending", "quoted", "countered"].includes(status) : status === "quoted";
  const canAccept = vendor ? ["pending", "countered"].includes(status) : status === "quoted";
  const canDecline = vendor ? ["pending", "quoted", "countered"].includes(status) : status === "quoted";
  const label = vendor ? (status === "pending" ? "Reply with a quote" : "Send revised quote") : "Send counteroffer";

  async function submit(nextStatus, offer = {}) {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.patch(vendor ? "/vendor/enquiries/status" : "/enquiries/mine/status", {
        enquiry_id: enquiry.id, item_id: item.id, revision: history.length, status: nextStatus, ...offer,
      });
      onUpdate(enquiry.id, data.item);
      setEditing(false);
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
      if (err.response?.status === 409) {
        setEditing(false);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gold/20 bg-ivory px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-pine">{item.title}</p>
          {!vendor && <p className="text-sm text-sage">{item.vendor_name || "Vendor"}</p>}
          <p className="text-xs text-sage">{item.price ? `Listed from ${inr(item.price)}` : "Custom quote"}</p>
          {item.offered_price != null && <p className="text-sm font-semibold text-pine">Customer offer {inr(item.offered_price)}</p>}
        </div>
        <span className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-pine" data-testid={`item-status-${item.id}`}>
          {latest ? eventLabel(latest) : ({ accepted: "Vendor accepted", declined: "Vendor declined" }[status] || "Awaiting vendor")}
        </span>
      </div>
      {history.length > 0 && (
        <ol aria-label="Enquiry updates" className="mt-3 space-y-2 border-l border-gold/40 pl-3">
          {history.map((event, index) => (
            <li key={index} className="text-sm text-pine">
              <p className="font-semibold">
                {eventLabel(event)}{event.amount != null && ` · ${inr(event.amount)}`}
              </p>
              {event.details && <p className="whitespace-pre-wrap break-words text-body">{event.details}</p>}
              <time className="text-xs text-sage" dateTime={event.at}>{new Date(event.at).toLocaleString()}</time>
            </li>
          ))}
        </ol>
      )}
      {vendor && item.offered_price != null && status === "pending" && !editing && (
        <label className="mt-3 block text-sm font-semibold text-pine">
          Reply with your decision (optional)
          <textarea className={field} rows={2} maxLength={2000} value={reply} onChange={(event) => setReply(event.target.value)} />
        </label>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {canAccept && <button type="button" className={button} disabled={busy || editing} onClick={() => submit("accepted", { details: reply })}>
          {status === "countered" ? "Accept counteroffer" : status === "quoted" ? "Accept quote" : item.offered_price != null ? "Accept offer" : "Accept enquiry"}
        </button>}
        {canDecline && <button type="button" className={button} disabled={busy || editing} onClick={() => submit("declined", { details: reply })}>Decline</button>}
        {canOffer && <button type="button" className={button} disabled={busy} onClick={() => setEditing(!editing)}>
          {editing ? "Cancel" : label}
        </button>}
      </div>
      {editing && canOffer && (
        <form key={history.length} className="mt-3 space-y-3" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          submit(vendor ? "quoted" : "countered", { amount: Number(form.get("amount")), details: form.get("details") });
        }}>
          <label className="block text-sm font-semibold text-pine">
            Amount (₹)
            <input className={field} name="amount" type="number" min="1" max="1000000000" step="1" required />
          </label>
          <label className="block text-sm font-semibold text-pine">
            Details
            <textarea className={field} name="details" rows="3" maxLength={2000} required />
          </label>
          <button className="rounded-full bg-pine px-4 py-2 text-sm font-semibold text-ivory disabled:opacity-50" disabled={busy}>{label}</button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-verm">{error}</p>}
    </div>
  );
}

function eventLabel(event) {
  if (event.status === "quoted" || event.status === "countered") return events[event.status];
  return `${event.by === "vendor" ? "Vendor" : "Customer"} ${events[event.status]}`;
}
