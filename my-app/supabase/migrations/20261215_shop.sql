-- Shop: refurbished devices listed by the admin, browsed, reserved and bought by clients.

create table if not exists public.listings (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(trim(title)) between 1 and 120),
  condition   text not null check (condition in ('Like new', 'Slightly used', 'Used', 'For parts')),
  price       numeric(10, 2) not null check (price > 0),
  description text not null default '',
  picture_url text,
  status      text not null default 'Draft'
              check (status in ('Draft', 'Published', 'Reserved', 'Sold')),
  buyer_id    uuid references public.profiles(id),
  reserved_at timestamptz,
  sold_at     timestamptz,
  created_at  timestamptz not null default now(),
  constraint listings_buyer_matches_status
    check ((status in ('Reserved', 'Sold')) = (buyer_id is not null))
);

-- purchase/receipt
create table if not exists public.purchases (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null unique references public.listings(id),
  buyer_id   uuid not null references public.profiles(id),
  amount     numeric(10, 2) not null,
  paid_at    timestamptz not null default now()
);

alter table public.listings enable row level security;

drop policy if exists "see listings" on public.listings;
create policy "see listings" on public.listings
  for select using (
    status = 'Published'
    or buyer_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "admin manages listings" on public.listings;
create policy "admin manages listings" on public.listings
  for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

alter table public.purchases enable row level security;

drop policy if exists "see purchases" on public.purchases;
create policy "see purchases" on public.purchases
  for select using (
    buyer_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

grant select, insert, update, delete on public.listings to authenticated;
grant select on public.purchases to authenticated;


-- functions for clients

create or replace function public.reserve_listing(p_listing uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Log in to reserve a device.';
  end if;

  update listings
     set status = 'Reserved', buyer_id = auth.uid(), reserved_at = now()
   where id = p_listing and status = 'Published';

  if not found then
    raise exception 'This device is no longer available.';
  end if;
end;
$$;


create or replace function public.cancel_reservation(p_listing uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update listings
     set status = 'Published', buyer_id = null, reserved_at = null
   where id = p_listing and status = 'Reserved' and buyer_id = auth.uid();

  if not found then
    raise exception 'You have no reservation for this device.';
  end if;
end;
$$;


create or replace function public.pay_for_listing(p_listing uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_price numeric(10, 2);
begin
  update listings
     set status = 'Sold', sold_at = now()
   where id = p_listing and status = 'Reserved' and buyer_id = auth.uid()
  returning title, price into v_title, v_price;

  if not found then
    raise exception 'Reserve the device before paying for it.';
  end if;

  insert into purchases (listing_id, buyer_id, amount)
  values (p_listing, auth.uid(), v_price);

  insert into notifications (id, user_id, device_id, message, read, created_at)
  values (gen_random_uuid(), auth.uid(), null,
          'Receipt: you paid ' || v_price || ' RON for ' || v_title || '. Thank you!',
          false, now());
end;
$$;