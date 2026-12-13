# Samarpana Concepts

Samarpana Concepts is a Karnataka-focused marketplace for event and catering services. Customers can browse vendors and track enquiries. Vendors can respond to enquiries and negotiate with customers from their dashboard.

The frontend uses React and CRACO. The FastAPI backend connects to PostgreSQL using Psycopg. Supabase can host the database, and the backend handles application sign-in.

## Set up Supabase

1. Create a Supabase project for development, or use an existing development project.
2. For an empty database, open **SQL Editor** in Supabase and run [backend/schema.sql](backend/schema.sql). It creates the `samarpana` schema and includes the current enquiry tracking changes.
3. In the Supabase dashboard, select **Connect → Session pooler** and copy the PostgreSQL URI. Replace the password placeholder with the database password. Percent-encode reserved characters in the password when inserting it into the URI. See the [Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres).
4. Set the URI as `DATABASE_URL` in `backend/.env` for local development or in the backend host's private environment settings for deployment.

Keep database credentials and authentication secrets out of Git and frontend configuration.

## Run locally

Install Python, Node.js, and Yarn Classic. From the repository root, create `backend/.env` with the following settings. Replace the placeholder values locally.

```dotenv
DATABASE_URL=<Supabase PostgreSQL connection URI>
JWT_SECRET=<random development signing secret>
EMERGENT_EMAIL_KEY=<email provider key>
EMAIL_FROM_NAME=Samarpana Concepts
FRONTEND_URL=http://localhost:3000
CORS_ORIGINS=http://localhost:3000
```

The backend reads `EMERGENT_EMAIL_KEY` and `EMAIL_FROM_NAME` at startup. To load sample categories and vendors into an empty development database, add `SAMARPANA_SEED_SAMPLE_DATA=true` before starting the backend.

In PowerShell, start the backend from the repository root.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn server:app --app-dir backend --reload
```

Open [the API health endpoint](http://localhost:8000/api/health). A response of `{"status":"ok"}` confirms the backend can query the database.

Create `frontend/.env` with `REACT_APP_BACKEND_URL=http://localhost:8000`. In another terminal, run the following from the repository root.

```powershell
cd frontend
yarn install --frozen-lockfile
yarn start
```

Open [the local frontend](http://localhost:3000). Run `yarn build` from `frontend` to check the production build.

## Test Condolence enquiries and quotes

For an end-to-end Condolence demo, point the backend at a development database and set `SAMARPANA_SEED_SAMPLE_DATA=true` and `SAMARPANA_DEMO_VENDOR_PASSWORD` to a private test password before startup. This adds the demo providers even if the database already has celebration vendors. The password is used when creating the demo accounts for the first time.

Sign in as a customer and send an enquiry from a demo provider's profile or from the enquiry basket. In a separate browser session, sign in as `demo-condolence-coffins@example.com` with the test password to send a quote for the Coffin Box Supplier. For the other listings, use the provider ID from the profile URL followed by `@example.com`. The customer can accept, decline, or counter the quote under **My Enquiries**.

## Configure sign-in and password recovery

- Google sign-in uses `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, and `FRONTEND_URL` in the backend. Register the exact callback URL ending in `/api/auth/google/callback` with Google.
- Password reset emails can use Brevo with `BREVO_API_KEY` and `BREVO_SENDER_EMAIL`. Set `FRONTEND_URL` to the frontend origin used in the reset link.

## Upgrade an existing database

If the database is already on the previous schema, run [backend/enquiry_negotiation_migration.sql](backend/enquiry_negotiation_migration.sql) before deploying the backend with customer enquiry tracking. It adds the customer identifier and lookup index to `samarpana.enquiries`. For an older database, check which preceding migrations it still needs before upgrading.

In production, the frontend uses same-origin `/api` requests. [frontend/vercel.json](frontend/vercel.json) forwards those requests to the hosted backend. After deployment, check `/api/health` on the app origin and verify that a signed-in customer can open **My Enquiries**.
