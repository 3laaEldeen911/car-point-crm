# CAR POINT — leads form + dashboard

A small CRM for a car showroom: a public form the customer fills in, and a dashboard
where the owner sees every lead, calls them, and tracks where each one stands.

- **Form** (public): `/` — the customer's name, phone, car, appointment date and time, notes.
- **Dashboard** (private): `/#/dashboard` — leads list, search, status pipeline, call / WhatsApp, private notes.
- Arabic, RTL, built to the client's own design. Responsive: the dashboard is made for a phone.

Stack: React + Vite + Tailwind, Supabase for the database and login.

## Running it

```bash
npm install
npm run dev      # local dev server
npm run build    # builds the site into docs/
```

## Two modes

The whole data layer is one file: `src/lib/db.js`.

**Demo mode** (no keys configured) — leads are kept in the visitor's own browser
(`localStorage`), the login accepts any email and password, and a few sample leads are
seeded so the dashboard isn't empty. This is what is deployed right now: good for
showing the client, not for real leads, because a lead submitted on one phone does not
appear on another.

**Live mode** (Supabase keys set) — the form inserts into Supabase, the dashboard reads
from it, and the login is a real Supabase Auth account. Nothing else in the app changes.

## Connecting Supabase (about 10 minutes)

1. Create a project at supabase.com.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, run it.
   That creates the `leads` table, the indexes and the row level security:
   the public form can *insert* a lead and nothing else, and only a signed-in user can
   read, edit or delete them.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up".
   With sign-ups open anyone could create an account and read the leads.
4. **Authentication → Users → Add user**: create the owner's login (email + password).
5. **Project Settings → API**: copy the **Project URL** and the **anon public** key.
6. Copy `.env.example` to `.env.local` and paste both values.
7. `npm run build` and redeploy `docs/`.

Never put the `service_role` key or the database password in `.env.local`: anything
starting with `VITE_` ends up in the public JavaScript bundle. The anon key is public by
design — the row level security from step 2 is what protects the customers' phone numbers.

## Deploying

GitHub Pages serves this repo from the `docs/` folder on `main`:

**Settings → Pages → Source: Deploy from a branch → main → /docs.**

So the flow for any change is: edit `src/`, `npm run build`, commit, push.

Live: https://3laaEldeen911.github.io/car-point-crm/

## What's in the box

```
src/lib/db.js          every read/write, Supabase or demo — swap a key, not the app
src/lib/format.js      phone normalising, Arabic dates, statuses
src/pages/LeadForm.jsx the public form (the client's design)
src/pages/Login.jsx    dashboard login
src/pages/Dashboard.jsx leads list, filters, status pipeline, notes
supabase/schema.sql    table + row level security
```

Notes on behaviour:

- Phone numbers are checked against Egyptian mobile prefixes (010/011/012/015) and stored
  as `01xxxxxxxxx`; the call button dials `+20…` and WhatsApp opens the same number.
- Statuses: جديد (new) → تم التواصل (contacted) → مهتم (interested) → تم البيع (won) /
  مش مهتم (lost). Counts at the top are clickable filters.
- The form has a hidden honeypot field: bots that fill it get the success screen and
  nothing is saved.
- `?src=` on the form URL is stored with the lead (default `facebook`), so leads can be
  traced back to the post they came from.
- The dashboard keeps a private note per lead that the customer never sees.
