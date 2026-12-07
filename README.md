# HighLand By Trivora — HIGH GUESTHOUSE (Munnar, Kerala)

A mobile-first direct hotel booking application for **HIGH GUESTHOUSE** (`Virijapara, Mankulam, Munnar, Idukki Dt., Kerala 685565`) built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Phosphor Icons**, and **Figtree**.

**Backend removed. Frontend only. Demo data is stored in the browser.**

---

## How to Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No backend server, database, or environment variables are required to run locally or deploy.

Optional `.env.example` keys (all have safe defaults built in):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_DEMO_MODE` | `"true"` | Enables browser demo storage (`localStorage` + `IndexedDB`) |
| `NEXT_PUBLIC_SHOW_DEMO_HINT` | `"true"` | Shows the demo sign-in hint under the sign-in form |
| `NEXT_PUBLIC_SITE_URL` | `"http://localhost:3000"` | Canonical site URL for metadata and Open Graph tags |
| `NEXT_PUBLIC_UPI_ID` | `"highland@upi"` | Demo UPI payee ID shown on the payment screen |
| `NEXT_PUBLIC_GSTIN` | `"32AABCH0000A1Z5 (Pending Update)"` | GSTIN shown on GST tax invoices |

---

## Demo Accounts & Demo Data

- **Admin Dashboard (`/admin`):** Sign in at `/signin` using `highland@admin.com` and any password.
- **User Dashboard (`/dashboard`):** Sign in at `/signin` using `highland@gmail.com` (`Demo User`, pre-seeded with 4 bookings) or any other valid email and any password.
- **Role logic:** All demo role assignment lives in `/src/lib/auth/index.ts` (demo role-by-email is not secure and must be replaced with real server verification before production).
- **Pre-seeded data:** 5 room types, 6 Indian demo customers, 12 demo bookings across `PENDING_PAYMENT`, `PAYMENT_SUBMITTED`, `CONFIRMED`, `PAYMENT_REJECTED`, `CANCELLED`, `CHECKED_IN`, and `COMPLETED`, generated `DEMO` UPI screenshots, and sequential GST tax invoices (`HGB/2026-27/0001+`, 5% up to `₹7,500`/night, 18% above `₹7,500`/night, SAC `996311`).
- **Reset demo data:** Sign in as `highland@admin.com`, go to **Admin Dashboard -> Settings**, and click **Reset demo data**.

---

## How to Deploy on Vercel

1. Push the `main` branch (`package.json` is at the repository root).
2. Import the repository in Vercel with:
   - **Framework Preset:** Next.js
   - **Install Command:** `npm install` (or `npm ci`)
   - **Build Command:** `npm run build`
3. Environment variables are optional; click **Deploy**. (`vercel.json` is preconfigured with security and `/images/*` cache headers.)
