-- MzansiBuilds — initial schema, RLS, realtime, storage
-- Run in Supabase SQL Editor or via `supabase db push` when using Supabase CLI.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles (linked to auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  bio text not null default '',
  tech_stack text[] not null default '{}',
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists users_username_idx on public.users (username);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  description text not null,
  tech_stack text[] not null default '{}',
  stage text not null,
  support_needed text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_stage_check check (stage in ('Idea','MVP','Scaling','Completed'))
);

create index if not exists projects_owner_idx on public.projects (owner_id);
create index if not exists projects_stage_idx on public.projects (stage);
create index if not exists projects_updated_at_idx on public.projects (updated_at desc);

-- ---------------------------------------------------------------------------
-- Milestones
-- ---------------------------------------------------------------------------
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.users (id) on delete restrict,
  title text not null,
  description text not null,
  occurred_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists milestones_project_occurred_idx
  on public.milestones (project_id, occurred_at desc, created_at desc);

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.users (id) on delete restrict,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_project_created_idx
  on public.comments (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Collaboration requests
-- ---------------------------------------------------------------------------
create table if not exists public.collaboration_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  requester_id uuid not null references public.users (id) on delete cascade,
  message text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint collab_status_check check (status in ('pending','accepted','declined','cancelled')),
  constraint collab_unique_request unique (project_id, requester_id)
);

create index if not exists collab_project_status_idx
  on public.collaboration_requests (project_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- Optional: celebrations snapshot (app reads from projects; table for audit)
-- ---------------------------------------------------------------------------
create table if not exists public.celebrations (
  project_id uuid primary key references public.projects (id) on delete cascade,
  owner_id uuid not null references public.users (id) on delete cascade,
  completed_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto snapshot when project completes (optional)
-- ---------------------------------------------------------------------------
create or replace function public.sync_celebration_on_complete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.stage = 'Completed' and new.completed_at is not null then
    insert into public.celebrations (project_id, owner_id, completed_at)
    values (new.id, new.owner_id, new.completed_at)
    on conflict (project_id) do update
      set completed_at = excluded.completed_at,
          owner_id = excluded.owner_id;
  elsif new.stage <> 'Completed' then
    delete from public.celebrations where project_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists projects_celebration_sync on public.projects;
create trigger projects_celebration_sync
  after insert or update of stage, completed_at on public.projects
  for each row execute function public.sync_celebration_on_complete();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.milestones enable row level security;
alter table public.comments enable row level security;
alter table public.collaboration_requests enable row level security;
alter table public.celebrations enable row level security;

-- users
drop policy if exists users_read on public.users;
create policy users_read on public.users for select to authenticated using (true);

drop policy if exists users_insert_own on public.users;
create policy users_insert_own on public.users for insert to authenticated
  with check (id = auth.uid());

drop policy if exists users_update_own on public.users;
create policy users_update_own on public.users for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- projects
drop policy if exists projects_read on public.projects;
create policy projects_read on public.projects for select to authenticated using (true);

drop policy if exists projects_insert_own on public.projects;
create policy projects_insert_own on public.projects for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists projects_update_own on public.projects;
create policy projects_update_own on public.projects for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists projects_delete_own on public.projects;
create policy projects_delete_own on public.projects for delete to authenticated
  using (owner_id = auth.uid());

-- milestones
drop policy if exists milestones_read on public.milestones;
create policy milestones_read on public.milestones for select to authenticated using (true);

drop policy if exists milestones_insert_owner on public.milestones;
create policy milestones_insert_owner on public.milestones for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists milestones_delete_owner on public.milestones;
create policy milestones_delete_owner on public.milestones for delete to authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

-- comments
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated using (true);

drop policy if exists comments_insert_self on public.comments;
create policy comments_insert_self on public.comments for insert to authenticated
  with check (author_id = auth.uid());

drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments for delete to authenticated
  using (author_id = auth.uid());

-- collaboration_requests
drop policy if exists collab_read on public.collaboration_requests;
create policy collab_read on public.collaboration_requests for select to authenticated
  using (
    requester_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists collab_insert_self on public.collaboration_requests;
create policy collab_insert_self on public.collaboration_requests for insert to authenticated
  with check (requester_id = auth.uid());

drop policy if exists collab_update_owner_or_requester on public.collaboration_requests;
create policy collab_update_owner_or_requester on public.collaboration_requests for update to authenticated
  using (
    requester_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    requester_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

-- celebrations (read all authenticated; writes via trigger as security definer)
drop policy if exists celebrations_read on public.celebrations;
create policy celebrations_read on public.celebrations for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Realtime — run once per table (skip lines that error if already added).
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.projects;
alter publication supabase_realtime add table public.milestones;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.collaboration_requests;

-- ---------------------------------------------------------------------------
-- Storage: avatars bucket + policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects for select to public
  using (bucket_id = 'avatars');

-- Object path must be "{auth.uid()}/..." (matches app upload path).
drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and name like (auth.uid()::text || '/%')
  );

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and name like (auth.uid()::text || '/%'))
  with check (bucket_id = 'avatars' and name like (auth.uid()::text || '/%'));

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and name like (auth.uid()::text || '/%'));
