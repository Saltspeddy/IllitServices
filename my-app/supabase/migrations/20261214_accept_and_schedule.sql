-- Accept repair request + Schedule repair
-- Only ADDS things: one column on devices, one new table, three functions, three triggers.
-- Nothing that already exists is changed or deleted.
-- Run it once in Supabase: SQL Editor -> paste -> Run.

-- =====================================================================
-- 1. ACCEPT REPAIR REQUEST
-- A device is an "incoming request" until its engineer accepts it.
-- accepted_at stays empty (null) until then.
-- =====================================================================

alter table public.devices add column if not exists accepted_at timestamptz;

-- When accepted_at goes from empty to filled in, tell the client.
-- notify_status_change also runs after every update of a device. If it already created a message
-- for this device in this same save, we skip ours, so the client never gets two.
create or replace function public.notify_request_accepted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from notifications
    where device_id = new.id and created_at = now() -- now() = the moment this save started
  ) then
    return new;
  end if;

  insert into notifications (id, user_id, device_id, message, read, created_at)
  values (
    gen_random_uuid(),
    new.client_id,
    new.id,
    'Your repair request for ' || new.name || ' was accepted.',
    false,
    now()
  );
  return new;
end;
$$;

drop trigger if exists on_request_accepted on public.devices;
create trigger on_request_accepted
  after update of accepted_at on public.devices
  for each row
  when (old.accepted_at is null and new.accepted_at is not null)
  execute function public.notify_request_accepted();

-- =====================================================================
-- 2. SCHEDULE REPAIR
-- A booking reserves one time slot for one device.
-- Clients never edit their device: they create a booking instead.
-- =====================================================================

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null unique references public.devices(id) on delete cascade, -- one booking per device
  client_id   uuid not null references public.profiles(id),
  engineer_id uuid not null references public.profiles(id),
  slot_start  timestamptz not null,
  created_at  timestamptz not null default now(),
  unique (engineer_id, slot_start) -- the database refuses two bookings with the same engineer at the same time
);

-- client_id and engineer_id are copied from the device, so nobody can send fake values.
create or replace function public.fill_booking()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select d.client_id, d.engineer_id
    into new.client_id, new.engineer_id
  from devices d
  where d.id = new.device_id;

  if new.slot_start <= now() then
    raise exception 'You cannot book a time in the past.';
  end if;

  return new;
end;
$$;

drop trigger if exists before_booking_insert on public.bookings;
create trigger before_booking_insert
  before insert on public.bookings
  for each row
  execute function public.fill_booking();

-- Row Level Security: who may see, create and cancel bookings.
alter table public.bookings enable row level security;

drop policy if exists "see own bookings" on public.bookings;
create policy "see own bookings" on public.bookings
  for select using (client_id = auth.uid() or engineer_id = auth.uid());

drop policy if exists "clients book their own devices" on public.bookings;
create policy "clients book their own devices" on public.bookings
  for insert with check (client_id = auth.uid());

drop policy if exists "clients cancel their own bookings" on public.bookings;
create policy "clients cancel their own bookings" on public.bookings
  for delete using (client_id = auth.uid());

-- Clients can only see their own bookings, so they could not tell which slots are taken.
-- This returns only the taken times for one engineer, without saying whose they are.
create or replace function public.taken_slots(p_engineer uuid, p_from timestamptz, p_to timestamptz)
returns setof timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select slot_start
  from bookings
  where engineer_id = p_engineer
    and slot_start >= p_from
    and slot_start < p_to;
$$;
