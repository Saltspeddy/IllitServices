-- Shop: every listing gets a category, so clients can filter by it.

-- existing listings get the default category "Laptops" (because I forgot to add categories)
alter table public.listings
  add column if not exists category text not null default 'Laptops';

alter table public.listings drop constraint if exists listings_category_check;
alter table public.listings
  add constraint listings_category_check
  check (category in ('Laptops', 'Phones', 'Tablets', 'Consoles'));

-- From now on the admin must choose a category for every new listing.
alter table public.listings alter column category drop default;