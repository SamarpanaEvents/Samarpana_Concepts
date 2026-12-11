import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import EnquiryNegotiation from "../components/EnquiryNegotiation";
import { api, formatApiError } from "../lib/api";

export default function MyEnquiries() {
  const [enquiries, setEnquiries] = useState(null);
  const [error, setError] = useState("");
  const requests = useRef({ version: 0 });

  const refresh = useCallback(async () => {
    const version = ++requests.current.version;
    try {
      const { data } = await api.get("/enquiries/mine");
      if (version !== requests.current.version) return;
      setEnquiries(data.enquiries);
      setError("");
    } catch (err) {
      if (version === requests.current.version) setError(formatApiError(err.response?.data?.detail));
    }
  }, []);

  useEffect(() => {
    const activeRequests = requests.current;
    refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      activeRequests.version++;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  const updateItem = (enquiryId, item) => {
    setEnquiries((prev) => prev.map((enquiry) => enquiry.id !== enquiryId ? enquiry : {
      ...enquiry, items: enquiry.items.map((previous) => previous.id === item.id ? item : previous),
    }));
    refresh();
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-14 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl text-pine">My enquiries</h1>
        <button type="button" onClick={refresh} className="text-sm font-semibold text-pine underline">Refresh enquiries</button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-verm">{error}</p>}
      {!enquiries && !error && <p className="mt-6 text-sage">Loading enquiries…</p>}
      {enquiries?.length === 0 && (
        <div className="mt-6 rounded-3xl border border-gold/25 bg-white p-6">
          <p className="text-pine">Enquiries you send while signed in will appear here.</p>
          <Link to="/services" className="mt-3 inline-block text-sm font-semibold text-pine underline">Browse services</Link>
        </div>
      )}
      <div className="mt-6 space-y-5" aria-live="polite">
        {enquiries?.map((enquiry) => (
          <section key={enquiry.id} className="space-y-3 rounded-3xl border border-gold/25 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-sm text-pine">{enquiry.id}</h2>
              {enquiry.event_date && <p className="text-sm text-sage">Event date {enquiry.event_date}</p>}
            </div>
            {enquiry.items.map((item) => (
              <EnquiryNegotiation key={item.id} enquiry={enquiry} item={item} onUpdate={updateItem} onRefresh={refresh} />
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
