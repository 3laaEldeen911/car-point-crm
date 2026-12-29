-- CAR POINT CRM — tables, access rules, row level security
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again later: everything is create-if-not-exists or drop-and-recreate.
--
-- The model this enforces:
--   * anyone can submit a lead (insert only) from the public form
--   * reading or editing leads needs a signed-in Google account that is an
--     ACTIVE row in team_members; everyone else gets nothing, not even an
--     empty list
--   * deleting a lead is for admins only
--   * admins manage that list (invite, approve, revoke) from the dashboard
--   * the first admin is seeded at the bottom of this file
--
-- The anon key ships inside the site's JavaScript, so this file is what
-- actually protects the customers' names and phone numbers.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- leads ----
create table if not exists public.leads (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  name             text not null check (char_length(name) between 2 and 80),
  phone            text not null check (char_length(phone) between 8 and 20),
  car              text check (car is null or char_length(car) <= 120),
  appointment_date date,
  appointment_time time,
  notes            text check (notes is null or char_length(notes) <= 1000),
  status           text not null default 'new'
                     check (status in ('new', 'contacted', 'interested', 'won', 'lost')),
  source           text default 'form',
  agent_note       text
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx     on public.leads (status);

-- keep updated_at honest
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists leads_touch_updated_at on public.leads;
create trigger leads_touch_updated_at
  before update on public.leads
  for each row execute function public.touch_updated_at();

-- An identical request repeated inside a minute is dropped, not stored. The
-- form has a honeypot for bots that scrape the page, but a bot can also post to
-- the API directly; this is the cheap guard that keeps one phone from filling
-- the dashboard. It returns null, so the insert is skipped without an error and
-- the visitor still sees the thank-you screen.
--
-- Only an exact repeat is dropped: if the person sends the same number again
-- with a corrected car, date, time or note, that is a different request and it
-- is stored, so a quick correction never gets lost.
create or replace function public.skip_repeat_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
      from public.leads
     where phone = new.phone
       and created_at > now() - interval '60 seconds'
       and coalesce(name, '') = coalesce(new.name, '')
       and coalesce(car, '') = coalesce(new.car, '')
       and coalesce(notes, '') = coalesce(new.notes, '')
       and coalesce(appointment_date, '0001-01-01'::date) = coalesce(new.appointment_date, '0001-01-01'::date)
       and coalesce(appointment_time, '00:00'::time) = coalesce(new.appointment_time, '00:00'::time)
  ) then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists leads_skip_repeat on public.leads;
create trigger leads_skip_repeat
  before insert on public.leads
  for each row execute function public.skip_repeat_lead();

-- ----------------------------------------------------------------- team ----
-- One row per person who may open the dashboard.
--   user_id  is filled the first time that person signs in (invited rows start empty)
--   status   invited  = email added, never signed in
--            pending  = signed in with Google, waiting for an admin to approve
--            active   = allowed in
--            revoked  = blocked; signing in again does not restore access
create table if not exists public.team_members (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users (id) on delete cascade,
  email       text not null check (position('@' in email) > 1),
  full_name   text,
  role        text not null default 'member' check (role in ('admin', 'member')),
  status      text not null default 'invited'
                check (status in ('invited', 'pending', 'active', 'revoked')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists team_members_email_key on public.team_members (lower(email));

drop trigger if exists team_touch_updated_at on public.team_members;
create trigger team_touch_updated_at
  before update on public.team_members
  for each row execute function public.touch_updated_at();

-- Helpers. security definer so a policy can ask "is this person staff?"
-- without recursing back into team_members' own policies.
create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members m
    where m.user_id = auth.uid() and m.status = 'active'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members m
    where m.user_id = auth.uid() and m.status = 'active' and m.role = 'admin'
  );
$$;

-- Called by the app right after a Google sign-in. It is the only place that
-- links an invited email to the account that just signed in, and the only
-- place that can create a pending row. It never grants access by itself.
create or replace function public.sync_team_member()
returns table (email text, full_name text, role text, status text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_name  text := coalesce(auth.jwt() -> 'user_metadata' ->> 'full_name',
                           auth.jwt() -> 'user_metadata' ->> 'name');
  rec     public.team_members;
begin
  if v_uid is null or v_email = '' then
    return;
  end if;

  -- Signing in has to be safe to repeat: the app calls this on every check, and
  -- a second tab or a token refresh can call it at the same moment as the
  -- first. So: find the row that already exists, and never create a second one.

  -- 1. the row already linked to this account
  select * into rec
    from public.team_members m
   where m.user_id = v_uid
   limit 1;

  -- 2. or the row an admin added for this email before the person signed in
  if rec.id is null then
    select * into rec
      from public.team_members m
     where lower(m.email) = v_email
     order by m.created_at
     limit 1;
  end if;

  -- 3. a stranger: ask for access, never grant it. Two requests can arrive at
  --    once, so the losing insert must do nothing instead of raising; the row
  --    that won is read back below.
  if rec.id is null then
    insert into public.team_members (user_id, email, full_name, role, status)
    values (v_uid, v_email, v_name, 'member', 'pending')
    on conflict do nothing;

    select * into rec from public.team_members m where m.user_id = v_uid limit 1;
    if rec.id is null then
      select * into rec from public.team_members m
       where lower(m.email) = v_email order by m.created_at limit 1;
    end if;

    if rec.id is null then
      -- nothing to route on; the app shows a retry instead of a schema message
      return;
    end if;

    return query select rec.email, rec.full_name, rec.role, rec.status;
    return;
  end if;

  -- A revoked person stays revoked, even by signing in again.
  if rec.status = 'revoked' then
    return query select rec.email, rec.full_name, rec.role, rec.status;
    return;
  end if;

  -- Link the row to this account the first time, and only while it is still
  -- unlinked or already theirs, so two accounts can never share one row.
  update public.team_members m
     set user_id   = v_uid,
         full_name = coalesce(m.full_name, v_name),
         status    = case when m.status in ('invited', 'active') then 'active' else m.status end
   where m.id = rec.id
     and (m.user_id is null or m.user_id = v_uid)
  returning * into rec;

  if rec.id is null then
    select * into rec from public.team_members m where m.user_id = v_uid limit 1;
  end if;

  return query select rec.email, rec.full_name, rec.role, rec.status;
end;
$$;

revoke execute on function public.is_team_member() from public;
revoke execute on function public.is_admin() from public;
revoke execute on function public.sync_team_member() from public;
-- Supabase also grants EXECUTE directly to anon, which revoking from PUBLIC
-- does not touch. Revoke from anon explicitly or the RPC stays callable
-- without a session.
revoke execute on function public.is_team_member() from anon;
revoke execute on function public.is_admin() from anon;
revoke execute on function public.sync_team_member() from anon;
grant execute on function public.is_team_member() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.sync_team_member() to authenticated;

-- Nobody may remove or demote the last admin and lock everyone out.
create or replace function public.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_left int;
begin
  if tg_op = 'DELETE' then
    if old.role = 'admin' and old.status = 'active' then
      select count(*) into v_left
        from public.team_members
       where role = 'admin' and status = 'active' and id <> old.id;
      if v_left = 0 then
        raise exception 'The last admin cannot be removed.';
      end if;
    end if;
    return old;
  end if;

  if old.role = 'admin' and old.status = 'active'
     and not (new.role = 'admin' and new.status = 'active') then
    select count(*) into v_left
      from public.team_members
     where role = 'admin' and status = 'active' and id <> old.id;
    if v_left = 0 then
      raise exception 'The last admin cannot be removed.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists team_guard_last_admin on public.team_members;
create trigger team_guard_last_admin
  before update or delete on public.team_members
  for each row execute function public.guard_last_admin();

-- Row level security -------------------------------------------------------

alter table public.leads enable row level security;
alter table public.team_members enable row level security;

-- table privileges: anon can only submit a lead, and sees no team at all
revoke all on public.leads from anon;
grant insert on public.leads to anon;
grant select, insert, delete on public.leads to authenticated;
-- UPDATE is granted per column, not on the whole table: the team may move a
-- lead along and write its internal note, and nothing else. A customer's name,
-- phone, car and appointment are their words, not the team's to rewrite.
grant update (status, agent_note) on public.leads to authenticated;

revoke all on public.team_members from anon;
grant select, insert, update, delete on public.team_members to authenticated;

-- leads: the public form
drop policy if exists "public can submit a lead" on public.leads;
create policy "public can submit a lead"
  on public.leads
  for insert
  to anon
  with check (status = 'new');

-- The form is public, so it also has to work for someone who is signed in:
-- the owner testing his own form, a team member, or a customer who signed in
-- earlier in the same browser. Same rule as above, no more.
drop policy if exists "signed-in visitors can submit a lead" on public.leads;
create policy "signed-in visitors can submit a lead"
  on public.leads
  for insert
  to authenticated
  with check (status = 'new');

-- leads: staff only
drop policy if exists "owner reads leads" on public.leads;
drop policy if exists "team reads leads" on public.leads;
create policy "team reads leads"
  on public.leads
  for select
  to authenticated
  using (public.is_team_member());

drop policy if exists "owner updates leads" on public.leads;
drop policy if exists "team updates leads" on public.leads;
create policy "team updates leads"
  on public.leads
  for update
  to authenticated
  using (public.is_team_member())
  with check (public.is_team_member());

drop policy if exists "owner deletes leads" on public.leads;
drop policy if exists "admin deletes leads" on public.leads;
create policy "admin deletes leads"
  on public.leads
  for delete
  to authenticated
  using (public.is_admin());

-- team: everyone may read their own row, admins may manage the list
drop policy if exists "read own row" on public.team_members;
create policy "read own row"
  on public.team_members
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "admin adds members" on public.team_members;
create policy "admin adds members"
  on public.team_members
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "admin edits members" on public.team_members;
create policy "admin edits members"
  on public.team_members
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin removes members" on public.team_members;
create policy "admin removes members"
  on public.team_members
  for delete
  to authenticated
  using (public.is_admin());

-- ======================= FIRST ADMIN (edit, then run) =======================
-- The dashboard has no public sign-up, so the first admin comes from here.
-- Put the shop owner's own Gmail below. The row is already 'active'; the first
-- time he signs in with Google, sync_team_member() attaches his account to it.
-- Run this line by itself once you have his email.

do $$
declare
  v_owner_email text := 'OWNER_EMAIL_HERE';
begin
  if position('@' in v_owner_email) = 0 then
    raise notice 'First admin skipped: set v_owner_email to the owner Gmail and run this block again.';
    return;
  end if;

  insert into public.team_members (email, full_name, role, status)
  values (lower(v_owner_email), 'Shop owner', 'admin', 'active')
  on conflict (lower(email)) do update
    set role = 'admin', status = 'active';
end $$;

-- ============================== after the SQL ==============================
-- Authentication -> Providers -> Google: enable it and paste the OAuth client
--   id + secret from Google Cloud (see GOOGLE-SIGNIN.md for the exact steps).
-- Authentication -> URL Configuration:
--   Site URL       https://3laaEldeen911.github.io/car-point-crm/
--   Redirect URLs  https://3laaEldeen911.github.io/car-point-crm/
--                  http://localhost:5173/
-- Authentication -> Sign In / Providers -> Email: turn OFF "Allow new users to
--   sign up". There is no email login in this app at all; this only closes the
--   door on someone creating an email account directly against the API.
--   Google sign-in needs its own user-creation toggle to stay ON (see
--   GOOGLE-SIGNIN.md, "About sign-ups"): a brand-new Google account cannot be
--   created otherwise. Access is still decided by team_members, so an
--   unapproved Google account lands on "waiting for approval" and reads
--   nothing at all.
