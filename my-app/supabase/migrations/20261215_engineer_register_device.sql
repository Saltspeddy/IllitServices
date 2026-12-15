-- Register device (engineer): the engineer registers a device when the client brings it to the service.

-- The extra details from the registration form. The columns allow empty values so the devices
--  that already exist stay valid; they are required for every NEW device
alter table public.devices add column if not exists device_type       text;
alter table public.devices add column if not exists brand             text;
alter table public.devices add column if not exists model             text;
alter table public.devices add column if not exists purchase_year     int;
alter table public.devices add column if not exists serial_number     text;
alter table public.devices add column if not exists accessories       text[] not null default '{}';
alter table public.devices add column if not exists failure_type      text;
alter table public.devices add column if not exists powers_on         boolean;
alter table public.devices add column if not exists arrival_condition text;

alter table public.devices drop constraint if exists devices_device_type_check;
alter table public.devices add constraint devices_device_type_check
  check (device_type is null or device_type in ('Phone', 'Laptop', 'Tablet', 'Console', 'TV', 'Other'));

alter table public.devices drop constraint if exists devices_purchase_year_check;
alter table public.devices add constraint devices_purchase_year_check
  check (purchase_year is null or purchase_year between 1990 and 2100);

-- Engineers may add a device for a client, assigned to an engineer, already accepted
-- (registering it at the counter is the same as accepting it), with every required detail filled in.
-- Optional: serial number, accessories, condition on arrival, estimated ready date.
drop policy if exists "Engineers register devices" on public.devices;
create policy "Engineers register devices" on public.devices
  for insert with check (
    public.is_engineer(auth.uid())
    and public.is_engineer(engineer_id)
    and exists (select 1 from public.profiles p where p.id = client_id and p.role = 'client')
    and accepted_at is not null
    and device_type is not null
    and length(trim(coalesce(brand, ''))) > 0
    and length(trim(coalesce(model, ''))) > 0
    and purchase_year is not null
    and length(trim(coalesce(problem, ''))) > 0
    and failure_type is not null
    and powers_on is not null
  );

grant insert (client_id, engineer_id, name, problem, estimated_ready, accepted_at,
              device_type, brand, model, purchase_year, serial_number, accessories,
              failure_type, powers_on, arrival_condition)
  on public.devices to authenticated;


create or replace function public.search_clients(p_query text)
returns table (id uuid, full_name text, email text, phone text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_engineer(auth.uid()) then
    raise exception 'Only engineers can search for clients.';
  end if;

  return query
    select p.id, p.full_name, u.email::text, p.phone
    from profiles p
    join auth.users u on u.id = p.id
    where p.role = 'client'
      and (
        p_query = ''
        or p.full_name ilike '%' || p_query || '%'
        or p.username  ilike '%' || p_query || '%'
        or p.phone     ilike '%' || p_query || '%'
        or u.email     ilike '%' || p_query || '%'
      )
    order by p.full_name
    limit 10;
end;
$$;
