-- CAR POINT CRM — database schema + row level security
-- Run this once in the Supabase SQL editor (Dashboard -> SQL -> New query -> paste -> Run).
--
-- The rule this enforces:
--   * the public form can INSERT a lead and nothing else (no reading, no editing)
--   * only a signed-in user (the owner) can read, update or delete leads
-- The anon key that ships in the site is public, so this is what actually
-- protects the customers' names and phone numbers. Do not skip it.

create extension if not exists "pgcrypto";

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

-- Row level security -------------------------------------------------------
alter table public.leads enable row level security;

-- table privileges: anon gets insert only, signed-in users get the rest
revoke all on public.leads from anon;
grant insert on public.leads to anon;
grant select, insert, update, delete on public.leads to authenticated;

drop policy if exists "public can submit a lead" on public.leads;
create policy "public can submit a lead"
  on public.leads
  for insert
  to anon
  with check (true);

drop policy if exists "owner reads leads" on public.leads;
create policy "owner reads leads"
  on public.leads
  for select
  to authenticated
  using (true);

drop policy if exists "owner updates leads" on public.leads;
create policy "owner updates leads"
  on public.leads
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "owner deletes leads" on public.leads;
create policy "owner deletes leads"
  on public.leads
  for delete
  to authenticated
  using (true);

-- IMPORTANT, do this in the dashboard right after running the SQL:
--   Authentication -> Sign In / Providers -> Email:
--       turn OFF "Allow new users to sign up"
--   Authentication -> Users -> Add user:
--       create the owner's login (email + password)
-- With sign-ups open, anyone could create an account and read the leads.

-- Optional, if you ever want to lock the dashboard to one specific email:
--   drop policy "owner reads leads" on public.leads;
--   create policy "owner reads leads" on public.leads for select to authenticated
--     using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL_HERE');
--   (repeat for the update and delete policies)
