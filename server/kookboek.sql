-- Tabel voor Eiwitrijk Eten. Uitvoeren in Supabase: SQL Editor > New query > Run.
-- Eén rij per recept, foto, product, planning en instelling. v is leeg als iets verwijderd is.
create table if not exists public.kook_docs (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  k          text not null,
  v          jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, k)
);

create or replace function public.kook_docs_tijd() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists kook_docs_tijd on public.kook_docs;
create trigger kook_docs_tijd before insert or update on public.kook_docs
  for each row execute function public.kook_docs_tijd();

alter table public.kook_docs enable row level security;

-- Zonder inloggen geen toegang; ingelogd alleen bij je eigen rijen.
revoke all on public.kook_docs from anon, authenticated;
grant select, insert, update, delete on public.kook_docs to authenticated;
drop policy if exists "eigen rijen" on public.kook_docs;
create policy "eigen rijen" on public.kook_docs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
