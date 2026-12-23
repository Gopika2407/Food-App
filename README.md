# FoodLoop – Smart Food Sharing and Donation Platform

FoodLoop connects restaurants, hotels, hostels, event organizers, and individual donors who have surplus food with verified NGOs, receivers, and community volunteers to reduce food waste and coordinate QR-verified pickups.

---

## Tech Stack

- **Frontend:** React 19, Vite, JavaScript, Tailwind CSS v4, React Router DOM, Lucide React, Recharts
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Realtime, Row Level Security, Edge Functions)
- **Maps & Location:** Leaflet + OpenStreetMap + Haversine radius filtering
- **Verification:** `qrcode.react` (QR generation) + `html5-qrcode` (camera QR scan + manual token fallback)
- **Optional AI & Email:** Gemini API & Resend via Supabase Edge Functions (secrets stay strictly server-side)

---

## 1. Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Fill in your Supabase project credentials in `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Start the development server:
   ```bash
   npm run dev
   ```

---

## 2. Supabase Configuration & SQL Migrations

Run the SQL files in order inside the **Supabase Dashboard → SQL Editor** (or via Supabase CLI `supabase db push`):

1. `supabase/migrations/001_initial_schema.sql` — Tables (`profiles`, `food_categories`, `donations`, `requests`, `pickups`, `notifications`, `reviews`, `complaints`, `volunteer_assignments`, `contact_messages`), constraints, indexes, and safe `public_donor_profiles` view.
2. `supabase/migrations/002_rls_policies.sql` — Row Level Security policies and `SECURITY DEFINER` role/access helpers.
3. `supabase/migrations/003_functions_and_triggers.sql` — Auth signup trigger (`handle_new_user`), profile column protection, atomic reservation RPCs (`create_food_request`, `respond_to_request`, `cancel_request`, `accept_pickup_task`, `verify_qr_and_collect`, `confirm_delivery`, `expire_overdue_donations`), admin RPCs, and analytics RPC (`get_platform_analytics`).
4. `supabase/migrations/004_storage_and_realtime.sql` — `donation-images` Storage bucket (5 MB limit, JPEG/PNG/WebP), strict folder ownership policies, and Realtime publication setup.
5. `supabase/seed.sql` — Initial food categories.

### Provisioning an Admin Account Securely

Public registration strictly restricts self-signup to `donor`, `receiver`, and `volunteer`. Any attempt to submit `role: 'admin'` via client metadata is ignored by `handle_new_user()` and `protect_profile_sensitive_columns()`.

To provision an administrator:
1. Register a standard user account through the app or create one in **Supabase Dashboard → Authentication → Users**.
2. Run this in the **Supabase SQL Editor**:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', verification_status = 'verified'
   WHERE email = 'admin@yourdomain.org';
   ```

---

## 3. Deploying Supabase Edge Functions (Optional AI, Expiry Cron, Email)

Edge Functions keep secret API keys (`GEMINI_API_KEY`, `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) completely off the frontend:

```bash
supabase secrets set GEMINI_API_KEY=your_gemini_key
supabase secrets set RESEND_API_KEY=your_resend_key
supabase secrets set NOTIFICATION_FROM_EMAIL="FoodLoop <notifications@yourdomain.org>"

supabase functions deploy analyze-food-image
supabase functions deploy expire-donations
supabase functions deploy send-email-notification
```

For automatic background expiry every 5 minutes, either:
- Enable `pg_cron` in Supabase and uncomment the `cron.schedule(...)` block at the bottom of `004_storage_and_realtime.sql`, or
- Schedule `expire-donations` in Supabase Dashboard → Edge Functions → Schedules.

---

## 4. Verification Commands

```bash
npm run lint
npm test
npm run build
```

---

## 5. Production Deployment

1. Build the static frontend bundle:
   ```bash
   npm run build
   ```
2. Deploy `dist/` to Vercel, Netlify, or Cloudflare Pages.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment variables.
4. Add your production domain to **Supabase Dashboard → Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).
