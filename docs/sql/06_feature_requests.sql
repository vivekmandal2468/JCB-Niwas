-- JCB Niwas — Phase 3: Feature Requests / Note to Developer
-- Run this once in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent).

create table if not exists public.feature_requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category text not null default 'FEATURE' check (
    category in ('FEATURE', 'BUG', 'NOTE')
  ),
  message text not null check (char_length(trim(message)) between 5 and 800),
  status text not null default 'new' check (
    status in ('new', 'planned', 'done')
  ),
  created_at timestamptz not null default now()
);

create index if not exists feature_requests_author_created_idx
  on public.feature_requests (author_id, created_at desc);

create index if not exists feature_requests_status_created_idx
  on public.feature_requests (status, created_at desc);

alter table public.feature_requests enable row level security;

drop policy if exists "Users can view their own feature requests" on public.feature_requests;
create policy "Users can view their own feature requests"
  on public.feature_requests for select
  using (auth.uid() = author_id);

drop policy if exists "Users can insert their own feature requests" on public.feature_requests;
create policy "Users can insert their own feature requests"
  on public.feature_requests for insert
  with check (auth.uid() = author_id);
