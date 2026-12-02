-- ==============================================================================
-- LIFESYNC 2.0 — RECURRING TASKS IDEMPOTENCY & CONCURRENCY SAFETY
-- Migration: 20261117000000_recurring_tasks_idempotency.sql
-- ==============================================================================

-- Create a partial unique index on public.tasks for recurring tasks.
-- Ensures that only one task occurrence can exist for a specific recurring rule
-- on a given plan_date for a user, preventing race conditions or duplicate generation.
-- Normal non-recurring tasks (where recurring_rule_id IS NULL) are unaffected.

CREATE UNIQUE INDEX IF NOT EXISTS idx_tasks_user_date_recurring
ON public.tasks(user_id, plan_date, recurring_rule_id)
WHERE recurring_rule_id IS NOT NULL;
