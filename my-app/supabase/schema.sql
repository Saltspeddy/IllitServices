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

-- =====================================================================
-- INVENTORY (the admin Inventory page)
-- The table inventory_items already exists (admin_statistics reads it), but its definition
-- was never saved in this repo. Everything below only ADDS things, nothing is changed or deleted:
--   1. creates the table if it does not exist yet,
--   2. adds any column the page needs that is missing,
--   3. lets only the admin read and write it.
-- Run once in Supabase: SQL Editor -> paste -> Run. Safe to re-run.
-- =====================================================================

create table if not exists public.inventory_items (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null check (length(trim(name)) between 1 and 120),
  category            text not null default 'Spare part'
                      check (category in ('Spare part', 'Tool', 'Refurbished device')),
  quantity            integer not null default 0 check (quantity >= 0),
  price               numeric(10, 2) not null default 0 check (price >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  created_at          timestamptz not null default now()
);

-- If the table already existed, these make sure it has every column the page uses.
-- (A column that is already there is left exactly as it is.)
alter table public.inventory_items add column if not exists name text not null default '';
alter table public.inventory_items add column if not exists category text not null default 'Spare part';
alter table public.inventory_items add column if not exists quantity integer not null default 0;
alter table public.inventory_items add column if not exists price numeric(10, 2) not null default 0;
alter table public.inventory_items add column if not exists low_stock_threshold integer not null default 3;
alter table public.inventory_items add column if not exists created_at timestamptz not null default now();

-- Only the admin may see and change the inventory.
alter table public.inventory_items enable row level security;

drop policy if exists "admin manages inventory" on public.inventory_items;
create policy "admin manages inventory" on public.inventory_items
  for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

grant select, insert, update, delete on public.inventory_items to authenticated;

-- =====================================================================
-- SHOP LISTINGS -> INVENTORY (automatic)
-- Every shop listing that is a Draft or Published has one row in the inventory,
-- in the category "Refurbished device". The database keeps it up to date by itself:
--   - a listing is created as Draft or Published   -> a row is added (quantity 1)
--   - its title or price changes                    -> the row's name and price follow
--   - it is reserved or sold                        -> the row is removed (it is not in stock any more)
--   - a reservation is cancelled (back to Published) -> the row comes back
--   - the listing is deleted                        -> the row is deleted too
-- Quantity and the low-stock level of a row can still be edited on the Inventory page.
-- The low-stock level starts at 0: a single refurbished device is not "low on stock".
-- Run once in Supabase: SQL Editor -> paste -> Run. Safe to re-run.
-- (This needs the INVENTORY section above to have been run first.)
-- =====================================================================

-- 1. Which listing a row comes from. Empty for items added by hand.
--    One listing can only have one row (the unique index), and the row goes away with the listing.
alter table public.inventory_items
  add column if not exists listing_id uuid references public.listings(id) on delete cascade;

create unique index if not exists inventory_items_listing_id_key
  on public.inventory_items (listing_id);

-- 2. The function that keeps the row in step with its listing.
create or replace function public.sync_listing_to_inventory()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('Draft', 'Published') then
    -- Add the row, or (if it exists) refresh its name and price. Quantity is left as it is.
    insert into public.inventory_items (listing_id, name, category, quantity, price, low_stock_threshold)
    values (new.id, new.title, 'Refurbished device', 1, new.price, 0)
    on conflict (listing_id) do update
      set name = excluded.name,
          price = excluded.price;
  else
    -- Reserved or Sold: the device is no longer in stock.
    delete from public.inventory_items where listing_id = new.id;
  end if;

  return new;
end;
$$;

-- 3. Run it after a listing is created, or when its status, title or price change.
drop trigger if exists sync_listing_to_inventory on public.listings;
create trigger sync_listing_to_inventory
  after insert or update of status, title, price on public.listings
  for each row
  execute function public.sync_listing_to_inventory();

-- 4. The listings that already exist: add a row for every Draft or Published one.
insert into public.inventory_items (listing_id, name, category, quantity, price, low_stock_threshold)
select l.id, l.title, 'Refurbished device', 1, l.price, 0
from public.listings l
where l.status in ('Draft', 'Published')
on conflict (listing_id) do nothing;

-- =====================================================================
-- ADMIN: MAKE SOMEONE AN ENGINEER, OR A CLIENT AGAIN  (admin_set_role)
-- Used by the "Add engineer" button and the "Remove" action on the admin statistics page.
-- Only run this if you do not have the original admin_set_role. The two have the same name and
-- arguments, so whichever you run last is the one that stays.
-- Run once in Supabase: SQL Editor -> paste -> Run. Safe to re-run.
-- =====================================================================
create or replace function public.admin_set_role(target uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_role text;
begin
  -- 1. Only the admin may change roles.
  if not public.is_admin(auth.uid()) then
    raise exception 'Only the admin can change roles.';
  end if;

  -- 2. The admin can only choose these two roles.
  if new_role not in ('client', 'engineer') then
    raise exception 'The role must be client or engineer.';
  end if;

  select role into old_role from public.profiles where id = target;
  if not found then
    raise exception 'This account does not exist.';
  end if;

  -- 3. The admin account itself is never changed here.
  if old_role = 'admin' then
    raise exception 'The admin account cannot be changed.';
  end if;

  -- Nothing to do if the person already has that role.
  if old_role = new_role then
    return;
  end if;

  -- 4. An engineer with devices that are not finished yet cannot become a client.
  --    ("not finished" is the same rule the statistics page uses for "Open now": completed_at is empty.)
  if old_role = 'engineer' and new_role = 'client' then
    if exists (
      select 1 from public.devices
      where engineer_id = target and completed_at is null
    ) then
      raise exception 'Reassign this engineer''s active devices first.';
    end if;
  end if;

  update public.profiles set role = new_role where id = target;
end;
$$;

-- Only logged-in users can call it (and the function itself checks that the caller is the admin).
revoke all on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- Tell the Supabase API about the new function straight away.
notify pgrst, 'reload schema';

-- =====================================================================
-- DELETE THE CHATS OF COMPLETED REPAIRS AFTER 30 DAYS
-- When a device becomes Completed, the database sets devices.closed_at and the chat is read-only.
-- The app only SHOWS the deletion date ("This chat will be deleted on ..."): a browser cannot delete anything
-- by itself. This section is what really deletes the messages, once a day.
--
-- Before you run it, look at what it will delete. This is permanent, nothing can bring the messages back:
--   select count(*) from public.messages m join public.devices d on d.id = m.device_id
--   where d.closed_at < now() - interval '30 days';
--
-- Needs the pg_cron extension. If "create extension" below fails, turn it on first in the dashboard:
-- Database -> Extensions -> pg_cron.
-- The 30 here must match CHAT_RETENTION_DAYS in lib/chat.ts. Change both together.
-- Run once in Supabase: SQL Editor -> paste -> Run. Safe to re-run.
-- =====================================================================

-- 1. The function that deletes the messages. It returns how many it deleted.
create or replace function public.delete_old_chats(retention_days int default 30)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  delete from public.messages m
  using public.devices d
  where d.id = m.device_id
    and d.closed_at is not null
    and d.closed_at < now() - make_interval(days => retention_days);

  get diagnostics removed = row_count;
  return removed;
end;
$$;

-- Nobody who uses the app may call it. Only the scheduled job (which runs as the database owner) does.
revoke all on function public.delete_old_chats(int) from public, anon, authenticated;

-- 2. Run it every day at 03:00 (database time, UTC). Running this again replaces the job, it does not add a second one.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('delete-old-chats', '0 3 * * *', $$select public.delete_old_chats(30)$$);
