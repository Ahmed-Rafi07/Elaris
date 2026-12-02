// ==============================================================================
// LIFESYNC — UNIFIED API & DATA ACCESS LAYER
// ==============================================================================
// Routes data requests through Supabase PostgreSQL when credentials exist,
// or gracefully falls back to local reactive storage for offline local testing.
// ==============================================================================

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { localStore } from '@/lib/storage';
import {
  UserProfile,
  Category,
  DailyPlan,
  Task,
  RecurringTaskRule,
  CodingPlatform,
  PlatformActivityEntry,
  Subject,
  StudyModule,
  Topic,
  StudySession,
  Project,
  Milestone,
  ProjectTask,
  Goal,
  Habit,
  HabitEntry,
  DailyReflection,
  NotificationPreference,
  AppNotification,
} from '@/types';

// Helper to safely format time strings to HH:mm:ss for PostgreSQL TIME columns
function normalizeTimeString(timeStr?: string): string | undefined {
  if (!timeStr) return undefined;
  const clean = timeStr.trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(clean)) return clean;
  if (/^\d{2}:\d{2}$/.test(clean)) return `${clean}:00`;
  return clean;
}

export const api = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  // Profile
  async getProfile(userId: string): Promise<UserProfile | null> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
        if (error) {
          if (error.code === '42P01' || error.message?.includes('does not exist')) {
            console.warn('[Supabase] Table "profiles" does not exist yet. Run migrations in Supabase SQL editor.');
            return localStore.getProfile(userId);
          }
          throw error;
        }

        // If no row exists yet in Supabase for this authenticated user, initialize with their actual email from session
        if (!data) {
          try {
            const { data: sessionData } = await supabase.auth.getSession();
            const sessionUser = sessionData.session?.user;
            if (sessionUser && sessionUser.id === userId && sessionUser.email) {
              const actualEmail = sessionUser.email;
              const fallbackName =
                sessionUser.user_metadata?.display_name || actualEmail.split('@')[0] || 'Achiever';
              const starterProfile: Partial<UserProfile> = {
                id: userId,
                email: actualEmail,
                display_name: fallbackName,
                timezone: 'UTC',
                week_start_day: 1,
                daily_planning_reminder_time: '07:00:00',
                evening_review_reminder_time: '21:00:00',
                onboarding_completed: false,
              };
              const { data: inserted, error: insertError } = await supabase
                .from('profiles')
                .insert(starterProfile)
                .select()
                .single();
              if (!insertError && inserted) {
                localStore.saveProfile(inserted);
                return inserted;
              }
            }
          } catch (initErr) {
            console.warn('[Supabase] Could not auto-initialize profile row:', initErr);
          }
        }

        if (data) {
          localStore.saveProfile(data);
        }
        return data;
      } catch (err) {
        console.warn('[Supabase] Failed to fetch profile from Supabase, falling back to localStore:', err);
        return localStore.getProfile(userId);
      }
    }
    return localStore.getProfile(userId);
  },

  async updateProfile(userId: string, data: Partial<UserProfile>): Promise<UserProfile> {
    const cleanData: Record<string, unknown> = { ...data };
    if (typeof cleanData.daily_planning_reminder_time === 'string') {
      cleanData.daily_planning_reminder_time = normalizeTimeString(cleanData.daily_planning_reminder_time as string);
    }
    if (typeof cleanData.evening_review_reminder_time === 'string') {
      cleanData.evening_review_reminder_time = normalizeTimeString(cleanData.evening_review_reminder_time as string);
    }
    cleanData.updated_at = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      try {
        // Requirement: Prefer updating the existing profile using .update(cleanData).eq('id', userId)
        let { data: updated, error } = await supabase
          .from('profiles')
          .update(cleanData)
          .eq('id', userId)
          .select()
          .single();

        // If no row exists yet to update (0 rows matched, code PGRST116), profile creation is genuinely required
        if (
          error &&
          (error.code === 'PGRST116' ||
            error.message?.includes('Results contain 0 rows') ||
            error.message?.includes('multiple (or no) rows'))
        ) {
          const { data: sessionData } = await supabase.auth.getSession();
          const sessionUser = sessionData.session?.user;
          const actualEmail = (cleanData.email as string) || sessionUser?.email;

          if (!actualEmail) {
            throw new Error('Cannot create profile: no authenticated user email found in Supabase session.');
          }

          const fallbackName =
            (cleanData.display_name as string) ||
            sessionUser?.user_metadata?.display_name ||
            actualEmail.split('@')[0] ||
            'Achiever';

          const createPayload: Record<string, unknown> = {
            id: userId,
            email: actualEmail,
            display_name: fallbackName,
            timezone: 'UTC',
            week_start_day: 1,
            daily_planning_reminder_time: '07:00:00',
            evening_review_reminder_time: '21:00:00',
            onboarding_completed: false,
            ...cleanData,
          };

          const insertRes = await supabase.from('profiles').insert(createPayload).select().single();
          if (insertRes.error) {
            throw insertRes.error;
          }
          updated = insertRes.data;
          error = null;
        }

        if (error) {
          if (error.code === '42P01' || error.message?.includes('does not exist')) {
            console.warn('[Supabase] Table "profiles" does not exist yet. Storing locally.');
            return localStore.updateProfile(userId, cleanData as Partial<UserProfile>);
          }
          console.error('[Supabase] Error updating profile in Supabase:', error);
          throw error;
        }

        if (!updated) {
          throw new Error('Failed to update profile: no profile data returned.');
        }

        localStore.updateProfile(userId, updated);
        return updated;
      } catch (err) {
        const isOfflineOrMissing =
          (err as { code?: string })?.code === '42P01' ||
          (err as Error)?.message?.includes('does not exist') ||
          (err as Error)?.message?.includes('fetch failed') ||
          (err as Error)?.message?.includes('ENOTFOUND');
        if (isOfflineOrMissing) {
          console.warn('[Supabase] Offline or table unavailable, falling back to localStore:', err);
          return localStore.updateProfile(userId, cleanData as Partial<UserProfile>);
        }
        console.error('[Supabase] Failed to update profile on Supabase:', err);
        throw err;
      }
    }
    return localStore.updateProfile(userId, cleanData as Partial<UserProfile>);
  },

  // Categories
  async getCategories(userId: string, includeArchived: boolean = false): Promise<Category[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId);
      if (!includeArchived) {
        query = query.eq('is_archived', false);
      }
      const { data, error } = await query.order('sort_order', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return localStore.getCategories(userId, includeArchived);
  },

  async createCategory(userId: string, name: string, color: string): Promise<Category> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('categories')
        .insert({ user_id: userId, name, color })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localStore.createCategory(userId, name, color);
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
    const { id: _ignoreId, user_id: _ignoreUserId, created_at: _ignoreCreatedAt, ...safeUpdates } = updates as Record<string, unknown>;
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('categories')
        .update({ ...safeUpdates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const updated = localStore.updateCategory(id, safeUpdates as Partial<Category>);
    if (!updated) throw new Error('Category not found');
    return updated;
  },

  async archiveCategory(id: string): Promise<Category> {
    return this.updateCategory(id, { is_archived: true });
  },

  async restoreCategory(id: string): Promise<Category> {
    return this.updateCategory(id, { is_archived: false });
  },

  // Daily Plan
  async getDailyPlan(userId: string, date: string): Promise<DailyPlan | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('daily_plans')
        .select('*')
        .eq('user_id', userId)
        .eq('plan_date', date)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    return localStore.getDailyPlan(userId, date);
  },

  async finalizeDailyPlan(userId: string, date: string, notes?: string): Promise<DailyPlan> {
    if (isSupabaseConfigured && supabase) {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('daily_plans')
        .upsert(
          {
            user_id: userId,
            plan_date: date,
            is_finalized: true,
            finalized_at: now,
            notes,
            updated_at: now,
          },
          { onConflict: 'user_id,plan_date' }
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localStore.finalizeDailyPlan(userId, date, notes);
  },

  async reopenDailyPlan(userId: string, date: string): Promise<DailyPlan> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('daily_plans')
        .update({ is_finalized: false, finalized_at: null })
        .eq('user_id', userId)
        .eq('plan_date', date)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localStore.reopenDailyPlan(userId, date);
  },

  // Tasks
  async getTasksForDate(userId: string, date: string): Promise<Task[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .eq('plan_date', date)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return localStore.getTasksForDate(userId, date);
  },

  async getAllTasks(userId: string): Promise<Task[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .order('plan_date', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return localStore.getAllTasks(userId);
  },

  async createTask(task: Omit<Task, 'id' | 'created_at' | 'updated_at'>): Promise<Task> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('tasks').insert(task).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createTask(task);
  },

  async updateTask(id: string, data: Partial<Task>): Promise<Task> {
    if (isSupabaseConfigured && supabase) {
      const { data: updated, error } = await supabase
        .from('tasks')
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return updated;
    }
    const res = localStore.updateTask(id, data);
    if (!res) throw new Error('Task not found');
    return res;
  },

  async deleteTask(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    localStore.deleteTask(id);
  },

  async reorderTasks(userId: string, date: string, orderedIds: string[]): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      for (let i = 0; i < orderedIds.length; i++) {
        await supabase.from('tasks').update({ sort_order: i + 1 }).eq('id', orderedIds[i]);
      }
      return;
    }
    localStore.reorderTasks(userId, date, orderedIds);
  },

  async copyTasksFromDate(userId: string, fromDate: string, toDate: string): Promise<Task[]> {
    if (isSupabaseConfigured && supabase) {
      const fromTasks = await this.getTasksForDate(userId, fromDate);
      const inserted: Task[] = [];
      for (const t of fromTasks) {
        const { data } = await supabase
          .from('tasks')
          .insert({
            user_id: userId,
            plan_date: toDate,
            title: t.title,
            description: t.description,
            category_id: t.category_id,
            priority: t.priority,
            is_completed: false,
            scheduled_time: t.scheduled_time,
            estimated_duration_minutes: t.estimated_duration_minutes,
            target_unit: t.target_unit,
            target_value: t.target_value,
            sort_order: t.sort_order,
          })
          .select()
          .single();
        if (data) inserted.push(data);
      }
      return inserted;
    }
    return localStore.copyTasksFromDate(userId, fromDate, toDate);
  },

  async moveUnfinishedTasks(userId: string, fromDate: string, toDate: string): Promise<Task[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .update({ plan_date: toDate, rescheduled_from: fromDate })
        .eq('user_id', userId)
        .eq('plan_date', fromDate)
        .eq('is_completed', false)
        .select();
      if (error) throw error;
      return data || [];
    }
    return localStore.moveUnfinishedTasks(userId, fromDate, toDate);
  },

  // Recurring Tasks
  async getRecurringRules(userId: string): Promise<RecurringTaskRule[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('recurring_task_rules')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    }
    return localStore.getRecurringRules(userId);
  },

  async createRecurringRule(
    rule: Omit<RecurringTaskRule, 'id' | 'created_at' | 'updated_at'>
  ): Promise<RecurringTaskRule> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('recurring_task_rules').insert(rule).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createRecurringRule(rule);
  },

  async deleteRecurringRule(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('recurring_task_rules').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    localStore.deleteRecurringRule(id);
  },

  async generateRecurringOccurrences(userId: string, targetDate: string): Promise<Task[]> {
    if (isSupabaseConfigured && supabase) {
      // 1. Fetch active recurring rules for this user
      const { data: rules, error: rulesError } = await supabase
        .from('recurring_task_rules')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);
      if (rulesError) throw rulesError;
      if (!rules || rules.length === 0) return [];

      // 2. Parse target date in a timezone-safe manner
      const [year, month, day] = targetDate.split('-').map(Number);
      const dateObj = new Date(year, month - 1, day);
      const dayOfWeek = dateObj.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
      const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
      const isFirstOfMonth = day === 1;

      // 3. Match rules against recurrence schedule
      const matchingRules = rules.filter((rule) => {
        if (rule.frequency === 'daily') return true;
        if (rule.frequency === 'weekdays') return isWeekday;
        if (rule.frequency === 'weekly') {
          const days = Array.isArray(rule.days_of_week) && rule.days_of_week.length > 0 ? rule.days_of_week : [1];
          return days.includes(dayOfWeek);
        }
        if (rule.frequency === 'monthly') return isFirstOfMonth;
        if (rule.frequency === 'custom') {
          return Array.isArray(rule.days_of_week) && rule.days_of_week.includes(dayOfWeek);
        }
        return false;
      });

      if (matchingRules.length === 0) return [];

      // 4. Fetch existing tasks for this user & date to prevent duplicate creation
      const { data: existingTasks, error: tasksError } = await supabase
        .from('tasks')
        .select('id, recurring_rule_id, sort_order')
        .eq('user_id', userId)
        .eq('plan_date', targetDate);
      if (tasksError) throw tasksError;

      const existingRuleIds = new Set(
        (existingTasks || []).map((t) => t.recurring_rule_id).filter(Boolean)
      );

      const candidateRules = matchingRules.filter((r) => !existingRuleIds.has(r.id));
      if (candidateRules.length === 0) return [];

      // 5. Construct task records
      let nextSortOrder = (existingTasks?.length || 0) + 1;
      const tasksToInsert = candidateRules.map((rule) => ({
        user_id: userId,
        plan_date: targetDate,
        title: rule.title,
        description: rule.description || null,
        category_id: rule.category_id || null,
        priority: rule.priority || 'medium',
        is_completed: false,
        scheduled_time: normalizeTimeString(rule.scheduled_time) || null,
        estimated_duration_minutes: rule.estimated_duration_minutes ?? 30,
        target_unit: rule.target_unit || null,
        target_value: rule.target_value ?? null,
        actual_value: 0,
        recurring_rule_id: rule.id,
        sort_order: nextSortOrder++,
      }));

      // 6. Insert new occurrences with race-condition / duplicate handling
      const { data: inserted, error: insertError } = await supabase
        .from('tasks')
        .insert(tasksToInsert)
        .select('*, category:categories(*)');

      if (insertError) {
        // Concurrency safeguard: if a concurrent request already inserted these tasks (code 23505: unique_violation),
        // query and return existing tasks rather than failing
        if (insertError.code === '23505') {
          const { data: refreshedTasks } = await supabase
            .from('tasks')
            .select('*, category:categories(*)')
            .eq('user_id', userId)
            .eq('plan_date', targetDate)
            .in('recurring_rule_id', candidateRules.map((r) => r.id));
          return refreshedTasks || [];
        }
        throw insertError;
      }

      return inserted || [];
    }

    return localStore.generateRecurringOccurrences(userId, targetDate);
  },

  // Coding Platforms
  async getPlatforms(userId: string): Promise<CodingPlatform[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('platforms')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    }
    return localStore.getPlatforms(userId);
  },

  async createPlatform(platform: Omit<CodingPlatform, 'id' | 'created_at' | 'updated_at'>): Promise<CodingPlatform> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('platforms').insert(platform).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createPlatform(platform);
  },

  async getPlatformActivities(userId: string, date?: string): Promise<PlatformActivityEntry[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('platform_activity_entries').select('*, platform:platforms(*)').eq('user_id', userId);
      if (date) query = query.eq('entry_date', date);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return localStore.getPlatformActivities(userId, date);
  },

  async recordPlatformActivity(
    entry: Omit<PlatformActivityEntry, 'id' | 'created_at' | 'updated_at'>
  ): Promise<PlatformActivityEntry> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('platform_activity_entries').insert(entry).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.recordPlatformActivity(entry);
  },

  // Study Tracker
  async getSubjects(userId: string): Promise<Subject[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('subjects')
        .select('*, modules(*, topics(*))')
        .eq('user_id', userId)
        .eq('is_archived', false);
      if (error) throw error;
      return data || [];
    }
    return localStore.getSubjects(userId);
  },

  async createSubject(subject: Omit<Subject, 'id' | 'created_at' | 'updated_at'>): Promise<Subject> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('subjects').insert(subject).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createSubject(subject);
  },

  async createModule(module: Omit<StudyModule, 'id' | 'created_at' | 'updated_at'>): Promise<StudyModule> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('modules').insert(module).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createModule(module);
  },

  async createTopic(topic: Omit<Topic, 'id' | 'created_at' | 'updated_at'>): Promise<Topic> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('topics').insert(topic).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createTopic(topic);
  },

  async updateTopic(id: string, data: Partial<Topic>): Promise<Topic> {
    if (isSupabaseConfigured && supabase) {
      const { data: updated, error } = await supabase.from('topics').update(data).eq('id', id).select().single();
      if (error) throw error;
      return updated;
    }
    const res = localStore.updateTopic(id, data);
    if (!res) throw new Error('Topic not found');
    return res;
  },

  async getStudySessions(userId: string, date?: string): Promise<StudySession[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('study_sessions').select('*, subject:subjects(*)').eq('user_id', userId);
      if (date) query = query.eq('session_date', date);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return localStore.getStudySessions(userId, date);
  },

  async createStudySession(session: Omit<StudySession, 'id' | 'created_at'>): Promise<StudySession> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('study_sessions').insert(session).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createStudySession(session);
  },

  // Projects
  async getProjects(userId: string): Promise<Project[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('projects')
        .select('*, tasks:project_tasks(*), milestones(*)')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return localStore.getProjects(userId);
  },

  async createProject(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Project> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('projects').insert(project).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createProject(project);
  },

  async createMilestone(milestone: Omit<Milestone, 'id' | 'created_at' | 'updated_at'>): Promise<Milestone> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('milestones').insert(milestone).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createMilestone(milestone);
  },

  async createProjectTask(task: Omit<ProjectTask, 'id' | 'created_at' | 'updated_at'>): Promise<ProjectTask> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('project_tasks').insert(task).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createProjectTask(task);
  },

  async updateProjectTask(id: string, data: Partial<ProjectTask>): Promise<ProjectTask> {
    if (isSupabaseConfigured && supabase) {
      const { data: updated, error } = await supabase
        .from('project_tasks')
        .update(data)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return updated;
    }
    const res = localStore.updateProjectTask(id, data);
    if (!res) throw new Error('Project task not found');
    return res;
  },

  // Goals
  async getGoals(userId: string): Promise<Goal[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('goals')
        .select('*, milestones:goal_milestones(*)')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return localStore.getGoals(userId);
  },

  async createGoal(goal: Omit<Goal, 'id' | 'created_at' | 'updated_at'>): Promise<Goal> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('goals').insert(goal).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createGoal(goal);
  },

  async updateGoal(id: string, data: Partial<Goal>): Promise<Goal> {
    if (isSupabaseConfigured && supabase) {
      const { data: updated, error } = await supabase.from('goals').update(data).eq('id', id).select().single();
      if (error) throw error;
      return updated;
    }
    const res = localStore.updateGoal(id, data);
    if (!res) throw new Error('Goal not found');
    return res;
  },

  // Habits
  async getHabits(userId: string): Promise<Habit[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId)
        .eq('is_archived', false);
      if (error) throw error;
      return data || [];
    }
    return localStore.getHabits(userId);
  },

  async createHabit(habit: Omit<Habit, 'id' | 'created_at' | 'updated_at'>): Promise<Habit> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('habits').insert(habit).select().single();
      if (error) throw error;
      return data;
    }
    return localStore.createHabit(habit);
  },

  async getHabitEntries(userId: string, date?: string): Promise<HabitEntry[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('habit_entries').select('*').eq('user_id', userId);
      if (date) query = query.eq('entry_date', date);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
    return localStore.getHabitEntries(userId, date);
  },

  async toggleHabitEntry(userId: string, habitId: string, date: string): Promise<HabitEntry> {
    return localStore.toggleHabitEntry(userId, habitId, date);
  },

  // Daily Reflection
  async getDailyReflection(userId: string, date: string): Promise<DailyReflection | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('daily_reflections')
        .select('*')
        .eq('user_id', userId)
        .eq('entry_date', date)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    return localStore.getDailyReflection(userId, date);
  },

  async saveDailyReflection(reflection: Omit<DailyReflection, 'id' | 'created_at' | 'updated_at'>): Promise<DailyReflection> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('daily_reflections')
        .upsert(reflection, { onConflict: 'user_id,entry_date' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localStore.saveDailyReflection(reflection);
  },

  // Notifications
  async getNotifications(userId: string): Promise<AppNotification[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return localStore.getNotifications(userId);
  },

  async markNotificationRead(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('notifications').update({ is_read: true, read_at: new Date().toISOString() }).eq('id', id);
      return;
    }
    localStore.markNotificationRead(id);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('user_id', userId);
      return;
    }
    localStore.markAllNotificationsRead(userId);
  },

  async getNotificationPreferences(userId: string): Promise<NotificationPreference> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      if (data) return data;
    }
    return localStore.getNotificationPreferences(userId);
  },

  async updateNotificationPreferences(
    userId: string,
    prefs: Partial<NotificationPreference>
  ): Promise<NotificationPreference> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('notification_preferences')
        .upsert({ user_id: userId, ...prefs })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localStore.updateNotificationPreferences(userId, prefs);
  },

  // ----------------------------------------------------------------------------
  // LIFESYNC 2.0 — MULTI-TENANT ACCOUNT DELETION
  // ----------------------------------------------------------------------------
  async deleteAccount(userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      // Supabase user deletion cascades via foreign keys on auth.users
      const { error } = await supabase.from('profiles').delete().eq('id', userId);
      if (error) console.error('Supabase profile deletion warning:', error);
    }
    localStore.deleteUserAccount(userId);
  },

  // ----------------------------------------------------------------------------
  // LIFESYNC 2.0 — XP LEDGER & STREAKS
  // ----------------------------------------------------------------------------
  async getXpTotal(userId: string): Promise<number> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('xp_ledger').select('amount').eq('user_id', userId);
      if (!error && data) {
        return data.reduce((acc, curr) => acc + (curr.amount || 0), 0);
      }
    }
    return localStore.getXpTotal(userId);
  },

  async awardXp(
    userId: string,
    amount: number,
    sourceType: import('@/types').XpSourceType,
    sourceId: string,
    description: string
  ): Promise<boolean> {
    if (amount <= 0) return false;
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('xp_ledger').insert({
        user_id: userId,
        amount,
        source_type: sourceType,
        source_id: sourceId,
        description,
      });
      if (error) {
        // Unique violation means already awarded (idempotent protection)
        return false;
      }
      return true;
    }
    return localStore.awardXp(userId, amount, sourceType, sourceId, description);
  },

  async getXpLedger(userId: string): Promise<import('@/types').XpLedgerEntry[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('xp_ledger').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (!error && data) return data;
    }
    return localStore.getXpLedger(userId);
  },

  async getStreaks(userId: string): Promise<Record<import('@/types').StreakType, import('@/types').UserStreak>> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('user_streaks').select('*').eq('user_id', userId);
      if (!error && data && data.length > 0) {
        const types: import('@/types').StreakType[] = ['planning', 'task', 'coding', 'study', 'habit'];
        const res: Record<string, import('@/types').UserStreak> = {};
        for (const t of types) {
          res[t] = data.find((s) => s.streak_type === t) || {
            id: `streak-${userId}-${t}`,
            user_id: userId,
            streak_type: t,
            current_streak: 0,
            longest_streak: 0,
            last_activity_date: '',
            updated_at: new Date().toISOString(),
          };
        }
        return res as Record<import('@/types').StreakType, import('@/types').UserStreak>;
      }
    }
    return localStore.getStreaks(userId);
  },

  async getAchievements(userId: string): Promise<import('@/types').UserAchievement[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('user_achievements').select('*').eq('user_id', userId);
      if (!error && data) return data;
    }
    return localStore.getAchievements(userId);
  },

  async unlockAchievement(userId: string, key: import('@/types').AchievementKey): Promise<import('@/types').UserAchievement | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('user_achievements')
        .insert({ user_id: userId, achievement_key: key })
        .select()
        .maybeSingle();
      if (!error && data) return data;
    }
    return localStore.unlockAchievement(userId, key);
  },

  // ----------------------------------------------------------------------------
  // LIFESYNC 2.0 — FOCUS SESSIONS
  // ----------------------------------------------------------------------------
  async getFocusSessions(userId: string): Promise<import('@/types').FocusSession[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) return data;
    }
    return localStore.getFocusSessions(userId);
  },

  async createFocusSession(
    session: Omit<import('@/types').FocusSession, 'id' | 'created_at'>
  ): Promise<import('@/types').FocusSession> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('focus_sessions').insert(session).select().single();
      if (!error && data) return data;
    }
    return localStore.createFocusSession(session);
  },

  // ----------------------------------------------------------------------------
  // LIFESYNC 2.0 — AI COACH CONVERSATIONS & STRUCTURED EVALUATIONS
  // ----------------------------------------------------------------------------
  async getAIConversations(userId: string): Promise<import('@/types').AIConversation[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('ai_conversations')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (!error && data) return data;
    }
    return localStore.getAIConversations(userId);
  },

  async createAIConversation(userId: string, title: string, contextDate: string): Promise<import('@/types').AIConversation> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('ai_conversations')
        .insert({ user_id: userId, title, context_date: contextDate })
        .select()
        .single();
      if (!error && data) return data;
    }
    return localStore.createAIConversation(userId, title, contextDate);
  },

  hydrateAIMessage(row: Record<string, unknown>): import('@/types').AIMessage {
    const cloned: Record<string, unknown> = { ...row };
    const evalObj = cloned.evaluation as Record<string, unknown> | null;
    if (evalObj && typeof evalObj === 'object') {
      if (evalObj.technical_evaluation) {
        cloned.technical_evaluation = evalObj.technical_evaluation;
      }
      if (evalObj.interaction_mode) {
        cloned.interaction_mode = evalObj.interaction_mode;
      }
      // Only preserve `evaluation` if it actually represents a daily debrief assessment
      const hasDebriefFields =
        typeof evalObj.specificity_score === 'number' ||
        typeof evalObj.overall_outcome === 'string';
      if (hasDebriefFields) {
        const { technical_evaluation: _te, interaction_mode: _im, ...cleanDebrief } = evalObj;
        cloned.evaluation = cleanDebrief;
      } else {
        cloned.evaluation = undefined;
      }
    } else {
      cloned.evaluation = undefined;
    }
    return cloned as unknown as import('@/types').AIMessage;
  },

  async getAIMessages(conversationId: string): Promise<import('@/types').AIMessage[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('ai_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      if (!error && data) {
        return data.map((m: Record<string, unknown>) => this.hydrateAIMessage(m));
      }
    }
    return localStore.getAIMessages(conversationId);
  },

  async saveAIMessage(message: Omit<import('@/types').AIMessage, 'id' | 'created_at'>): Promise<import('@/types').AIMessage> {
    if (isSupabaseConfigured && supabase) {
      const dbPayload: Record<string, unknown> = {
        conversation_id: message.conversation_id,
        user_id: message.user_id,
        sender: message.sender,
        content: message.content,
        verification_level: message.verification_level || null,
        evaluation: message.evaluation || null,
      };

      if (message.technical_evaluation || message.interaction_mode) {
        dbPayload.evaluation = {
          ...((dbPayload.evaluation as Record<string, unknown>) || {}),
          ...(message.technical_evaluation ? { technical_evaluation: message.technical_evaluation } : {}),
          ...(message.interaction_mode ? { interaction_mode: message.interaction_mode } : {}),
        };
      }

      const { data, error } = await supabase.from('ai_messages').insert(dbPayload).select().single();
      if (!error && data) {
        return this.hydrateAIMessage(data as Record<string, unknown>);
      }
    }
    return localStore.saveAIMessage(message);
  },

  // ----------------------------------------------------------------------------
  // LIFESYNC 2.0 — WEEKLY REVIEWS
  // ----------------------------------------------------------------------------
  async getWeeklyReview(userId: string, weekStartDate: string): Promise<import('@/types').WeeklyReviewRecord | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('weekly_reviews')
        .select('*')
        .eq('user_id', userId)
        .eq('week_start_date', weekStartDate)
        .maybeSingle();
      if (!error) return data;
    }
    return localStore.getWeeklyReview(userId, weekStartDate);
  },

  async saveWeeklyReview(
    review: Omit<import('@/types').WeeklyReviewRecord, 'id' | 'created_at' | 'updated_at'>
  ): Promise<import('@/types').WeeklyReviewRecord> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('weekly_reviews')
        .upsert(review, { onConflict: 'user_id,week_start_date' })
        .select()
        .single();
      if (!error && data) return data;
    }
    return localStore.saveWeeklyReview(review);
  },

  // ----------------------------------------------------------------------------
  // LIFESYNC 2.0 — PROGRESS INSIGHTS DISMISSAL
  // ----------------------------------------------------------------------------
  async getDismissedInsights(userId: string): Promise<string[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('dismissed_insights').select('insight_key').eq('user_id', userId);
      if (!error && data) return data.map((d) => d.insight_key);
    }
    return localStore.getDismissedInsightKeys(userId);
  },

  async dismissInsight(userId: string, insightKey: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('dismissed_insights').upsert({ user_id: userId, insight_key: insightKey });
      return;
    }
    localStore.dismissInsight(userId, insightKey);
  },
};
