# FitZone: fitness and wellness platform

React + Vite + Tailwind frontend, Node/Express REST API, Supabase (Postgres, Auth, Storage).

```
fitzone/
  supabase/schema.sql   tables, constraints, RLS policies, booking function, storage bucket
  supabase/seed.sql     sample trainers, classes, plans, programs, nutrition
  backend/              Express API (service-role key lives ONLY here)
  frontend/             React app (anon key only)
```

## 1. Set up Supabase

1. Create a project at https://supabase.com (free tier is fine).
2. Open **SQL Editor > New query**, paste all of `supabase/schema.sql`, click **Run**.
3. New query again, paste `supabase/seed.sql`, **Run**. Run the seed only once.
4. **Project Settings > API**: copy the **Project URL**, the **anon public** key and the **service_role** key.
5. **Authentication > Providers > Email**: for quick local testing, turn **Confirm email** off. If you leave it on, new users must click the emailed link before they can log in (the app handles both).
6. Storage: the `trainer-photos` bucket is created by `schema.sql`. Check it under **Storage**.

## 2. Configure environment

```bash
cp backend/.env.example backend/.env       # SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
cp frontend/.env.example frontend/.env     # VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
```

Never put the service-role key in the frontend or commit `.env` files.

## 3. Run locally

```bash
# terminal 1
cd backend && npm install && npm run dev      # http://localhost:4000

# terminal 2
cd frontend && npm install && npm run dev     # http://localhost:5173
```

Vite proxies `/api` to the backend in development, so no CORS setup is needed.

## 4. Create your first admin

1. Sign up through the site at `/signup`.
2. In Supabase SQL Editor run:
   ```sql
   update public.users set role = 'admin' where email = 'you@example.com';
   ```
3. Log out and in. An **Admin** button appears in the navbar (`/admin`). Admins can promote others from Admin > Users.

## How the important parts work

- **Auth**: Supabase Auth in the browser. Every API call sends the Supabase JWT; the API verifies it with Supabase and reads the user's role from `public.users` on each request. Admin routes (`/api/admin/*`) return 403 for non-admins regardless of what the UI shows.
- **Booking**: `POST /api/bookings` calls the `book_class` SQL function, which locks the class row, so two people can't take the last spot and duplicates are impossible (also enforced by a unique index). Cancelling is `DELETE /api/bookings/:id` (own bookings, before class start).
- **Memberships and payments**: choosing a plan creates a `selected` / `unpaid` row. **No payment is simulated.** A plan becomes `active` / `paid` only when an admin confirms real payment (Admin > Subscriptions > Confirm payment, with a payment reference). Start and expiry dates are set at that moment; expired plans are flagged automatically.
  To take online payments later, add a gateway (e.g. Razorpay) and have its verified webhook call the same activation logic.
- **Plan benefits**: `workout_programs.min_tier` and `nutrition_plans.min_tier` decide which plan unlocks full content. The API strips locked content server-side; only active, paid plans count.
- **RLS**: users read/update only their own profile, bookings, memberships and progress; catalogue tables are public-read, admin-write; contact messages are insert-only for the public. Users cannot change their own `role` (trigger).
- **Images**: sample images are Unsplash hotlinks. Broken or missing images fall back to a styled placeholder. Trainer photos can be uploaded (JPG/PNG/WebP, 2 MB) to Supabase Storage from Admin > Trainers.

## API summary

Public: `GET /api/classes?search=&category=&level=` `/trainers` `/memberships` `/programs` `/nutrition`, `POST /api/contact`
Signed in: `GET|PUT /api/me`, `GET|POST /api/bookings`, `DELETE /api/bookings/:id`, `GET|POST|DELETE /api/me/membership`, `GET|POST|DELETE /api/me/progress`
Admin: `/api/admin/{classes,trainers,memberships,programs,nutrition}` (CRUD), `/stats`, `/bookings`, `/subscriptions`, `/messages`, `/users`, `/upload/trainer-photo`

## Deploying

Build the frontend with `npm run build`, host `frontend/dist` on any static host, set `VITE_API_URL` to your API's URL, and set `CLIENT_URL` in the backend `.env` to the frontend's origin. Add a rewrite of all paths to `index.html` on the static host so React Router routes work.
