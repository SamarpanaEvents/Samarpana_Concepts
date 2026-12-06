# PRD — Samarpana Concepts (Eventkompany clone)

## Original problem statement
Clone https://eventkompany.com/ — a Karnataka event-vendor marketplace. User choices (answered via ask_human):
- Scope: **Full marketplace flow** — search by city, enquiries, cart (working backend + sample data)
- Content: same layout/structure, **rewritten text + freshly sourced images**
- Branding: different placeholder brand — **"Samarpana Concepts"**
- Art direction mandate: Awwwards-level kinetic hero (masked line reveal), bento categories, slow editorial marquee, framer-motion reveals + lenis smooth scroll, parallax hero, original SVG logo/favicon.

## Architecture
- **Backend** `/app/backend/server.py` + `seed_data.py`: FastAPI + Motor (MongoDB `test_database`). Collections: `categories` (16), `vendors` (30, with packages/reviews/gallery), `enquiries`, `vendor_leads`. Seed runs on startup only if collections are empty (idempotent).
- **Frontend** `/app/frontend/src`: React 19 + framer-motion 11 + lenis. Pages: Home, Services (all categories), CategoryPage (`/services/:slug`, slug `all` supported), VendorProfile (`/vendor/:id`), VendorRegister (`/register`). Cart = localStorage context + slide-over drawer → POST /api/enquiries.
- **APIs**: GET /api/health, /api/categories, /api/cities, /api/vendors (?category&district&q&featured), /api/vendors/{id}; POST /api/enquiries (validated 422), /api/vendor-leads.
- Design system: temple-green (#08281E/#0D3B2E), Kasavu ivory (#FAF6EE), antique gold (#C59B27), vermilion CTA; Cormorant Garamond serif + Plus Jakarta Sans + JetBrains Mono eyebrows; grain overlay, clip-frames, marquee 42s.

## User personas
- **Family planning a wedding** (primary): browses categories, filters by district, adds packages to basket, sends one combined enquiry.
- **Event vendor** (secondary): registers via lead form to receive qualified enquiries.
- **Concierge/platform owner** (implied): receives enquiries + leads in MongoDB.

## Core requirements (static)
Search by city/pincode; 16 categories; vendor profiles with packages & reviews; enquiry cart with combined submission; vendor registration; stats band; planning tools (muhurtham list + budget estimator); vendor spotlight; footer/nav with mobile menu.

## Implemented (2026-12-05)
- Full backend with seeded sample data (30 vendors, 16 categories, 10 districts).
- Kinetic hero (masked 3-line reveal, ken-burns bg, scroll parallax, floating stat pill), category select + city/pincode search, popular-city chips.
- Slow gold-glyph editorial marquee; count-up stats band (240+ / 5,000+ / 16 / 12,800+); 5-card bento + 11 aligned icon tiles + explore tile.
- Offers (3 clipped-frame cards); Muhurtham Finder (8 sample dates); interactive Budget Estimator (guest slider + service toggles, animated total); 3-step process.
- Vendor spotlight (featured from API) + vendor CTA band; footer.
- Category pages with district chips + search text; vendor profile (stats, gallery, packages → basket, quick enquiry); enquiry drawer with success state; vendor register form with success state.
- Verified via curl (all endpoints incl. 422 validation) and screenshots (desktop 1440 + mobile 390, all major flows).
- Auth (2026-12-05): JWT email/password (httpOnly cookies, 15min access + 7d refresh, 5-fail/15min lockout) + Emergent Google sign-in (session_id exchange, session_token). Roles: family, vendor, admin. Seeded admin + demo users.
- Family shortlists (2026-12-05): heart on every vendor card → POST /api/favorites/toggle; server-persisted /shortlists page; basket server-synced per account (/api/basket) so it returns on re-login.
- Vendor dashboard (2026-12-05): /vendor-dashboard shows per-vendor enquiries with pending/accepted/declined counts; PATCH /api/vendor/enquiries/status marks each enquiry item. Vendor accounts created only via concierge approval of a lead (POST /api/concierge/leads/{id}/approve) which returns a one-time temp password.
- Enquiry alerts (2026-12-05): POST /api/enquiries triggers background task → managed-Resend email (guardrail-gated, server-side template) to OWNER_EMAIL + CallMeBot WhatsApp to CALLMEBOT_PHONE; audit written to notification_logs. Wiring verified end-to-end; email reaches proxy (returns id with real inbox) but placeholder owner inbox is undeliverable by design, and WhatsApp is skipped until the owner activates CallMeBot with a real key.
- Concierge panel (2026-12-05): /concierge — admin lists vendor applications, approves them (creates vendor profile + account), and watches latest enquiries.
- Vendor profile editing (2026-12-05): /vendor-edit — vendors update basics, categories, starting price, packages, and photos via GET/PATCH /api/vendor/profile; saves go live on the public listing immediately.
- Availability calendar (2026-12-05): /vendor-calendar — vendors block booked dates (GET/PUT /api/vendor/availability, blocked_dates per vendor); public GET /api/vendors/{id}/availability; submitting an enquiry with an event date auto-blocks that date for the vendor; the public vendor profile shows an unavailable warning when a chosen date is already booked.
- Verified end-to-end (curl + browser): family login → shortlist add/persist → basket sync; vendor login → dashboard → accept/decline an enquiry item; concierge login → lead approve → account + temp password; enquiry → notification audit.

## Backlog
- P0: —
- P1: wire a real OWNER_EMAIL inbox and activate CallMeBot (real CALLMEBOT_PHONE + API key) so WhatsApp/email alerts actually deliver; real vendor photo galleries.
- P2: booking confirmation flow tied to the calendar (auto-confirm + deposit); live muhurtham API; payments.

## Next tasks
1. Owner provides real alert email + activates CallMeBot (number with country code + API key) → WhatsApp/email alerts go live.
2. Booking confirmation flow — auto-confirm a date on acceptance and take a token deposit.
3. Swap sample vendors for the real Karnataka roster.
4. Live muhurtham dates from a panchangam API.
