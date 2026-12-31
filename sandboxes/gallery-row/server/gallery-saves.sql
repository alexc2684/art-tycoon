-- For a new Supabase project or an earlier snapshot-text installation.
-- A project already using save JSON and server timestamps needs no migration.
begin;

create table if not exists public.gallery_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  save jsonb not null check (
    jsonb_typeof(save) = 'object' and octet_length(save::text) <= 12582912
  ),
  updated_at timestamptz not null default clock_timestamp()
);

-- Preserve single campaigns and their timestamps. The game recognizes a
-- single campaign alongside the newer object containing all the save slots.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'gallery_saves' and column_name = 'snapshot'
  ) then
    alter table public.gallery_saves drop constraint gallery_saves_snapshot_check;
    alter table public.gallery_saves rename column snapshot to save;
    alter table public.gallery_saves alter column save type jsonb using save::jsonb;
    alter table public.gallery_saves add check (
      jsonb_typeof(save) = 'object' and octet_length(save::text) <= 12582912
    );
  end if;
end;
$$;

alter table public.gallery_saves enable row level security;
revoke all on public.gallery_saves from public, anon, authenticated;
grant select, insert (user_id, save), update (save)
  on public.gallery_saves to authenticated;

drop policy if exists read_own_save on public.gallery_saves;
drop policy if exists create_own_save on public.gallery_saves;
drop policy if exists update_own_save on public.gallery_saves;
create policy read_own_save on public.gallery_saves
  for select to authenticated using (user_id = (select auth.uid()));
create policy create_own_save on public.gallery_saves
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy update_own_save on public.gallery_saves
  for update to authenticated using (user_id = (select auth.uid()));

-- An update filtered by the timestamp the player saw must fail if another
-- device saved first. Only the database can change the timestamp.
create or replace function public.stamp_gallery_save() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;
revoke execute on function public.stamp_gallery_save() from public, anon, authenticated;
create or replace trigger stamp_gallery_save before update on public.gallery_saves
  for each row execute function public.stamp_gallery_save();

notify pgrst, 'reload schema';
commit;
