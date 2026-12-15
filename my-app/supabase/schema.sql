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
