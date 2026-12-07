# HighLand By Trivora — HIGH GUESTHOUSE (Munnar, Kerala)

A mobile-first direct hotel & farm-stay booking platform for **HIGH GUESTHOUSE** (`Virijapara, Mankulam, Munnar, Idukki Dt., Kerala 685565`) built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Phosphor Icons**, **Figtree** font, **Express 5**, **Prisma**, and **PostgreSQL**.

---

## GST & Tax Compliance Note

- GST is calculated on room rate per room per night:
  - Up to `₹7,500` / night: **5% GST** (`CGST 2.5% + SGST 2.5%`)
  - Above `₹7,500` / night: **18% GST** (`CGST 9% + SGST 9%`)
- Invoices follow sequential India financial year numbering starting April 1 (`HGB/YYYY-YY/0001`), with round-off and GSTIN split.
- **Note:** `Rules checked on 7 December 2026; confirm the current rate with your CA before going live.`

---

## Demo mode

By default, **HighLand By Trivora** runs 100% in browser Demo Mode (`NEXT_PUBLIC_DEMO_MODE="true"` in `.env.local` and `.env.example`) so `npm run dev` alone runs the entire site with zero external API or database dependencies.

### How it works
- All data calls route through `/src/lib/api` (`HighlandApiClient`). In Demo Mode, `/src/lib/api/demoAdapter.ts` stores bookings, rooms, room date blocks, customers, GST invoices, receipts, settings, and notifications in `localStorage` (`hbt_demo_db_v1`, `hbt_demo_session_v1`), and stores compressed JPEG payment screenshots (`<= 1000px` wide) in IndexedDB (`hbt_demo_media`).
- Multi-tab changes synchronize automatically via the browser `storage` event.
- First load automatically seeds the 5 **HIGH GUESTHOUSE** room types, 6 Indian demo customers, 12 demo bookings across all statuses (`PENDING_PAYMENT`, `PAYMENT_SUBMITTED`, `CONFIRMED`, `PAYMENT_REJECTED`, `CANCELLED`, `CHECKED_IN`, `COMPLETED`), generated `DEMO` UPI payment screenshots, and sequential GST invoices (`HGB/2026-27/0001+`).
- Invoices & Payment Receipts generate directly in the browser via `jspdf` (`src/lib/pdf/invoicePdf.ts`) with a print-friendly view (`/invoices/print`).

### Demo accounts
- **Admin Dashboard (`/admin`):** sign in at `/signin` with `highland@admin.com` and any password.
- **User Dashboard (`/dashboard`):** sign in at `/signin` with `highland@gmail.com` (`Demo User`, pre-seeded with 4 bookings) or any other valid email and any password (new emails auto-create a demo account).
- Role resolution lives exclusively in `/src/lib/auth/index.ts`. (Demo role-by-email is not secure and must be replaced with server-verified auth before production launch.)

### How to reset demo data
- Sign in as `highland@admin.com` -> open **Admin Dashboard** -> **Settings** -> click **Reset demo data** and confirm the dialog. This clears browser `localStorage` + `IndexedDB` and re-seeds fresh relative-to-today data.

### How to switch to the real backend later
1. Set `NEXT_PUBLIC_DEMO_MODE="false"` and configure `NEXT_PUBLIC_API_BASE_URL` / `API_BASE_URL` in `.env.local` and Vercel/hosting env settings.
2. Replace client-side demo role lookup in `/src/lib/auth/index.ts` with real HTTP-only cookie / JWT session verification.
3. Calls through `/src/lib/api` automatically switch from `demoApiAdapter` to `realApiAdapter` (`/src/lib/api/realAdapter.ts`), and `app/api/[...path]/route.ts` forwards requests to `API_BASE_URL`.

---

## Setup & Running Locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` (root) and `backend/.env`:

| Variable | Description |
| :--- | :--- |
| `BACKEND_URL` | Backend Express API origin used by Next.js `/api/[...path]` proxy (e.g. `http://localhost:4000`) |
| `NEXT_PUBLIC_SITE_URL` | Public canonical frontend URL (used in metadata, sitemap, reset links) |
| `NEXT_PUBLIC_UPI_ID` | Default UPI ID shown on payment page (`trivoraleisure@okicici`) |
| `NEXT_PUBLIC_GSTIN` | Property GSTIN placeholder displayed on invoices |
| `PORT` | Backend Express port (`4000`) |
| `DATABASE_URL` | PostgreSQL connection string (Neon / Supabase / Docker Compose on `5433`) |
| `JWT_SECRET` | Cryptographically random secret (>= 16 chars) for signing HTTP-only JWT cookies |
| `ADMIN_EMAIL` | Seeded admin email (`trivoraleisure@gmail.com`) — public sign-up with this email is rejected |
| `ADMIN_PASSWORD` | Password used by the seed script to create the admin user |
| `UPI_ID`, `GSTIN` | Default property UPI ID & GSTIN seeded into `settings` |
| `BOOKING_HOLD_MINUTES` | Hold expiry window for `PENDING_PAYMENT` reservations (default `30`) |
| `PAY_NOW_PERCENT` | Percentage due at UPI checkout (default `100`) |
| `WEEKEND_DEAL_PERCENT` | Weekend discount percentage (`0` hides deal badges by default) |
| `GST_LOW_SLAB_MAX_INR`, `GST_LOW_PCT`, `GST_HIGH_PCT` | Indian GST slab defaults (`7500`, `5`, `18`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Nodemailer SMTP credentials (when empty, emails log cleanly to server stdout and the `notifications` table) |
| `STORAGE_PROVIDER`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `BLOB_READ_WRITE_TOKEN` | Private storage for uploaded payment screenshots (`local` stores in `backend/private_storage/` served via short-lived HMAC-signed URLs) |

---

## Setup, Seed & Running Locally

### 1. Install Dependencies

```bash
npm install
npm --prefix backend install
```

### 2. Start PostgreSQL, Run Migrations & Seed

```bash
docker compose up -d
cd backend
npx prisma migrate deploy
npx prisma generate
npm run prisma:seed
cd ..
```

- Admin account is created from `ADMIN_EMAIL` (`trivoraleisure@gmail.com`) and `ADMIN_PASSWORD`.
- Seed also creates the 5 **HIGH GUESTHOUSE** room types (`Standard Garden View`, `Superior Garden View`, `Deluxe`, `Club King Bed`, `Superior Mountain View`) with both rate plans (`Breakfast included`, `Room only`), initial `settings`, sample review, and 3 demo customers with demo bookings (`isDemo: true`).
- To delete all seeded demo data before going live:
  ```bash
  npm --prefix backend run demo:clean
  ```
  (Or click **Delete Demo Data** inside `/admin` -> **Customers**.)

### 3. Start Both Servers

- **Single command (starts Express backend on `:4000` + Next.js frontend on `:3000`):**
  ```bash
  npm run dev:all
  ```
- **Or two separate terminals (from project root):**
  ```bash
  # Terminal 1 — Express Backend API (http://localhost:4000)
  npm run backend:dev

  # Terminal 2 — Next.js Frontend (http://localhost:3000)
  npm run dev
  ```

### 4. Run Tests, Lint & Build

```bash
npm test
npm run lint
npx tsc --noEmit
npm --prefix backend run typecheck
npm --prefix backend run build
npm run build
```

---

## Replacing UPI ID, GSTIN & Images

1. **UPI ID & GSTIN:**
   - Update them live from `/admin` -> **Settings** (stored in PostgreSQL `settings`), or set defaults in `src/config.ts`, `.env.local`, and `backend/.env`.
2. **Images (`/public/images`):**
   - Place `.jpg` / `.jpeg` / `.png` / `.webp` files in `/public/images/`.
   - Update `/src/data/images.ts` (Hero poster `HERO_MEDIA.posterUrl`, room photo arrays in `ROOM_IMAGE_SETS`, `SECTION_5_IMAGES`, `PROPERTY_GALLERY_IMAGES`) and re-seed (`npm run db:seed`) or reorder room photos directly from `/admin` -> **Rooms & Rates**.
   - Note: Zero external image URLs are allowed anywhere in the app.

---

## Deploying to Vercel + PostgreSQL

1. Provision a PostgreSQL database (Supabase or Neon) and configure private payment-proof storage (`STORAGE_PROVIDER="supabase"` or Vercel Blob).
2. Deploy `backend/` on Render / Railway / Fly.io, setting `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SMTP_*`, and `CORS_ORIGIN` (your Vercel URL). Run `npx prisma migrate deploy && npm run prisma:seed`.
3. Import root directory (`.`) on Vercel, set `BACKEND_URL` to your deployed backend URL, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_UPI_ID`, and `NEXT_PUBLIC_GSTIN`, then deploy (`vercel.json` is preconfigured).
