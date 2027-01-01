-- Classeur d'algos : base de données et stockage des captures.
-- À coller dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

create table if not exists public.algs (
  user_id    uuid    not null default auth.uid() references auth.users on delete cascade,
  id         text    not null,
  ev         text    not null,
  sub        text    not null default '',
  name       text    not null default '',
  note       text    not null default '',
  st         smallint not null default 0,
  t          bigint,
  updated_at bigint  not null,
  deleted    boolean not null default false,
  srv        bigint  not null default 0,
  primary key (user_id, id)
);

create table if not exists public.settings (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  subs       jsonb,
  shown      jsonb,
  hid        jsonb,
  updated_at bigint not null default 0
);

-- Horodatage côté serveur, utilisé pour récupérer les nouveautés.
create or replace function public.algs_set_srv() returns trigger
language plpgsql as $$
begin
  new.srv := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  return new;
end $$;
drop trigger if exists algs_srv on public.algs;
create trigger algs_srv before insert or update on public.algs
  for each row execute function public.algs_set_srv();
create index if not exists algs_user_srv on public.algs (user_id, srv);

-- Les projets Supabase récents n'accordent plus ces droits par défaut : sans eux,
-- les utilisateurs connectés ne peuvent ni lire ni écrire leurs fiches.
grant select, insert, update, delete on public.algs, public.settings to authenticated;
revoke all on public.algs, public.settings from anon;

-- Chacun ne voit et ne modifie que ses propres données.
alter table public.algs enable row level security;
alter table public.settings enable row level security;
drop policy if exists "algs: own rows" on public.algs;
create policy "algs: own rows" on public.algs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "settings: own row" on public.settings;
create policy "settings: own row" on public.settings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Stockage privé des images : un dossier par utilisateur.
insert into storage.buckets (id, name, public, file_size_limit)
values ('captures', 'captures', false, 5242880)
on conflict (id) do nothing;

drop policy if exists "captures: read own" on storage.objects;
create policy "captures: read own" on storage.objects for select to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "captures: add own" on storage.objects;
create policy "captures: add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "captures: update own" on storage.objects;
create policy "captures: update own" on storage.objects for update to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "captures: delete own" on storage.objects;
create policy "captures: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
