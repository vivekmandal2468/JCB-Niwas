-- JCB Niwas — Phase 3: Official Hostel Announcements
-- Run this once in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent).

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 120),
  body text not null check (char_length(trim(body)) between 5 and 1200),
  priority text not null default 'normal' check (priority in ('normal', 'urgent')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists announcements_active_idx
  on public.announcements (expires_at, created_at desc);

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row
  execute function public.set_row_updated_at();

alter table public.announcements enable row level security;

drop policy if exists "Authenticated users can read announcements" on public.announcements;
create policy "Authenticated users can read announcements"
  on public.announcements for select
  using (auth.role() = 'authenticated');
