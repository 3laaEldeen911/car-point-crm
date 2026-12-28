# Turning on Google sign-in

Google sign-in needs two consoles set up in this order, because the callback
URL Google asks for contains the Supabase project ref: the project has to
exist before this can be filled in.

Everything below is a one-time setup. After it, the shop owner adds people
from the dashboard himself.

`<PROJECT-REF>` is the 20-character subdomain of the Supabase project URL
(Supabase -> Project Settings -> API -> Project URL,
`https://<PROJECT-REF>.supabase.co`).

---

## 1. Google Cloud Console — console.cloud.google.com

1. Project picker at the top -> **New project** -> name it `CAR POINT CRM` -> **Create**.
2. **APIs & Services -> OAuth consent screen**
   - User type **External** -> **Create**
   - App name `CAR POINT CRM`, user support email = his Gmail, developer contact = his Gmail -> **Save and continue**
   - **Scopes**: *Add or remove scopes* -> tick `openid`, `email`, `profile` -> **Update** -> **Save and continue**
   - **Test users**: *Add users* -> his own Gmail and every person he wants to let in -> **Save**
     (while the app is in *Testing*, only these emails can sign in — 100 max)
3. **APIs & Services -> Credentials -> Create credentials -> OAuth client ID**
   - Application type: **Web application**
   - Name: `CAR POINT CRM web`
   - **Authorized JavaScript origins**
     - `https://<PROJECT-REF>.supabase.co`
     - `https://3laaEldeen911.github.io`
   - **Authorized redirect URIs**
     - `https://<PROJECT-REF>.supabase.co/auth/v1/callback`   <- fill `<PROJECT-REF>` once the project exists
   - **Create**, then copy the **Client ID** and **Client secret** (the secret is shown once).

## 2. Supabase -> Authentication -> Providers -> Google

Enable it, paste the Client ID and Client secret, **Save**. The same page shows
the callback URL; it must be character-for-character what you pasted in step 1.3.

## 3. Supabase -> Authentication -> URL Configuration

- **Site URL**: `https://3laaEldeen911.github.io/car-point-crm/`
- **Redirect URLs**: the same URL, plus `http://localhost:5173/` if he ever runs it locally.

If the site moves to a custom domain later, add that URL here too, otherwise
Google sign-in bounces back to the old one.

## 4. Build the site with the project values

`.env.local`:

```
VITE_SUPABASE_URL=https://<PROJECT-REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```

then `npm run build` and commit `docs/`. The anon key is public by design.
The service_role key never goes near this repo.

## 5. About sign-ups

- **Email provider: "Allow new users to sign up" OFF.** There is no email login
  in this app at all; this just closes the door on someone creating an email
  account straight against the API.
- **Google needs user creation to stay allowed.** A brand-new Google account
  cannot be signed in if the project refuses to create users; Supabase answers
  `Signups not allowed for this instance`. If that happens, turn the project's
  "Allow new users to sign up" on. The app is still closed: a Google account
  with no active row in `team_members` lands on *waiting for approval* and can
  read nothing, because row level security refuses every lead query.
- If he would rather keep user creation off as well, create each person from
  **Supabase -> Authentication -> Users -> Invite user**. They sign in with
  Google using that same email, and the app matches them to their team row.

Publishing the consent screen (step 1.2 -> **Publish app**) removes the
100-test-user limit and the "unverified app" warning. `openid`, `email` and
`profile` are basic scopes, so publishing does not need Google's verification
review.

## 6. Who gets in

| `team_members.status` | What the person sees |
| --- | --- |
| `invited` (email added, never signed in) | signs in with Google -> becomes `active` |
| `pending` (signed in, not approved) | "waiting for approval" screen, no data |
| `active` | the dashboard; `role = admin` also gets the team screen and can delete leads |
| `revoked` | "no access" screen, signing in again does not restore it |

The first admin is seeded at the bottom of `supabase/schema.sql` (his Gmail,
`role = admin`, `status = active`). He is the only one who can add or remove
people.

## 7. Adding a person, from his side

Dashboard -> people icon in the header -> type their Gmail -> **Add email**.
They open the dashboard link, sign in with Google, and they are in.

If someone signs in before he added them, they show up under
*Requests waiting for you* -> **Approve**.

## 8. If something goes wrong

| What he sees | Cause |
| --- | --- |
| Google: `redirect_uri_mismatch` | the redirect URI in Google Cloud does not match Supabase's callback exactly (step 1.3 vs step 2) |
| Google: "Access blocked / app not verified" | his email is not in the Google test users list (step 1.2), or the consent screen was never published |
| `Signups not allowed for this instance` | user creation is off at the project level — see step 5 |
| Back on the customer form after Google | Site URL / Redirect URLs do not include the Pages URL (step 3) |
| "This account has no access" | signed in fine, but no active row in `team_members` |
| "The database is not set up" | `supabase/schema.sql` was not run yet |
