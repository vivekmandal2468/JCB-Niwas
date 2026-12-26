-- JCB Niwas — Phase 2: Feed Tickets, Upvotes, Reports & Site Settings
-- Run this once in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent).

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,

  title text not null check (char_length(trim(title)) between 3 and 120),
  description text not null check (char_length(trim(description)) between 5 and 1000),
  category text not null check (
    category in (
      'ELECTRICITY',
      'PLUMBING',
      'WATER_COOLER',
      'WIFI',
      'CLEANLINESS',
      'FURNITURE',
      'OTHER'
    )
  ),
  floor text not null check (
    floor in ('GROUND', 'FIRST', 'SECOND', 'THIRD', 'COMMON_AREA')
  ),
  spot text not null check (char_length(trim(spot)) between 2 and 120),
  photo_path text,

  status text not null default 'open' check (
    status in ('open', 'resolved', 'reopened', 'closed')
  ),
  reopen_count integer not null default 0 check (reopen_count between 0 and 2),
  upvote_count integer not null default 0 check (upvote_count >= 0),

  admin_note text,
  admin_note_by uuid references public.profiles(id) on delete set null,
  admin_note_at timestamptz,

  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  closed_at timestamptz,
  warden_escalated_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_upvotes (
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ticket_id, user_id)
);

create table if not exists public.ticket_reports (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 3 and 300),
  status text not null default 'pending' check (status in ('pending', 'dismissed')),
  dismissed_by uuid references public.profiles(id) on delete set null,
  dismissed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (ticket_id, reporter_id)
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INDEXES (for Live/Resolved pills, Newest/Oldest/Upvotes sort & 24h limit)
-- ============================================================================

create index if not exists tickets_status_created_idx
  on public.tickets (status, created_at desc);

create index if not exists tickets_status_upvotes_idx
  on public.tickets (status, upvote_count desc, created_at desc);

create index if not exists tickets_author_created_idx
  on public.tickets (author_id, created_at desc);

create index if not exists ticket_upvotes_user_idx
  on public.ticket_upvotes (user_id, ticket_id);

create index if not exists ticket_reports_status_created_idx
  on public.ticket_reports (status, created_at desc);

-- ============================================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================================

-- 3a. Shared updated_at timestamp trigger
create or replace function public.set_row_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tickets_updated_at on public.tickets;
create trigger trg_tickets_updated_at
  before update on public.tickets
  for each row
  execute function public.set_row_updated_at();

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row
  execute function public.set_row_updated_at();

-- 3b. Enforce max 2 tickets per rolling 24 hours atomically (15 for test account)
create or replace function public.enforce_daily_ticket_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
  author_email text;
  max_daily integer := 2;
begin
  -- Serialize concurrent inserts by the same author within this transaction
  perform pg_advisory_xact_lock(hashtext(new.author_id::text));

  select lower(email)
    into author_email
    from public.profiles
   where id = new.author_id;

  if author_email = 'vivekkumarmandal_23se176@dtu.ac.in' then
    max_daily := 15;
  end if;

  select count(*)
    into recent_count
    from public.tickets
   where author_id = new.author_id
     and created_at >= now() - interval '24 hours';

  if recent_count >= max_daily then
    raise exception 'Daily limit reached: you can raise at most % tickets every 24 hours.', max_daily
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_daily_ticket_limit on public.tickets;
create trigger trg_enforce_daily_ticket_limit
  before insert on public.tickets
  for each row
  execute function public.enforce_daily_ticket_limit();

-- 3c. Keep tickets.upvote_count in sync with ticket_upvotes automatically
create or replace function public.sync_ticket_upvote_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.tickets
       set upvote_count = upvote_count + 1
     where id = new.ticket_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.tickets
       set upvote_count = greatest(0, upvote_count - 1)
     where id = old.ticket_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_ticket_upvote_insert on public.ticket_upvotes;
create trigger trg_sync_ticket_upvote_insert
  after insert on public.ticket_upvotes
  for each row
  execute function public.sync_ticket_upvote_count();

drop trigger if exists trg_sync_ticket_upvote_delete on public.ticket_upvotes;
create trigger trg_sync_ticket_upvote_delete
  after delete on public.ticket_upvotes
  for each row
  execute function public.sync_ticket_upvote_count();

-- 3d. Enforce valid ticket state transitions & protect system-managed columns
create or replace function public.guard_ticket_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_role text;
  is_staff boolean := false;
begin
  -- Allow trusted server-side service_role / cron jobs (no user JWT)
  if actor_id is null then
    return new;
  end if;

  select role into actor_role
    from public.profiles
   where id = actor_id;

  is_staff := actor_role in ('admin', 'super_admin');

  -- Never allow changing immutable ownership or creation timestamp
  new.author_id := old.author_id;
  new.created_at := old.created_at;

  -- Upvote count is only modified by sync_ticket_upvote_count trigger
  if new.upvote_count is distinct from old.upvote_count and pg_trigger_depth() <= 1 then
    raise exception 'upvote_count cannot be modified directly.';
  end if;

  -- Staff actions: mark note or resolve an open/reopened ticket
  if is_staff then
    if actor_id <> old.author_id then
      new.title := old.title;
      new.description := old.description;
      new.category := old.category;
      new.floor := old.floor;
      new.spot := old.spot;
      new.photo_path := old.photo_path;
      new.reopen_count := old.reopen_count;
    end if;

    if new.admin_note is distinct from old.admin_note then
      new.admin_note_by := actor_id;
      new.admin_note_at := now();
    end if;

    if new.status is distinct from old.status then
      if not (old.status in ('open', 'reopened') and new.status = 'resolved') then
        raise exception 'Staff can only move open/reopened tickets to resolved.';
      end if;
      new.resolved_by := actor_id;
      new.resolved_at := now();
    end if;
    return new;
  end if;

  -- Student actions: must be the original author
  if actor_id <> old.author_id then
    raise exception 'You can only update your own tickets.';
  end if;

  -- Students cannot modify admin fields
  if new.admin_note is distinct from old.admin_note
     or new.admin_note_by is distinct from old.admin_note_by
     or new.admin_note_at is distinct from old.admin_note_at
     or new.resolved_by is distinct from old.resolved_by
     or new.warden_escalated_at is distinct from old.warden_escalated_at then
    raise exception 'Students cannot modify admin fields.';
  end if;

  -- Case 1: Editing content while open or reopened (no status change)
  if new.status = old.status then
    if old.status not in ('open', 'reopened') then
      raise exception 'Closed or resolved tickets cannot be edited.';
    end if;
    new.reopen_count := old.reopen_count;
    new.resolved_at := old.resolved_at;
    new.closed_at := old.closed_at;
    return new;
  end if;

  -- Case 2: Confirming resolution (resolved -> closed)
  if old.status = 'resolved' and new.status = 'closed' then
    new.resolved_at := old.resolved_at;
    new.closed_at := now();
    return new;
  end if;

  -- Case 3: Rejecting resolution (resolved -> reopened, max 2 times)
  if old.status = 'resolved' and new.status = 'reopened' then
    if old.reopen_count >= 2 then
      raise exception 'Maximum reopen limit (2) reached for this ticket.';
    end if;
    new.reopen_count := old.reopen_count + 1;
    new.resolved_at := null;
    new.resolved_by := null;
    return new;
  end if;

  raise exception 'Invalid ticket status transition from % to %.', old.status, new.status;
end;
$$;

drop trigger if exists trg_guard_ticket_update on public.tickets;
create trigger trg_guard_ticket_update
  before update on public.tickets
  for each row
  execute function public.guard_ticket_update();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.tickets enable row level security;
alter table public.ticket_upvotes enable row level security;
alter table public.ticket_reports enable row level security;
alter table public.site_settings enable row level security;

-- Helper check: is current user admin or super_admin?
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles
     where id = auth.uid()
       and role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles
     where id = auth.uid()
       and role = 'super_admin'
  );
$$;

-- --- tickets policies ---

drop policy if exists "Authenticated users can read tickets" on public.tickets;
create policy "Authenticated users can read tickets"
  on public.tickets
  for select
  to authenticated
  using (true);

drop policy if exists "Students can create own open tickets" on public.tickets;
create policy "Students can create own open tickets"
  on public.tickets
  for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and status = 'open'
    and reopen_count = 0
    and upvote_count = 0
    and admin_note is null
    and resolved_by is null
    and resolved_at is null
    and closed_at is null
  );

drop policy if exists "Author or staff can update tickets" on public.tickets;
create policy "Author or staff can update tickets"
  on public.tickets
  for update
  to authenticated
  using (auth.uid() = author_id or public.is_staff())
  with check (auth.uid() = author_id or public.is_staff());

drop policy if exists "Author (while live) or super admin can delete tickets" on public.tickets;
create policy "Author (while live) or super admin can delete tickets"
  on public.tickets
  for delete
  to authenticated
  using (
    public.is_super_admin()
    or (auth.uid() = author_id and status in ('open', 'reopened'))
  );

-- --- ticket_upvotes policies ---

drop policy if exists "Authenticated users can read upvotes" on public.ticket_upvotes;
create policy "Authenticated users can read upvotes"
  on public.ticket_upvotes
  for select
  to authenticated
  using (true);

drop policy if exists "Users can upvote as themselves" on public.ticket_upvotes;
create policy "Users can upvote as themselves"
  on public.ticket_upvotes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove own upvote" on public.ticket_upvotes;
create policy "Users can remove own upvote"
  on public.ticket_upvotes
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- --- ticket_reports policies ---

drop policy if exists "Reporters and super admins can read reports" on public.ticket_reports;
create policy "Reporters and super admins can read reports"
  on public.ticket_reports
  for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_super_admin());

drop policy if exists "Users can report a ticket once" on public.ticket_reports;
create policy "Users can report a ticket once"
  on public.ticket_reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id and status = 'pending');

drop policy if exists "Super admins can update reports" on public.ticket_reports;
create policy "Super admins can update reports"
  on public.ticket_reports
  for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- --- site_settings policies ---

drop policy if exists "Anyone can read site settings" on public.site_settings;
create policy "Anyone can read site settings"
  on public.site_settings
  for select
  using (true);

drop policy if exists "Staff can insert site settings" on public.site_settings;
create policy "Staff can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_staff());

drop policy if exists "Staff can update site settings" on public.site_settings;
create policy "Staff can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ============================================================================
-- 5. SEED DEFAULTS
-- ============================================================================

insert into public.site_settings (key, value)
values (
  'whatsapp_community_url',
  'https://chat.whatsapp.com/ILNjYvxkNI6FGdgkomf5NK?s=cl&p=a&iam=2'
)
on conflict (key) do nothing;
