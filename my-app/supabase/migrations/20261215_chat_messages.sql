-- Messages between client and engineer assigned to a device

create table if not exists public.messages (
  id        uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body      text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- indexing to load messages faster from db
create index if not exists messages_device_created_idx
    on public.messages (device_id, created_at);

-- only let client and engineer read/write
alter table public.messages enable row level security;

drop policy if exists "read the chat of my devices" on public.messages;
create policy "read the chat of my devices" on public.messages
  for select using (
    exists (
      select 1 from public.devices d
      where d.id = messages.device_id
        and (d.client_id = auth.uid() or d.engineer_id = auth.uid())
    )
  );

drop policy if exists "write in the chat of my devices" on public.messages;
create policy "write in the chat of my devices" on public.messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.devices d
      where d.id = messages.device_id
        and (d.client_id = auth.uid() or d.engineer_id = auth.uid())
    )
  );

grant select, insert on public.messages to authenticated;

do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    ) then
        alter publication supabase_realtime add table public.messages;
    end if;
end $$;