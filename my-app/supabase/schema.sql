-- Forward-only repair status constraint with one exception
-- Once a device reaches a repair stage, it cannot move backward.
-- Exception: "Waiting for parts" may return to "In repair" when parts arrive.
-- The repair_status enum is declared in stage order, so Postgres compares them correctly.

-- Function to enforce forward-only status changes
create or replace function public.enforce_forward_only_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Exception: allow "Waiting for parts" → "In repair"
  if old.status = 'Waiting for parts' and new.status = 'In repair' then
    return new;
  end if;
  
  -- General rule: allow status to stay the same or move forward, but never backward
  if new.status < old.status then
    raise exception 'A device cannot move back to an earlier stage.';
  end if;
  
  return new;
end;
$$;

-- Drop existing trigger if it exists, then create it
drop trigger if exists enforce_forward_only_status_trigger on public.devices;

create trigger enforce_forward_only_status_trigger
  before update on public.devices
  for each row
  when (old.status is distinct from new.status)
  execute function public.enforce_forward_only_status();

-- =====================================================================
-- ENGINEER "JOINED" DATE IN THE ADMIN STATISTICS
-- admin_statistics: the same function as before. The only change is in the 'engineers'
-- part: it now also returns profiles.created_at as joined_at (and groups by it).
-- No new column is needed.
-- Run once in Supabase: SQL Editor -> paste -> Run.
-- =====================================================================
create or replace function public.admin_statistics(months int default 6)
returns jsonb
language plpgsql security definer set search_path = '' stable
as $$
declare
  this_month timestamptz := date_trunc('month', now());
  start_month timestamptz := date_trunc('month', now()) - make_interval(months => months - 1);
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only the admin can view statistics.';
  end if;

  return jsonb_build_object(
    'repairs_this_month',
      (select count(*) from public.devices where created_at >= this_month),

    'avg_repair_days',
      (select round((avg(extract(epoch from completed_at - created_at) / 86400))::numeric, 1)
         from public.devices where completed_at >= start_month),

    'revenue_this_month',
      (select coalesce(sum(price), 0) from public.devices where completed_at >= this_month),

    'low_stock_items',
      (select count(*) from public.inventory_items where quantity <= low_stock_threshold),

    -- every month in the window, including months with zero repairs
    'monthly',
      (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m, 'Mon'), 'count', coalesce(c.n, 0)) order by m), '[]'::jsonb)
         from generate_series(start_month, this_month, interval '1 month') m
         left join (
           select date_trunc('month', created_at) as mo, count(*) as n
           from public.devices where created_at >= start_month group by 1
         ) c on c.mo = m),

    'by_category',
      (select coalesce(jsonb_agg(jsonb_build_object('label', category, 'count', n) order by n desc), '[]'::jsonb)
         from (select category, count(*) as n from public.devices
               where created_at >= start_month group by category) t),

    'by_issue',
      (select coalesce(jsonb_agg(jsonb_build_object('label', issue_type, 'count', n) order by n desc), '[]'::jsonb)
         from (select issue_type, count(*) as n from public.devices
               where created_at >= start_month group by issue_type) t),

    'engineers',
      (select coalesce(jsonb_agg(to_jsonb(t) order by t.completed desc), '[]'::jsonb)
         from (
           select p.id, p.full_name,
             p.created_at as joined_at, -- NEW: when the engineer's account was created
             count(d.id) filter (where d.completed_at >= start_month) as completed,
             round((avg(extract(epoch from d.completed_at - d.created_at) / 86400)
                    filter (where d.completed_at >= start_month))::numeric, 1) as avg_days,
             count(d.id) filter (where d.completed_at is null) as open_now
           from public.profiles p
           left join public.devices d on d.engineer_id = p.id
           where p.role = 'engineer'
           group by p.id, p.full_name, p.created_at
         ) t)
  );
end;
$$;


-- =====================================================================
-- SHOP PICTURES: several pictures per listing (Supabase Storage)
-- Run once in Supabase: SQL Editor -> paste -> Run. Safe to re-run.
-- =====================================================================

-- 1. The paths of all the pictures of a listing, e.g. {"<listing id>/<random>.jpg", ...}.
--    The first one is the cover. listings.picture_url keeps the public address of the cover,
--    so the shop cards and the product page work as before.
alter table public.listings add column if not exists picture_paths text[] not null default '{}';

-- 2. A PUBLIC bucket just for the shop. Anyone can see a picture by its address.
--    Only jpg, png and webp, at most 5 MB each.
--    (The bucket "device-pictures" is a different one, private, for repair photos.)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-pictures',
  'listing-pictures',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3. Only the admin can upload, replace or delete files in it.
--    (These policies had the same names for "device-pictures" before. Dropping and creating them
--    again moves them to "listing-pictures", so the admin gets no access to repair photos.)
drop policy if exists "admin uploads listing pictures" on storage.objects;
create policy "admin uploads listing pictures" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-pictures'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "admin changes listing pictures" on storage.objects;
create policy "admin changes listing pictures" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'listing-pictures'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    bucket_id = 'listing-pictures'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "admin deletes listing pictures" on storage.objects;
create policy "admin deletes listing pictures" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-pictures'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- No SELECT policy is needed for showing pictures: a public bucket serves its files by address.

-- 4. Put the repair-photo bucket back to PRIVATE (it was made public to test the shop).
--    This is what its own migration sets. Nothing happens if it is already private.
update storage.buckets set public = false where id = 'device-pictures';
