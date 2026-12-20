create table if not exists public.user_salary_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null default '' check (char_length(username) <= 32),
  weeks jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_user_salary_data_updated_at
  on public.user_salary_data(updated_at desc);

alter table public.user_salary_data enable row level security;

drop policy if exists "salary_data_select_own" on public.user_salary_data;
create policy "salary_data_select_own"
  on public.user_salary_data
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "salary_data_insert_own" on public.user_salary_data;
create policy "salary_data_insert_own"
  on public.user_salary_data
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "salary_data_update_own" on public.user_salary_data;
create policy "salary_data_update_own"
  on public.user_salary_data
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "salary_data_delete_own" on public.user_salary_data;
create policy "salary_data_delete_own"
  on public.user_salary_data
  for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.touch_user_salary_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_salary_updated_at on public.user_salary_data;
create trigger trg_user_salary_updated_at
  before update on public.user_salary_data
  for each row
  execute function public.touch_user_salary_updated_at();

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;
  delete from public.user_salary_data where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
