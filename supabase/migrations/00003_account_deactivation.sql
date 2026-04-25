-- Account deactivation (soft delete) + permanent deletion support.
-- Soft delete: user can reactivate within the grace window by logging in.
-- Hard delete: irreversible, happens either on user request or after grace window expires.

-- Add deactivation columns to users table
alter table public.users
  add column if not exists deactivated_at timestamptz,
  add column if not exists deactivation_reason text,
  add column if not exists marked_for_deletion_at timestamptz;

-- Index for the scheduled job that purges expired deactivations
create index if not exists users_marked_for_deletion_idx
  on public.users (marked_for_deletion_at)
  where marked_for_deletion_at is not null;

-- Index for "is this user active?" lookups
create index if not exists users_deactivated_at_idx
  on public.users (deactivated_at)
  where deactivated_at is not null;

comment on column public.users.deactivated_at is
  'When set, account is soft-deleted. User cannot log in. Can be reactivated by admin or automatic re-login within grace window.';

comment on column public.users.marked_for_deletion_at is
  'When set, account is scheduled for permanent deletion. 30-day grace window; after that, a scheduled job purges the row.';

