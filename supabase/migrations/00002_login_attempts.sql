-- Track authentication attempts for rate limiting, monitoring, and anomaly detection.
-- Rows are inserted by server actions using the service-role key.
-- Readable only by admins.

create table if not exists public.login_attempts (
  id uuid primary key default gen_random_uuid(),
  email text,                          -- lowercased at insertion time (nullable for anonymous probes)
  ip text not null,                    -- client IP from x-forwarded-for / x-real-ip
  success boolean not null,
  reason text not null,                -- "ok" | "invalid_credentials" | "rate_limited" | ...
  user_agent text,                     -- truncated to 500 chars
  created_at timestamptz not null default now()
);

-- Fast lookup for "how many failed attempts for this email/ip recently?"
create index if not exists login_attempts_email_created_idx
  on public.login_attempts (email, created_at desc);

create index if not exists login_attempts_ip_created_idx
  on public.login_attempts (ip, created_at desc);

-- Enable RLS — default-deny, admin-only read
alter table public.login_attempts enable row level security;

-- Admins can read the whole log (for monitoring dashboards)
create policy "admins can read login_attempts"
  on public.login_attempts
  for select
  using (
    exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );

-- No one can directly insert via client — only service-role writes
-- (service-role bypasses RLS, so no insert policy needed)

-- Retention: auto-prune rows older than 90 days (runs via pg_cron if enabled,
-- otherwise run manually: delete from public.login_attempts where created_at < now() - interval '90 days';)
comment on table public.login_attempts is
  'Authentication attempt log. Prune rows older than 90 days periodically.';
