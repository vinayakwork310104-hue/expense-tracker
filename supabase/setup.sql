-- Run once in the Supabase SQL editor. It makes the table the tracker syncs with. Running it again is harmless.
create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  part text not null check (part in ('expenses', 'rules', 'budgets', 'marks', 'learned', 'cats', 'loans', 'prefs')),
  id text not null check (char_length(id) between 1 and 300),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 20000),
  u bigint not null,
  at timestamptz not null default clock_timestamp(),
  primary key (user_id, part, id)
);
create index if not exists records_at on public.records (user_id, at);

-- The newest change wins: an older copy never replaces a newer one.
create or replace function public.records_newest() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.u <= old.u then return null; end if;
  new.at := clock_timestamp();
  return new;
end $$;
drop trigger if exists records_newest on public.records;
create trigger records_newest before insert or update on public.records for each row execute function public.records_newest();

-- Each login can reach only its own rows. Nobody can reach anything without signing in.
alter table public.records enable row level security;
revoke all on public.records from anon, authenticated;
grant select, insert, update on public.records to authenticated;
drop policy if exists "read own" on public.records;
drop policy if exists "add own" on public.records;
drop policy if exists "change own" on public.records;
create policy "read own" on public.records for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own" on public.records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
