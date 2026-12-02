-- ==============================================================================
-- LIFESYNC — DATABASE SCHEMA & ROW LEVEL SECURITY MIGRATION
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. PROFILES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  week_start_day SMALLINT NOT NULL DEFAULT 1 CHECK (week_start_day BETWEEN 0 AND 6),
  default_category_id UUID,
  daily_planning_reminder_time TIME WITHOUT TIME ZONE DEFAULT '07:00:00',
  evening_review_reminder_time TIME WITHOUT TIME ZONE DEFAULT '21:00:00',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 2. CATEGORIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#A3E635',
  icon TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_categories_user ON public.categories(user_id);

-- ------------------------------------------------------------------------------
-- 3. DAILY PLANS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  is_finalized BOOLEAN NOT NULL DEFAULT FALSE,
  finalized_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_plan_date UNIQUE (user_id, plan_date)
);
CREATE INDEX IF NOT EXISTS idx_daily_plans_user_date ON public.daily_plans(user_id, plan_date);

-- ------------------------------------------------------------------------------
-- 4. RECURRING TASK RULES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recurring_task_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekdays', 'weekly', 'monthly', 'custom')),
  days_of_week SMALLINT[] DEFAULT '{}', -- e.g. {1,2,3,4,5} for Mon-Fri
  estimated_duration_minutes INTEGER DEFAULT 30,
  scheduled_time TIME WITHOUT TIME ZONE,
  target_unit TEXT,
  target_value NUMERIC(10,2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recurring_rules_user ON public.recurring_task_rules(user_id);

-- ------------------------------------------------------------------------------
-- 5. TASKS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  scheduled_time TIME WITHOUT TIME ZONE,
  estimated_duration_minutes INTEGER DEFAULT 30,
  actual_duration_minutes INTEGER,
  target_unit TEXT, -- e.g. "problems", "pages", "minutes"
  target_value NUMERIC(10,2),
  actual_value NUMERIC(10,2) DEFAULT 0,
  recurring_rule_id UUID REFERENCES public.recurring_task_rules(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  rescheduled_from DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON public.tasks(user_id, plan_date);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON public.tasks(user_id, is_completed);

-- ------------------------------------------------------------------------------
-- 6. CODING PLATFORMS & ACTIVITY ENTRIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platforms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  platform_url TEXT,
  username TEXT,
  tracking_category TEXT NOT NULL DEFAULT 'practice', -- practice, projects, open_source
  tracking_method TEXT NOT NULL DEFAULT 'manual' CHECK (tracking_method IN ('manual', 'connected')),
  daily_target_value NUMERIC(10,2) DEFAULT 2,
  daily_target_unit TEXT DEFAULT 'problems',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_platforms_user ON public.platforms(user_id);

CREATE TABLE IF NOT EXISTS public.platform_activity_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID NOT NULL REFERENCES public.platforms(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  metric_name TEXT NOT NULL, -- 'problems_solved', 'minutes_practiced', 'commits_recorded', 'pr_count'
  metric_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_platform_activity_user_date ON public.platform_activity_entries(user_id, entry_date);

-- ------------------------------------------------------------------------------
-- 7. STUDY TRACKER: SEMESTERS, SUBJECTS, MODULES, TOPICS & SESSIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester TEXT NOT NULL DEFAULT 'Current',
  code TEXT,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT NOT NULL DEFAULT '#7DD3FC',
  target_study_hours NUMERIC(10,2) DEFAULT 40,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_subjects_user ON public.subjects(user_id);

CREATE TABLE IF NOT EXISTS public.modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_modules_subject ON public.modules(subject_id);

CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'revising')),
  confidence_level SMALLINT CHECK (confidence_level BETWEEN 1 AND 5),
  estimated_minutes INTEGER DEFAULT 60,
  notes TEXT,
  completed_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_topics_module ON public.topics(module_id);

CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  session_date DATE NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  session_type TEXT NOT NULL DEFAULT 'pomodoro' CHECK (session_type IN ('pomodoro', 'short_break', 'long_break', 'custom', 'free_flow')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON public.study_sessions(user_id, session_date);

-- ------------------------------------------------------------------------------
-- 8. PROJECTS, MILESTONES & PROJECT TASKS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('planned', 'in_progress', 'paused', 'completed', 'archived')),
  start_date DATE,
  target_date DATE,
  completed_at TIMESTAMPTZ,
  repository_url TEXT,
  deployment_url TEXT,
  color TEXT NOT NULL DEFAULT '#A3E635',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_projects_user ON public.projects(user_id);

CREATE TABLE IF NOT EXISTS public.milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_milestones_project ON public.milestones(project_id);

CREATE TABLE IF NOT EXISTS public.project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  task_type TEXT NOT NULL DEFAULT 'feature' CHECK (task_type IN ('feature', 'bug', 'improvement', 'research', 'documentation')),
  status TEXT NOT NULL DEFAULT 'backlog' CHECK (status IN ('backlog', 'in_progress', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_project_tasks_project ON public.project_tasks(project_id);

-- ------------------------------------------------------------------------------
-- 9. GOALS & GOAL MILESTONES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'Career',
  target_date DATE,
  metric_name TEXT, -- e.g. "problems", "projects", "hours"
  target_value NUMERIC(10,2),
  current_value NUMERIC(10,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('planned', 'in_progress', 'achieved', 'paused', 'abandoned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_goals_user ON public.goals(user_id);

CREATE TABLE IF NOT EXISTS public.goal_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 10. HABITS & HABIT ENTRIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekdays', 'weekly')),
  target_days_per_week SMALLINT DEFAULT 7 CHECK (target_days_per_week BETWEEN 1 AND 7),
  color TEXT NOT NULL DEFAULT '#A3E635',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_habits_user ON public.habits(user_id);

CREATE TABLE IF NOT EXISTS public.habit_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_habit_date UNIQUE (habit_id, entry_date)
);
CREATE INDEX IF NOT EXISTS idx_habit_entries_user_date ON public.habit_entries(user_id, entry_date);

-- ------------------------------------------------------------------------------
-- 11. DAILY REFLECTIONS & JOURNAL
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  highlights TEXT,
  what_i_learned TEXT,
  challenges TEXT,
  ideas TEXT,
  tomorrow_priorities TEXT,
  mood_rating SMALLINT CHECK (mood_rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_reflection_date UNIQUE (user_id, entry_date)
);
CREATE INDEX IF NOT EXISTS idx_reflections_user_date ON public.daily_reflections(user_id, entry_date);

-- ------------------------------------------------------------------------------
-- 12. NOTIFICATIONS & PREFERENCES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_planning_reminder BOOLEAN NOT NULL DEFAULT TRUE,
  daily_planning_time TIME WITHOUT TIME ZONE DEFAULT '07:00:00',
  evening_review_reminder BOOLEAN NOT NULL DEFAULT TRUE,
  evening_review_time TIME WITHOUT TIME ZONE DEFAULT '21:00:00',
  deadline_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  browser_push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_hours_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_hours_start TIME WITHOUT TIME ZONE DEFAULT '22:00:00',
  quiet_hours_end TIME WITHOUT TIME ZONE DEFAULT '07:00:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_endpoint UNIQUE (endpoint)
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON public.notification_subscriptions(user_id);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system' CHECK (type IN ('planning_reminder', 'evening_review', 'deadline', 'achievement', 'system')),
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);

CREATE TABLE IF NOT EXISTS public.notification_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL,
  target_date DATE NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'web_push')),
  status TEXT NOT NULL CHECK (status IN ('delivered', 'skipped', 'failed')),
  reason TEXT,
  idempotency_key TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_delivery_idempotency UNIQUE (idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_delivery_logs_user_date ON public.notification_delivery_logs(user_id, target_date);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_task_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_activity_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_delivery_logs ENABLE ROW LEVEL SECURITY;

-- 1. Profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. Categories
CREATE POLICY "Categories isolation select" ON public.categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Categories isolation insert" ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Categories isolation update" ON public.categories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Categories isolation delete" ON public.categories FOR DELETE USING (auth.uid() = user_id);

-- 3. Daily Plans
CREATE POLICY "Daily plans isolation select" ON public.daily_plans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Daily plans isolation insert" ON public.daily_plans FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Daily plans isolation update" ON public.daily_plans FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Daily plans isolation delete" ON public.daily_plans FOR DELETE USING (auth.uid() = user_id);

-- 4. Recurring Task Rules
CREATE POLICY "Recurring rules isolation select" ON public.recurring_task_rules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Recurring rules isolation insert" ON public.recurring_task_rules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Recurring rules isolation update" ON public.recurring_task_rules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Recurring rules isolation delete" ON public.recurring_task_rules FOR DELETE USING (auth.uid() = user_id);

-- 5. Tasks
CREATE POLICY "Tasks isolation select" ON public.tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Tasks isolation insert" ON public.tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Tasks isolation update" ON public.tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Tasks isolation delete" ON public.tasks FOR DELETE USING (auth.uid() = user_id);

-- 6. Platforms & Activities
CREATE POLICY "Platforms isolation select" ON public.platforms FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Platforms isolation insert" ON public.platforms FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Platforms isolation update" ON public.platforms FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Platforms isolation delete" ON public.platforms FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Activity entries isolation select" ON public.platform_activity_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Activity entries isolation insert" ON public.platform_activity_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Activity entries isolation update" ON public.platform_activity_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Activity entries isolation delete" ON public.platform_activity_entries FOR DELETE USING (auth.uid() = user_id);

-- 7. Study (Subjects, Modules, Topics, Sessions)
CREATE POLICY "Subjects isolation select" ON public.subjects FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Subjects isolation insert" ON public.subjects FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Subjects isolation update" ON public.subjects FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Subjects isolation delete" ON public.subjects FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Modules isolation select" ON public.modules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Modules isolation insert" ON public.modules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Modules isolation update" ON public.modules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Modules isolation delete" ON public.modules FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Topics isolation select" ON public.topics FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Topics isolation insert" ON public.topics FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Topics isolation update" ON public.topics FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Topics isolation delete" ON public.topics FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Study sessions isolation select" ON public.study_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Study sessions isolation insert" ON public.study_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Study sessions isolation update" ON public.study_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Study sessions isolation delete" ON public.study_sessions FOR DELETE USING (auth.uid() = user_id);

-- 8. Projects & Milestones
CREATE POLICY "Projects isolation select" ON public.projects FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Projects isolation insert" ON public.projects FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Projects isolation update" ON public.projects FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Projects isolation delete" ON public.projects FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Milestones isolation select" ON public.milestones FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Milestones isolation insert" ON public.milestones FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Milestones isolation update" ON public.milestones FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Milestones isolation delete" ON public.milestones FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Project tasks isolation select" ON public.project_tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Project tasks isolation insert" ON public.project_tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Project tasks isolation update" ON public.project_tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Project tasks isolation delete" ON public.project_tasks FOR DELETE USING (auth.uid() = user_id);

-- 9. Goals
CREATE POLICY "Goals isolation select" ON public.goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Goals isolation insert" ON public.goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Goals isolation update" ON public.goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Goals isolation delete" ON public.goals FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Goal milestones isolation select" ON public.goal_milestones FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Goal milestones isolation insert" ON public.goal_milestones FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Goal milestones isolation update" ON public.goal_milestones FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Goal milestones isolation delete" ON public.goal_milestones FOR DELETE USING (auth.uid() = user_id);

-- 10. Habits
CREATE POLICY "Habits isolation select" ON public.habits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Habits isolation insert" ON public.habits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Habits isolation update" ON public.habits FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Habits isolation delete" ON public.habits FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Habit entries isolation select" ON public.habit_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Habit entries isolation insert" ON public.habit_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Habit entries isolation update" ON public.habit_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Habit entries isolation delete" ON public.habit_entries FOR DELETE USING (auth.uid() = user_id);

-- 11. Daily Reflections
CREATE POLICY "Daily reflections isolation select" ON public.daily_reflections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Daily reflections isolation insert" ON public.daily_reflections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Daily reflections isolation update" ON public.daily_reflections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Daily reflections isolation delete" ON public.daily_reflections FOR DELETE USING (auth.uid() = user_id);

-- 12. Notifications & Delivery Logs
CREATE POLICY "Notification preferences isolation select" ON public.notification_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Notification preferences isolation insert" ON public.notification_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Notification preferences isolation update" ON public.notification_preferences FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Notification subscriptions isolation select" ON public.notification_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Notification subscriptions isolation insert" ON public.notification_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Notification subscriptions isolation delete" ON public.notification_subscriptions FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Notifications isolation select" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Notifications isolation update" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Notifications isolation delete" ON public.notifications FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Delivery logs isolation select" ON public.notification_delivery_logs FOR SELECT USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- AUTOMATIC PROFILE CREATION TRIGGER ON SIGNUP
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, timezone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC')
  );

  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id);

  -- Insert default initial categories
  INSERT INTO public.categories (user_id, name, color, sort_order) VALUES
    (NEW.id, 'Coding', '#A3E635', 1),
    (NEW.id, 'Academics', '#7DD3FC', 2),
    (NEW.id, 'Projects', '#FBBF24', 3),
    (NEW.id, 'Data Science & AI', '#C084FC', 4),
    (NEW.id, 'Career', '#34D399', 5),
    (NEW.id, 'Personal', '#94A3B8', 6);

  -- Insert default coding platforms
  INSERT INTO public.platforms (user_id, name, slug, platform_url, daily_target_value, daily_target_unit) VALUES
    (NEW.id, 'LeetCode', 'leetcode', 'https://leetcode.com', 2, 'problems'),
    (NEW.id, 'GitHub', 'github', 'https://github.com', 3, 'commits'),
    (NEW.id, 'CodeChef', 'codechef', 'https://codechef.com', 1, 'problems');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
