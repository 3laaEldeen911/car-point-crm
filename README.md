# CAR POINT — CRM

The customer form the shop shares on Facebook, plus the dashboard the owner
uses to call those customers back and move each one along.

- **Form** (`#/`): the client's own design, Arabic by default, no login. Anyone
  can submit; nothing can be read from the public page.
- **Dashboard** (`#/dashboard`): Google sign-in, then a list of leads with
  status, notes, call and WhatsApp buttons.
- **Team** (dashboard -> people icon): the admin's list of who may open the
  dashboard: invite an email, approve a request, revoke someone.

Both languages (Arabic / English, the whole layout flips) and both themes
(dark / light) are in the header of every screen, remembered per browser.

## Stack

React 18 + Vite + Tailwind, Supabase for the database and Google sign-in.
No server of its own: the site is static and talks to Supabase with the public
anon key. Everything that protects the data lives in `supabase/schema.sql`.

## Run it

```
npm install
npm run dev
```

Without `.env.local` the site runs in **demo mode**: leads and the team list
live in the browser's localStorage, the dashboard opens from a labelled demo
button, and nothing leaves the device. That build looks identical to the live
one, so `npm run build` warns when the keys are missing.

With `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) it is live:
Google sign-in, real data, real access control. See `GOOGLE-SIGNIN.md` for the
one-time console setup.

## Where things live

```
src/pages/LeadForm.jsx    the public form + success screen
src/pages/Login.jsx       Google sign-in screen
src/pages/NoAccess.jsx    signed in but not on the team list
src/pages/Dashboard.jsx   leads, filters, status, notes
src/pages/Team.jsx        admin: invite / approve / revoke
src/lib/db.js             the only file that talks to Supabase (or localStorage)
src/lib/i18n.js           every string, Arabic and English
src/lib/prefs.js          language + theme, remembered per browser
supabase/schema.sql       tables, functions, row level security, first admin
GOOGLE-SIGNIN.md          Google Cloud + Supabase console steps
```

## Access model

| Who | Can |
| --- | --- |
| anyone | submit the form (insert one lead, nothing else) |
| Google account, not on the list | see nothing, only ask to be approved |
| `member` | read and update leads |
| `admin` | everything, plus delete leads and manage the team |

The first admin is seeded in `supabase/schema.sql`; only he can add people.
Row level security enforces all of it in the database, not in the UI.

## Deploy

`npm run build` writes the static site into `docs/`, and GitHub Pages serves
that folder from `main`. Commit `docs/` after every build.

On Vercel the same repo deploys as it is, with two settings:

- Environment Variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`,
  type **Config** (they are public by design; Vercel refuses Secret type for
  values that start with `VITE_`).
- Output Directory: `docs`, not the default `dist`.

No `vercel.json` is needed: the app uses hash routes, so the server only ever
serves `index.html`. Both hosts work at the same time; whichever URL a person
signs in from has to be listed under Supabase Authentication -> URL
Configuration.

## Demo data

Every lead, name and phone number in demo mode is an obvious placeholder
(`عميل تجريبي 1`, `01000000000`). Nothing in this repo is a real customer.
