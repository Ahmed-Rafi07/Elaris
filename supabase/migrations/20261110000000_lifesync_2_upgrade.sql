-- ==============================================================================
-- LIFESYNC 2.0 — SAAS PRODUCTION SCHEMA UPGRADE
-- Multi-Tenant RLS, AI Accountability Coach, Focus Sessions, Streaks, XP Ledger,
-- Weekly Reviews & Achievements
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. AI CONVERSATIONS & STRUCTURED EVALUATION MESSAGES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  context_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'clarification_needed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_date ON public.ai_conversations(user_id, context_date);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  verification_level TEXT CHECK (verification_level IN ('self_reported', 'ai_reviewed', 'externally_verified')),
  evaluation JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON public.ai_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_user ON public.ai_messages(user_id);

-- ------------------------------------------------------------------------------
-- 2. FOCUS SESSIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  task_title TEXT,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  target_minutes INTEGER NOT NULL CHECK (target_minutes > 0),
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  session_type TEXT NOT NULL DEFAULT 'pomodoro' CHECK (session_type IN ('pomodoro', 'short_break', 'long_break', 'custom', 'free_flow')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_user ON public.focus_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_date ON public.focus_sessions(user_id, created_at);

-- ------------------------------------------------------------------------------
-- 3. XP LEDGER (IDEMPOTENT REWARD PREVENTION)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.xp_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_xp_user_source UNIQUE (user_id, source_type, source_id)
);
CREATE INDEX IF NOT EXISTS idx_xp_ledger_user ON public.xp_ledger(user_id);

-- ------------------------------------------------------------------------------
-- 4. USER STREAKS (5 SEPARATE STREAK TRACKS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  streak_type TEXT NOT NULL CHECK (streak_type IN ('planning', 'task', 'coding', 'study', 'habit')),
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_activity_date DATE NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_streak_type UNIQUE (user_id, streak_type)
);
CREATE INDEX IF NOT EXISTS idx_user_streaks_user ON public.user_streaks(user_id);

-- ------------------------------------------------------------------------------
-- 5. ACHIEVEMENTS & UNLOCK LEDGER
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_key TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT uq_user_achievement UNIQUE (user_id, achievement_key)
);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON public.user_achievements(user_id);

-- ------------------------------------------------------------------------------
-- 6. WEEKLY REVIEWS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.weekly_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start_date DATE NOT NULL,
  week_end_date DATE NOT NULL,
  went_well TEXT,
  needs_improvement TEXT,
  postponed_review TEXT,
  next_week_priorities TEXT,
  ai_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_week UNIQUE (user_id, week_start_date)
);
CREATE INDEX IF NOT EXISTS idx_weekly_reviews_user ON public.weekly_reviews(user_id);

-- ------------------------------------------------------------------------------
-- 7. DISMISSED PROGRESS INSIGHTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dismissed_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  insight_key TEXT NOT NULL,
  dismissed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_insight UNIQUE (user_id, insight_key)
);
CREATE INDEX IF NOT EXISTS idx_dismissed_insights_user ON public.dismissed_insights(user_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) FOR LIFESYNC 2.0 TABLES
-- ==============================================================================

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dismissed_insights ENABLE ROW LEVEL SECURITY;

-- AI Conversations
CREATE POLICY "ai_conversations_select" ON public.ai_conversations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ai_conversations_insert" ON public.ai_conversations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ai_conversations_update" ON public.ai_conversations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ai_conversations_delete" ON public.ai_conversations FOR DELETE USING (auth.uid() = user_id);

-- AI Messages
CREATE POLICY "ai_messages_select" ON public.ai_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ai_messages_insert" ON public.ai_messages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ai_messages_update" ON public.ai_messages FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ai_messages_delete" ON public.ai_messages FOR DELETE USING (auth.uid() = user_id);

-- Focus Sessions
CREATE POLICY "focus_sessions_select" ON public.focus_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "focus_sessions_insert" ON public.focus_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "focus_sessions_update" ON public.focus_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "focus_sessions_delete" ON public.focus_sessions FOR DELETE USING (auth.uid() = user_id);

-- XP Ledger
CREATE POLICY "xp_ledger_select" ON public.xp_ledger FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "xp_ledger_insert" ON public.xp_ledger FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User Streaks
CREATE POLICY "user_streaks_select" ON public.user_streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_streaks_insert" ON public.user_streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_streaks_update" ON public.user_streaks FOR UPDATE USING (auth.uid() = user_id);

-- User Achievements
CREATE POLICY "user_achievements_select" ON public.user_achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_achievements_insert" ON public.user_achievements FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Weekly Reviews
CREATE POLICY "weekly_reviews_select" ON public.weekly_reviews FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "weekly_reviews_insert" ON public.weekly_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "weekly_reviews_update" ON public.weekly_reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "weekly_reviews_delete" ON public.weekly_reviews FOR DELETE USING (auth.uid() = user_id);

-- Dismissed Insights
CREATE POLICY "dismissed_insights_select" ON public.dismissed_insights FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "dismissed_insights_insert" ON public.dismissed_insights FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "dismissed_insights_delete" ON public.dismissed_insights FOR DELETE USING (auth.uid() = user_id);

