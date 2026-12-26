-- Tenzy-Hub content schema
--
-- Before running this script:
-- 1. Create your owner account in Supabase Authentication.
-- 2. Copy that account's UUID from Authentication > Users.
-- 3. Replace the all-zero UUID in the set_config call below with your UUID.
-- Run the complete file in the Supabase SQL Editor as the project owner.
-- Never put a password, secret key, or service_role key in this file.

select set_config(
  'tenzy.owner_user_id',
  '00000000-0000-0000-0000-000000000000',
  false
);

do $$
begin
  if current_setting('tenzy.owner_user_id') = '00000000-0000-0000-0000-000000000000' then
    raise exception 'Replace the all-zero UUID with your Supabase Authentication user UUID before running this script.';
  end if;
end
$$;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.owner_config (
  singleton boolean primary key default true check (singleton),
  owner_id uuid not null references auth.users (id) on delete restrict
);

revoke all on table private.owner_config from public, anon, authenticated;

insert into private.owner_config (singleton, owner_id)
values (true, current_setting('tenzy.owner_user_id')::uuid)
on conflict (singleton) do update
set owner_id = excluded.owner_id;

create or replace function public.is_tenzy_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.owner_config
    where singleton = true
      and owner_id = (select auth.uid())
  );
$$;

revoke all on function public.is_tenzy_owner() from public;
grant execute on function public.is_tenzy_owner() to anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 180),
  summary text not null default '' check (char_length(summary) <= 500),
  body text not null default '',
  source_url text check (source_url is null or source_url ~ '^https://'),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);

create table if not exists public.product_recommendations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 180),
  category text not null check (char_length(trim(category)) between 1 and 80),
  summary text not null check (char_length(trim(summary)) between 1 and 500),
  why_recommended text not null default '',
  source_name text not null check (char_length(trim(source_name)) between 1 and 120),
  official_url text not null check (official_url ~ '^https://'),
  affiliate_url text check (affiliate_url is null or affiliate_url ~ '^https://'),
  checked_at date not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 180),
  summary text not null default '' check (char_length(summary) <= 500),
  description text not null default '',
  project_url text check (project_url is null or project_url ~ '^https://'),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 180),
  details text not null default '',
  status text not null default 'planned'
    check (status in ('planned', 'in_progress', 'done')),
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

create or replace trigger product_recommendations_set_updated_at
before update on public.product_recommendations
for each row execute function public.set_updated_at();

create or replace trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

create or replace trigger plans_set_updated_at
before update on public.plans
for each row execute function public.set_updated_at();

alter table public.posts enable row level security;
alter table public.product_recommendations enable row level security;
alter table public.projects enable row level security;
alter table public.plans enable row level security;

revoke all on table public.posts, public.product_recommendations, public.projects, public.plans
from public, anon, authenticated;

grant select on table public.product_recommendations to anon, authenticated;
grant insert, update, delete on table public.product_recommendations to authenticated;
grant select, insert, update, delete on table public.posts, public.projects to authenticated;
grant select, insert, update, delete on table public.plans to authenticated;

drop policy if exists "Published posts are public; owner can read all" on public.posts;
drop policy if exists "Only owner can access posts" on public.posts;
create policy "Only owner can access posts"
on public.posts for select
to authenticated
using ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can create posts" on public.posts;
create policy "Only owner can create posts"
on public.posts for insert
to authenticated
with check ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can update posts" on public.posts;
create policy "Only owner can update posts"
on public.posts for update
to authenticated
using ((select public.is_tenzy_owner()))
with check ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can delete posts" on public.posts;
create policy "Only owner can delete posts"
on public.posts for delete
to authenticated
using ((select public.is_tenzy_owner()));

drop policy if exists "Published product recommendations are public; owner can read all"
on public.product_recommendations;
create policy "Published product recommendations are public; owner can read all"
on public.product_recommendations for select
to anon, authenticated
using (status = 'published' or (select public.is_tenzy_owner()));

drop policy if exists "Only owner can create product recommendations" on public.product_recommendations;
create policy "Only owner can create product recommendations"
on public.product_recommendations for insert
to authenticated
with check ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can update product recommendations" on public.product_recommendations;
create policy "Only owner can update product recommendations"
on public.product_recommendations for update
to authenticated
using ((select public.is_tenzy_owner()))
with check ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can delete product recommendations" on public.product_recommendations;
create policy "Only owner can delete product recommendations"
on public.product_recommendations for delete
to authenticated
using ((select public.is_tenzy_owner()));

drop policy if exists "Published projects are public; owner can read all" on public.projects;
drop policy if exists "Only owner can access projects" on public.projects;
create policy "Only owner can access projects"
on public.projects for select
to authenticated
using ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can create projects" on public.projects;
create policy "Only owner can create projects"
on public.projects for insert
to authenticated
with check ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can update projects" on public.projects;
create policy "Only owner can update projects"
on public.projects for update
to authenticated
using ((select public.is_tenzy_owner()))
with check ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can delete projects" on public.projects;
create policy "Only owner can delete projects"
on public.projects for delete
to authenticated
using ((select public.is_tenzy_owner()));

drop policy if exists "Only owner can access plans" on public.plans;
create policy "Only owner can access plans"
on public.plans for all
to authenticated
using ((select public.is_tenzy_owner()))
with check ((select public.is_tenzy_owner()));
