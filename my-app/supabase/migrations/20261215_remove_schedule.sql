-- Schedule repair was removed from the project (the engineer now registers devices at the counter),
-- so its table and functions are removed too. This deletes the bookings that were saved.

drop function if exists public.taken_slots(uuid, timestamptz, timestamptz);
drop table if exists public.bookings;              -- also removes its rules (policies) and its trigger
drop function if exists public.fill_booking();