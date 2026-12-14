-- Bookings are locked once the engineer accepts the request.
-- A client may book or cancel a drop-off time only while the request is still waiting.
-- Run once in Supabase: SQL Editor -> paste -> Run.

-- (Already run by hand on 14 Dec, kept here so the repo has every change:
--  engineers need permission to write the new accepted_at column.)
grant update (accepted_at) on public.devices to authenticated;

-- 1. Cancelling: only your own booking, and only if the device was not accepted yet.
drop policy if exists "clients cancel their own bookings" on public.bookings;
create policy "clients cancel their own bookings" on public.bookings
  for delete using (
    client_id = auth.uid()
    and exists (
      select 1 from public.devices d
      where d.id = bookings.device_id
        and d.accepted_at is null
    )
  );

-- 2. Booking: the same check, added to the function that already runs before every new booking.
create or replace function public.fill_booking()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  already_accepted boolean;
begin
  select d.client_id, d.engineer_id, d.accepted_at is not null
    into new.client_id, new.engineer_id, already_accepted
  from devices d
  where d.id = new.device_id;

  if already_accepted then
    raise exception 'This repair was already accepted, so its drop-off time can no longer be changed.';
  end if;

  if new.slot_start <= now() then
    raise exception 'You cannot book a time in the past.';
  end if;

  return new;
end;
$$;
