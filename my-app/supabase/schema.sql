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
