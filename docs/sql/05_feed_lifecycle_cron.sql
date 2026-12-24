-- JCB Niwas — Stage 6 (Optional): Postgres pg_cron Auto-Close Job
-- If pg_cron is enabled in Supabase (Database -> Extensions -> pg_cron),
-- run this once so resolved tickets auto-close 24h after resolved_at.

select
  cron.schedule(
    'jcb-auto-close-resolved-tickets',
    '15 * * * *',
    $$
      update public.tickets
         set status = 'closed',
             closed_at = now()
       where status = 'resolved'
         and resolved_at is not null
         and resolved_at <= now() - interval '24 hours';
    $$
  );
