-- Extend admin action/target enums so the audit log stops silently dropping
-- rows because of constraint violations. Postgres requires ALTER TYPE ADD
-- VALUE to run outside a transaction, which is why this is a standalone,
-- idempotent migration.
--
-- What was broken before:
--   * admin-auth.ts logged successful logins as action_type = 'flag_resolved'
--     and target_type = 'user' — the latter isn't in admin_target_type and
--     the insert failed silently.
--   * flags/actions.ts logged provider suspensions as 'provider_suspended'
--     which didn't exist in admin_action_type.
--   * flags/actions.ts logged misuse resolutions as 'misuse_flag_resolved'
--     which also didn't exist.
--
-- The enum values are added here so the call sites (fixed in the same
-- change) can insert real rows into admin_actions.

ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'admin_login';
ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'provider_suspended';
ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'misuse_flag_resolved';

ALTER TYPE admin_target_type ADD VALUE IF NOT EXISTS 'user';
