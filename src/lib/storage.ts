// ==============================================================================
// LIFESYNC 2.0 — MULTI-TENANT SECURE LOCAL REPOSITORY & DATA ACCESS LAYER
// ==============================================================================
// Features:
// - Strict per-user isolation: no cross-tenant leakage.
// - Dictionary-based user profiles & clean tenant purge.
// - AI Coach conversation persistence & structured evaluations.
// - Focus sessions & Pomodoro records.
// - XP ledger with unique constraint / idempotent duplicate-reward prevention.
// - 5 distinct streak tracks (planning, task, coding, study, habit).
// - Dynamic achievement system.
// - Weekly reviews & personal progress insights.
// ==============================================================================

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
  GoalMilestone,
  Habit,
  HabitEntry,
  DailyReflection,
  NotificationPreference,
  AppNotification,
  AIConversation,
  AIMessage,
  FocusSession,
  UserStreak,
  StreakType,
  XpLedgerEntry,
  XpSourceType,
  AchievementKey,
  AchievementDefinition,
  UserAchievement,
  WeeklyReviewRecord,
} from '@/types';
import { getTodayDateString, shiftDateString } from './utils';

export const SYSTEM_ACHIEVEMENTS: AchievementDefinition[] = [
  {
    key: 'first_task_completed',
    title: 'First Step Taken',
    description: 'Complete your first planned task in LifeSync.',
    category: 'execution',
    icon: 'CheckCircle2',
    xp_reward: 50,
  },
  {
    key: 'streak_7_days',
    title: 'Seven-Day Cadence',
    description: 'Maintain a 7-day planning streak.',
    category: 'planning',
    icon: 'Flame',
    xp_reward: 150,
  },
  {
    key: 'coding_first_milestone',
    title: 'Code in the Arena',
    description: 'Record your first verified or manual programming session.',
    category: 'coding',
    icon: 'Code2',
    xp_reward: 75,
  },
  {
    key: 'problems_25',
    title: 'Algorithmic Fluency',
    description: 'Solve 25 cumulative programming problems.',
    category: 'coding',
    icon: 'Terminal',
    xp_reward: 200,
  },
  {
    key: 'study_10_sessions',
    title: 'Deliberate Scholar',
    description: 'Complete 10 focused academic study sessions.',
    category: 'study',
    icon: 'GraduationCap',
    xp_reward: 150,
  },
  {
    key: 'first_project_completed',
    title: 'Shipped to Production',
    description: 'Complete all milestone tasks and finalize a project.',
    category: 'execution',
    icon: 'FolderGit2',
    xp_reward: 250,
  },
  {
    key: 'consistency_milestone',
    title: 'Habit Formation',
    description: 'Achieve a 5-day habit consistency streak.',
    category: 'execution',
    icon: 'Zap',
    xp_reward: 120,
  },
  {
    key: 'focus_master',
    title: 'Deep Work Discipline',
    description: 'Complete 5 dedicated Focus Mode sessions.',
    category: 'focus',
    icon: 'Timer',
    xp_reward: 100,
  },
  {
    key: 'ai_accountability_verified',
    title: 'Accountability Verified',
    description: 'Complete an end-of-day debrief reviewed with the AI Coach.',
    category: 'execution',
    icon: 'Sparkles',
    xp_reward: 100,
  },
];

const STORAGE_KEYS = {
  PROFILES: 'lifesync_profiles',
  LEGACY_PROFILE: 'lifesync_profile',
  CATEGORIES: 'lifesync_categories',
  DAILY_PLANS: 'lifesync_daily_plans',
  TASKS: 'lifesync_tasks',
  RECURRING_RULES: 'lifesync_recurring_rules',
  PLATFORMS: 'lifesync_platforms',
  ACTIVITIES: 'lifesync_activities',
  SUBJECTS: 'lifesync_subjects',
  MODULES: 'lifesync_modules',
  TOPICS: 'lifesync_topics',
  STUDY_SESSIONS: 'lifesync_study_sessions',
  PROJECTS: 'lifesync_projects',
  MILESTONES: 'lifesync_milestones',
  PROJECT_TASKS: 'lifesync_project_tasks',
  GOALS: 'lifesync_goals',
  GOAL_MILESTONES: 'lifesync_goal_milestones',
  HABITS: 'lifesync_habits',
  HABIT_ENTRIES: 'lifesync_habit_entries',
  REFLECTIONS: 'lifesync_reflections',
  NOTIFICATIONS: 'lifesync_notifications',
  NOTIFICATION_PREFS: 'lifesync_notification_prefs',
  CURRENT_USER_ID: 'lifesync_current_user_id',
  AI_CONVERSATIONS: 'lifesync_ai_conversations',
  AI_MESSAGES: 'lifesync_ai_messages',
  FOCUS_SESSIONS: 'lifesync_focus_sessions',
  XP_LEDGER: 'lifesync_xp_ledger',
  USER_STREAKS: 'lifesync_user_streaks',
  USER_ACHIEVEMENTS: 'lifesync_user_achievements',
  WEEKLY_REVIEWS: 'lifesync_weekly_reviews',
  DISMISSED_INSIGHTS: 'lifesync_dismissed_insights',
};

function readItem<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

function writeItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to write to localStorage for key: ${key}`, err);
  }
}

export const DEMO_USER_ID = 'local-user-lifesync-001';

export function getStoredUserId(): string {
  const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
  if (stored) return stored;
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, DEMO_USER_ID);
  return DEMO_USER_ID;
}

export function setStoredUserId(id: string): void {
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, id);
}

// Initialize starter workspace for a specific user ID
export function initializeStarterWorkspace(
  userId: string = DEMO_USER_ID,
  email?: string,
  displayName?: string
): void {
  // Read profile dictionary
  const profiles = readItem<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES, {});

  // Migrate legacy single profile if present
  const legacyProfile = readItem<UserProfile | null>(STORAGE_KEYS.LEGACY_PROFILE, null);
  if (legacyProfile && legacyProfile.id && !profiles[legacyProfile.id]) {
    profiles[legacyProfile.id] = legacyProfile;
  }

  if (!profiles[userId]) {
    const fallbackName = displayName || (email ? email.split('@')[0] : 'Productivity Achiever');
    const newProfile: UserProfile = {
      id: userId,
      email: email || `${userId}@lifesync.app`,
      display_name: fallbackName,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    profiles[userId] = newProfile;
    writeItem(STORAGE_KEYS.PROFILES, profiles);
  }

  // Ensure default categories exist for this user
  const allCategories = readItem<Category[]>(STORAGE_KEYS.CATEGORIES, []);
  const userCategories = allCategories.filter((c) => c.user_id === userId);
  if (userCategories.length === 0) {
    const defaultCategories: Category[] = [
      { id: `cat-${userId}-1`, user_id: userId, name: 'Coding', color: '#E8CFA5', is_archived: false, sort_order: 1 },
      { id: `cat-${userId}-2`, user_id: userId, name: 'Academics', color: '#DFA45D', is_archived: false, sort_order: 2 },
      { id: `cat-${userId}-3`, user_id: userId, name: 'Projects', color: '#C98260', is_archived: false, sort_order: 3 },
      { id: `cat-${userId}-4`, user_id: userId, name: 'Data Science & AI', color: '#CE918B', is_archived: false, sort_order: 4 },
      { id: `cat-${userId}-5`, user_id: userId, name: 'Career', color: '#79B99A', is_archived: false, sort_order: 5 },
      { id: `cat-${userId}-6`, user_id: userId, name: 'Personal', color: '#A6A19B', is_archived: false, sort_order: 6 },
    ];
    writeItem(STORAGE_KEYS.CATEGORIES, [...allCategories, ...defaultCategories]);
  }

  // Ensure default coding platforms exist for this user
  const allPlatforms = readItem<CodingPlatform[]>(STORAGE_KEYS.PLATFORMS, []);
  const userPlatforms = allPlatforms.filter((p) => p.user_id === userId);
  if (userPlatforms.length === 0) {
    const defaultPlatforms: CodingPlatform[] = [
      {
        id: `plat-${userId}-leetcode`,
        user_id: userId,
        name: 'LeetCode',
        slug: 'leetcode',
        platform_url: 'https://leetcode.com',
        username: '',
        tracking_category: 'practice',
        tracking_method: 'manual',
        daily_target_value: 2,
        daily_target_unit: 'problems',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: `plat-${userId}-github`,
        user_id: userId,
        name: 'GitHub',
        slug: 'github',
        platform_url: 'https://github.com',
        username: '',
        tracking_category: 'projects',
        tracking_method: 'manual',
        daily_target_value: 3,
        daily_target_unit: 'commits',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: `plat-${userId}-codechef`,
        user_id: userId,
        name: 'CodeChef',
        slug: 'codechef',
        platform_url: 'https://codechef.com',
        username: '',
        tracking_category: 'practice',
        tracking_method: 'manual',
        daily_target_value: 1,
        daily_target_unit: 'problems',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
    writeItem(STORAGE_KEYS.PLATFORMS, [...allPlatforms, ...defaultPlatforms]);
  }

  // Ensure default habits exist for this user
  const allHabits = readItem<Habit[]>(STORAGE_KEYS.HABITS, []);
  const userHabits = allHabits.filter((h) => h.user_id === userId);
  if (userHabits.length === 0) {
    const defaultHabits: Habit[] = [
      {
        id: `habit-${userId}-1`,
        user_id: userId,
        title: 'Deep Work (2 Hours)',
        description: 'Distraction-free coding or deep study block',
        frequency: 'daily',
        target_days_per_week: 7,
        color: '#E8CFA5',
        is_archived: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: `habit-${userId}-2`,
        user_id: userId,
        title: 'DSA Practice',
        description: 'Solve at least 2 algorithm problems',
        frequency: 'weekdays',
        target_days_per_week: 5,
        color: '#DFA45D',
        is_archived: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: `habit-${userId}-3`,
        user_id: userId,
        title: 'Physical Training',
        description: 'Gym, running, or bodyweight conditioning',
        frequency: 'daily',
        target_days_per_week: 6,
        color: '#C98260',
        is_archived: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
    writeItem(STORAGE_KEYS.HABITS, [...allHabits, ...defaultHabits]);
  }

  // Ensure default welcome notification exists for this user
  const allNotifs = readItem<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  const userNotifs = allNotifs.filter((n) => n.user_id === userId);
  if (userNotifs.length === 0) {
    const welcomeNotif: AppNotification = {
      id: `notif-${userId}-1`,
      user_id: userId,
      title: 'Welcome to LifeSync 2.0',
      message: 'Your personal productivity OS is ready. Plan your day, engage the AI Coach, and track your streaks.',
      type: 'system',
      action_url: '/app/today',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    writeItem(STORAGE_KEYS.NOTIFICATIONS, [...allNotifs, welcomeNotif]);
  }
}

// ------------------------------------------------------------------------------
// LOCAL STORAGE REPOSITORY WITH STRICT MULTI-USER ISOLATION
// ------------------------------------------------------------------------------

export const localStore = {
  // Profile
  getProfile(userId: string): UserProfile | null {
    const profiles = readItem<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES, {});
    return profiles[userId] || null;
  },

  saveProfile(profile: UserProfile): UserProfile {
    const profiles = readItem<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES, {});
    profiles[profile.id] = profile;
    writeItem(STORAGE_KEYS.PROFILES, profiles);
    return profile;
  },

  updateProfile(userId: string, data: Partial<UserProfile>): UserProfile {
    const profiles = readItem<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES, {});
    const existing = profiles[userId] || {
      id: userId,
      email: `${userId}@lifesync.app`,
      display_name: 'Productivity Achiever',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const updated: UserProfile = {
      ...existing,
      ...data,
      updated_at: new Date().toISOString(),
    };
    profiles[userId] = updated;
    writeItem(STORAGE_KEYS.PROFILES, profiles);
    return updated;
  },

  // Multi-tenant purge: Deletes ONLY records belonging to userId
  deleteUserAccount(userId: string): void {
    const profiles = readItem<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES, {});
    delete profiles[userId];
    writeItem(STORAGE_KEYS.PROFILES, profiles);

    const filterCollection = <T extends { user_id?: string }>(key: string) => {
      const list = readItem<T[]>(key, []);
      writeItem(key, list.filter((item) => item.user_id !== userId));
    };

    filterCollection(STORAGE_KEYS.CATEGORIES);
    filterCollection(STORAGE_KEYS.DAILY_PLANS);
    filterCollection(STORAGE_KEYS.TASKS);
    filterCollection(STORAGE_KEYS.RECURRING_RULES);
    filterCollection(STORAGE_KEYS.PLATFORMS);
    filterCollection(STORAGE_KEYS.ACTIVITIES);
    filterCollection(STORAGE_KEYS.SUBJECTS);
    filterCollection(STORAGE_KEYS.MODULES);
    filterCollection(STORAGE_KEYS.TOPICS);
    filterCollection(STORAGE_KEYS.STUDY_SESSIONS);
    filterCollection(STORAGE_KEYS.PROJECTS);
    filterCollection(STORAGE_KEYS.MILESTONES);
    filterCollection(STORAGE_KEYS.PROJECT_TASKS);
    filterCollection(STORAGE_KEYS.GOALS);
    filterCollection(STORAGE_KEYS.GOAL_MILESTONES);
    filterCollection(STORAGE_KEYS.HABITS);
    filterCollection(STORAGE_KEYS.HABIT_ENTRIES);
    filterCollection(STORAGE_KEYS.REFLECTIONS);
    filterCollection(STORAGE_KEYS.NOTIFICATIONS);
    filterCollection(STORAGE_KEYS.AI_CONVERSATIONS);
    filterCollection(STORAGE_KEYS.AI_MESSAGES);
    filterCollection(STORAGE_KEYS.FOCUS_SESSIONS);
    filterCollection(STORAGE_KEYS.XP_LEDGER);
    filterCollection(STORAGE_KEYS.USER_STREAKS);
    filterCollection(STORAGE_KEYS.USER_ACHIEVEMENTS);
    filterCollection(STORAGE_KEYS.WEEKLY_REVIEWS);
    filterCollection(STORAGE_KEYS.DISMISSED_INSIGHTS);
  },

  // Categories
  getCategories(userId: string, includeArchived: boolean = false): Category[] {
    let list = readItem<Category[]>(STORAGE_KEYS.CATEGORIES, []);
    let userCats = list.filter((c) => c.user_id === userId);
    if (userCats.length === 0) {
      const defaultPresets = [
        { name: 'Deep Work', color: '#E8CFA5' },
        { name: 'Coding', color: '#DFA45D' },
        { name: 'Academic', color: '#C98260' },
        { name: 'Personal', color: '#CE918B' },
      ];
      const seeded = defaultPresets.map((p, idx) => ({
        id: `cat-seeded-${userId}-${idx}`,
        user_id: userId,
        name: p.name,
        color: p.color,
        is_archived: false,
        sort_order: idx + 1,
      }));
      list = [...list, ...seeded];
      writeItem(STORAGE_KEYS.CATEGORIES, list);
      return seeded;
    }
    const filtered = includeArchived ? userCats : userCats.filter((c) => !c.is_archived);
    return filtered.sort((a, b) => a.sort_order - b.sort_order);
  },

  createCategory(
    userIdOrObj: string | { user_id: string; name: string; color?: string; icon?: string },
    maybeName?: string,
    maybeColor?: string
  ): Category {
    const list = readItem<Category[]>(STORAGE_KEYS.CATEGORIES, []);
    const userId = typeof userIdOrObj === 'string' ? userIdOrObj : userIdOrObj.user_id;
    const name = typeof userIdOrObj === 'string' ? (maybeName || 'New Category') : userIdOrObj.name;
    const color = typeof userIdOrObj === 'string' ? (maybeColor || '#E8CFA5') : (userIdOrObj.color || '#E8CFA5');

    const newCategory: Category = {
      id: `cat-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      user_id: userId,
      name,
      color,
      is_archived: false,
      sort_order: list.filter((c) => c.user_id === userId).length + 1,
    };
    list.push(newCategory);
    writeItem(STORAGE_KEYS.CATEGORIES, list);
    return newCategory;
  },

  updateCategory(id: string, updates: Partial<Category>): Category | null {
    const list = readItem<Category[]>(STORAGE_KEYS.CATEGORIES, []);
    const idx = list.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const { id: _ignoreId, user_id: _ignoreUserId, created_at: _ignoreCreatedAt, ...safeUpdates } = updates as Record<string, unknown>;
    const updated: Category = {
      ...list[idx],
      ...(safeUpdates as Partial<Category>),
    };
    list[idx] = updated;
    writeItem(STORAGE_KEYS.CATEGORIES, list);
    return updated;
  },

  archiveCategory(id: string): Category | null {
    return this.updateCategory(id, { is_archived: true });
  },

  restoreCategory(id: string): Category | null {
    return this.updateCategory(id, { is_archived: false });
  },

  // Daily Plans
  getDailyPlan(userId: string, date: string): DailyPlan | null {
    const plans = readItem<DailyPlan[]>(STORAGE_KEYS.DAILY_PLANS, []);
    return plans.find((p) => p.user_id === userId && p.plan_date === date) || null;
  },

  finalizeDailyPlan(userId: string, date: string, notes?: string): DailyPlan {
    const plans = readItem<DailyPlan[]>(STORAGE_KEYS.DAILY_PLANS, []);
    const idx = plans.findIndex((p) => p.user_id === userId && p.plan_date === date);
    const now = new Date().toISOString();

    let plan: DailyPlan;
    if (idx >= 0) {
      plans[idx] = {
        ...plans[idx],
        is_finalized: true,
        finalized_at: now,
        notes: notes !== undefined ? notes : plans[idx].notes,
        updated_at: now,
      };
      plan = plans[idx];
    } else {
      plan = {
        id: `plan-${Date.now()}`,
        user_id: userId,
        plan_date: date,
        is_finalized: true,
        finalized_at: now,
        notes,
        created_at: now,
        updated_at: now,
      };
      plans.push(plan);
    }
    writeItem(STORAGE_KEYS.DAILY_PLANS, plans);

    // Record planning streak & XP
    this.recordStreakActivity(userId, 'planning', date);
    this.awardXp(userId, 20, 'task_completed', `plan-${date}`, `Finalized plan for ${date}`);

    return plan;
  },

  reopenDailyPlan(userId: string, date: string): DailyPlan {
    const plans = readItem<DailyPlan[]>(STORAGE_KEYS.DAILY_PLANS, []);
    const idx = plans.findIndex((p) => p.user_id === userId && p.plan_date === date);
    const now = new Date().toISOString();

    if (idx >= 0) {
      plans[idx] = {
        ...plans[idx],
        is_finalized: false,
        finalized_at: undefined,
        updated_at: now,
      };
      writeItem(STORAGE_KEYS.DAILY_PLANS, plans);
      return plans[idx];
    }

    const newPlan: DailyPlan = {
      id: `plan-${Date.now()}`,
      user_id: userId,
      plan_date: date,
      is_finalized: false,
      created_at: now,
      updated_at: now,
    };
    plans.push(newPlan);
    writeItem(STORAGE_KEYS.DAILY_PLANS, plans);
    return newPlan;
  },

  // Tasks
  getTasksForDate(userId: string, date: string): Task[] {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const categories = this.getCategories(userId, true);
    const catMap = new Map(categories.map((c) => [c.id, c]));

    return all
      .filter((t) => t.user_id === userId && t.plan_date === date)
      .map((t) => ({ ...t, category: t.category_id ? catMap.get(t.category_id) : undefined }))
      .sort((a, b) => a.sort_order - b.sort_order);
  },

  getAllTasks(userId: string): Task[] {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const categories = this.getCategories(userId, true);
    const catMap = new Map(categories.map((c) => [c.id, c]));

    return all
      .filter((t) => t.user_id === userId)
      .map((t) => ({ ...t, category: t.category_id ? catMap.get(t.category_id) : undefined }));
  },

  createTask(task: Omit<Task, 'id' | 'created_at' | 'updated_at'>): Task {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const now = new Date().toISOString();
    const newTask: Task = {
      ...task,
      estimated_duration_minutes: Math.max(1, Number(task.estimated_duration_minutes) || 30),
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newTask);
    writeItem(STORAGE_KEYS.TASKS, all);
    return newTask;
  },

  updateTask(id: string, data: Partial<Task>): Task | null {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const index = all.findIndex((t) => t.id === id);
    if (index === -1) return null;

    const existing = all[index];
    const isNowCompleted = data.is_completed !== undefined ? data.is_completed : existing.is_completed;
    const completedAt =
      isNowCompleted && !existing.is_completed
        ? new Date().toISOString()
        : !isNowCompleted
        ? undefined
        : existing.completed_at;

    const updated: Task = {
      ...existing,
      ...data,
      is_completed: isNowCompleted,
      completed_at: completedAt,
      updated_at: new Date().toISOString(),
    };
    all[index] = updated;
    writeItem(STORAGE_KEYS.TASKS, all);

    // If transitioned to completed, update streaks & award XP idempotently
    if (isNowCompleted && !existing.is_completed) {
      this.recordStreakActivity(updated.user_id, 'task', updated.plan_date);
      this.awardXp(updated.user_id, 20, 'task_completed', updated.id, `Completed task: ${updated.title}`);

      if (updated.target_value && (updated.actual_value || 0) >= updated.target_value) {
        this.awardXp(updated.user_id, 15, 'target_met', `target-${updated.id}`, `Target reached for: ${updated.title}`);
      }

      this.checkAndUnlockAchievements(updated.user_id);
    }

    return updated;
  },

  deleteTask(id: string): boolean {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const filtered = all.filter((t) => t.id !== id);
    writeItem(STORAGE_KEYS.TASKS, filtered);
    return filtered.length < all.length;
  },

  reorderTasks(userId: string, date: string, orderedTaskIds: string[]): void {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const idToOrder = new Map(orderedTaskIds.map((id, index) => [id, index + 1]));

    const updated = all.map((t) => {
      if (t.user_id === userId && t.plan_date === date && idToOrder.has(t.id)) {
        return { ...t, sort_order: idToOrder.get(t.id)!, updated_at: new Date().toISOString() };
      }
      return t;
    });
    writeItem(STORAGE_KEYS.TASKS, updated);
  },

  copyTasksFromDate(userId: string, fromDate: string, toDate: string): Task[] {
    const fromTasks = this.getTasksForDate(userId, fromDate);
    const created: Task[] = [];

    for (const t of fromTasks) {
      const cloned = this.createTask({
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
        actual_value: 0,
        sort_order: t.sort_order,
      });
      created.push(cloned);
    }
    return created;
  },

  moveUnfinishedTasks(userId: string, fromDate: string, toDate: string): Task[] {
    const all = readItem<Task[]>(STORAGE_KEYS.TASKS, []);
    const moved: Task[] = [];

    const updated = all.map((t) => {
      if (t.user_id === userId && t.plan_date === fromDate && !t.is_completed) {
        const movedTask: Task = {
          ...t,
          plan_date: toDate,
          rescheduled_from: fromDate,
          updated_at: new Date().toISOString(),
        };
        moved.push(movedTask);
        return movedTask;
      }
      return t;
    });

    writeItem(STORAGE_KEYS.TASKS, updated);
    return moved;
  },

  // Recurring Rules
  getRecurringRules(userId: string): RecurringTaskRule[] {
    const list = readItem<RecurringTaskRule[]>(STORAGE_KEYS.RECURRING_RULES, []);
    return list.filter((r) => r.user_id === userId && r.is_active);
  },

  createRecurringRule(rule: Omit<RecurringTaskRule, 'id' | 'created_at' | 'updated_at'>): RecurringTaskRule {
    const list = readItem<RecurringTaskRule[]>(STORAGE_KEYS.RECURRING_RULES, []);
    const now = new Date().toISOString();
    const newRule: RecurringTaskRule = {
      ...rule,
      days_of_week: rule.days_of_week || [],
      estimated_duration_minutes: rule.estimated_duration_minutes ?? 30,
      id: `rec-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    list.push(newRule);
    writeItem(STORAGE_KEYS.RECURRING_RULES, list);
    return newRule;
  },

  deleteRecurringRule(id: string): void {
    const list = readItem<RecurringTaskRule[]>(STORAGE_KEYS.RECURRING_RULES, []);
    const filtered = list.filter((r) => r.id !== id);
    writeItem(STORAGE_KEYS.RECURRING_RULES, filtered);
  },

  generateRecurringOccurrences(userId: string, targetDate: string): Task[] {
    const rules = this.getRecurringRules(userId);
    const existingTasks = this.getTasksForDate(userId, targetDate);
    const [year, month, day] = targetDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay();
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const isFirstOfMonth = day === 1;

    const generated: Task[] = [];

    for (const rule of rules) {
      let isMatch = false;
      if (rule.frequency === 'daily') isMatch = true;
      else if (rule.frequency === 'weekdays' && isWeekday) isMatch = true;
      else if (rule.frequency === 'weekly') {
        const days = Array.isArray(rule.days_of_week) && rule.days_of_week.length > 0 ? rule.days_of_week : [1];
        isMatch = days.includes(dayOfWeek);
      }
      else if (rule.frequency === 'monthly' && isFirstOfMonth) isMatch = true;
      else if (rule.frequency === 'custom' && Array.isArray(rule.days_of_week) && rule.days_of_week.includes(dayOfWeek)) isMatch = true;

      if (isMatch) {
        const alreadyExists = existingTasks.some((t) => t.recurring_rule_id === rule.id);
        if (!alreadyExists) {
          const newTask = this.createTask({
            user_id: userId,
            plan_date: targetDate,
            title: rule.title,
            description: rule.description,
            category_id: rule.category_id,
            priority: rule.priority,
            is_completed: false,
            scheduled_time: rule.scheduled_time,
            estimated_duration_minutes: rule.estimated_duration_minutes || 30,
            target_unit: rule.target_unit,
            target_value: rule.target_value,
            actual_value: 0,
            recurring_rule_id: rule.id,
            sort_order: existingTasks.length + generated.length + 1,
          });
          generated.push(newTask);
        }
      }
    }

    return generated;
  },

  // Platforms & Activity
  getPlatforms(userId: string): CodingPlatform[] {
    const all = readItem<CodingPlatform[]>(STORAGE_KEYS.PLATFORMS, []);
    return all.filter((p) => p.user_id === userId && p.is_active);
  },

  createPlatform(platform: Omit<CodingPlatform, 'id' | 'created_at' | 'updated_at'>): CodingPlatform {
    const all = readItem<CodingPlatform[]>(STORAGE_KEYS.PLATFORMS, []);
    const now = new Date().toISOString();
    const newPlatform: CodingPlatform = {
      ...platform,
      id: `plat-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newPlatform);
    writeItem(STORAGE_KEYS.PLATFORMS, all);
    return newPlatform;
  },

  getPlatformActivities(userId: string, date?: string): PlatformActivityEntry[] {
    const all = readItem<PlatformActivityEntry[]>(STORAGE_KEYS.ACTIVITIES, []);
    const platforms = this.getPlatforms(userId);
    const platMap = new Map(platforms.map((p) => [p.id, p]));

    return all
      .filter((a) => a.user_id === userId && (!date || a.entry_date === date))
      .map((a) => ({ ...a, platform: platMap.get(a.platform_id) }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  recordPlatformActivity(entry: Omit<PlatformActivityEntry, 'id' | 'created_at' | 'updated_at'>): PlatformActivityEntry {
    const all = readItem<PlatformActivityEntry[]>(STORAGE_KEYS.ACTIVITIES, []);
    const now = new Date().toISOString();
    const newEntry: PlatformActivityEntry = {
      ...entry,
      id: `act-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newEntry);
    writeItem(STORAGE_KEYS.ACTIVITIES, all);

    // Record streak & XP
    this.recordStreakActivity(entry.user_id, 'coding', entry.entry_date);
    this.awardXp(entry.user_id, 25, 'coding_logged', newEntry.id, `Coding recorded on ${entry.entry_date}`);
    this.checkAndUnlockAchievements(entry.user_id);

    return newEntry;
  },

  createPlatformActivity(entry: any): PlatformActivityEntry {
    return this.recordPlatformActivity({
      ...entry,
      entry_date: entry.entry_date || entry.solved_at || entry.date || getTodayDateString(),
    });
  },

  // Study (Subjects, Modules, Topics, Sessions)
  getSubjects(userId: string): Subject[] {
    const all = readItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []);
    const allModules = readItem<StudyModule[]>(STORAGE_KEYS.MODULES, []);
    const allTopics = readItem<Topic[]>(STORAGE_KEYS.TOPICS, []);

    return all
      .filter((s) => s.user_id === userId && !s.is_archived)
      .map((s) => {
        const modules = allModules
          .filter((m) => m.subject_id === s.id)
          .map((m) => ({
            ...m,
            topics: allTopics.filter((t) => t.module_id === m.id).sort((a, b) => a.sort_order - b.sort_order),
          }))
          .sort((a, b) => a.sort_order - b.sort_order);

        return { ...s, modules };
      });
  },

  createSubject(subject: Omit<Subject, 'id' | 'created_at' | 'updated_at'>): Subject {
    const all = readItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []);
    const now = new Date().toISOString();
    const newSubj: Subject = {
      ...subject,
      id: `subj-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newSubj);
    writeItem(STORAGE_KEYS.SUBJECTS, all);
    return newSubj;
  },

  createModule(module: Omit<StudyModule, 'id' | 'created_at' | 'updated_at'>): StudyModule {
    const all = readItem<StudyModule[]>(STORAGE_KEYS.MODULES, []);
    const now = new Date().toISOString();
    const newMod: StudyModule = {
      ...module,
      id: `mod-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newMod);
    writeItem(STORAGE_KEYS.MODULES, all);
    return newMod;
  },

  createTopic(topic: Omit<Topic, 'id' | 'created_at' | 'updated_at'>): Topic {
    const all = readItem<Topic[]>(STORAGE_KEYS.TOPICS, []);
    const now = new Date().toISOString();
    const newTop: Topic = {
      ...topic,
      id: `top-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newTop);
    writeItem(STORAGE_KEYS.TOPICS, all);
    return newTop;
  },

  updateTopic(id: string, data: Partial<Topic>): Topic | null {
    const all = readItem<Topic[]>(STORAGE_KEYS.TOPICS, []);
    const idx = all.findIndex((t) => t.id === id);
    if (idx === -1) return null;

    const completedAt = data.status === 'completed' ? new Date().toISOString() : all[idx].completed_at;
    const updated: Topic = {
      ...all[idx],
      ...data,
      completed_at: completedAt,
      updated_at: new Date().toISOString(),
    };
    all[idx] = updated;
    writeItem(STORAGE_KEYS.TOPICS, all);
    return updated;
  },

  getStudySessions(userId: string, date?: string): StudySession[] {
    const all = readItem<StudySession[]>(STORAGE_KEYS.STUDY_SESSIONS, []);
    const subjects = this.getSubjects(userId);
    const subjMap = new Map(subjects.map((s) => [s.id, s]));

    return all
      .filter((s) => s.user_id === userId && (!date || s.session_date === date))
      .map((s) => ({
        ...s,
        subject: s.subject_id ? subjMap.get(s.subject_id) : undefined,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  recordStudySession(session: Omit<StudySession, 'id' | 'created_at'>): StudySession {
    const all = readItem<StudySession[]>(STORAGE_KEYS.STUDY_SESSIONS, []);
    const newSession: StudySession = {
      ...session,
      id: `sess-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    all.push(newSession);
    writeItem(STORAGE_KEYS.STUDY_SESSIONS, all);

    // Record streak & XP
    this.recordStreakActivity(session.user_id, 'study', session.session_date);
    this.awardXp(session.user_id, 30, 'study_session', newSession.id, `Study session (${session.duration_minutes}m)`);
    this.checkAndUnlockAchievements(session.user_id);

    return newSession;
  },

  createStudySession(session: Omit<StudySession, 'id' | 'created_at'>): StudySession {
    return this.recordStudySession(session);
  },

  // Focus Sessions
  getFocusSessions(userId: string): FocusSession[] {
    const all = readItem<FocusSession[]>(STORAGE_KEYS.FOCUS_SESSIONS, []);
    return all.filter((s) => s.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  createFocusSession(session: Omit<FocusSession, 'id' | 'created_at'>): FocusSession {
    const all = readItem<FocusSession[]>(STORAGE_KEYS.FOCUS_SESSIONS, []);
    const newSession: FocusSession = {
      ...session,
      id: `focus-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    all.push(newSession);
    writeItem(STORAGE_KEYS.FOCUS_SESSIONS, all);

    if (session.completed) {
      const today = getTodayDateString();
      this.recordStreakActivity(session.user_id, 'study', today);
      this.awardXp(session.user_id, 25, 'focus_session', newSession.id, `Focus session (${session.duration_minutes}m)`);
      this.checkAndUnlockAchievements(session.user_id);
    }

    return newSession;
  },

  // Projects
  getProjects(userId: string): Project[] {
    const all = readItem<Project[]>(STORAGE_KEYS.PROJECTS, []);
    const milestones = readItem<Milestone[]>(STORAGE_KEYS.MILESTONES, []);
    const tasks = readItem<ProjectTask[]>(STORAGE_KEYS.PROJECT_TASKS, []);

    return all
      .filter((p) => p.user_id === userId)
      .map((p) => ({
        ...p,
        milestones: milestones.filter((m) => m.project_id === p.id),
        tasks: tasks.filter((t) => t.project_id === p.id),
      }))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  createProject(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Project {
    const all = readItem<Project[]>(STORAGE_KEYS.PROJECTS, []);
    const now = new Date().toISOString();
    const newP: Project = {
      ...project,
      id: `proj-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newP);
    writeItem(STORAGE_KEYS.PROJECTS, all);
    return newP;
  },

  createMilestone(milestone: Omit<Milestone, 'id' | 'created_at' | 'updated_at'>): Milestone {
    const all = readItem<Milestone[]>(STORAGE_KEYS.MILESTONES, []);
    const now = new Date().toISOString();
    const newM: Milestone = {
      ...milestone,
      id: `milestone-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newM);
    writeItem(STORAGE_KEYS.MILESTONES, all);
    return newM;
  },

  updateMilestone(id: string, data: Partial<Milestone>): Milestone | null {
    const all = readItem<Milestone[]>(STORAGE_KEYS.MILESTONES, []);
    const idx = all.findIndex((m) => m.id === id);
    if (idx === -1) return null;

    const isCompleted = data.is_completed !== undefined ? data.is_completed : all[idx].is_completed;
    const completedAt = isCompleted ? new Date().toISOString() : undefined;

    const updated: Milestone = {
      ...all[idx],
      ...data,
      is_completed: isCompleted,
      completed_at: completedAt,
      updated_at: new Date().toISOString(),
    };
    all[idx] = updated;
    writeItem(STORAGE_KEYS.MILESTONES, all);

    if (isCompleted) {
      this.awardXp(updated.user_id, 50, 'project_milestone', updated.id, `Completed milestone: ${updated.title}`);
      this.checkAndUnlockAchievements(updated.user_id);
    }

    return updated;
  },

  createProjectTask(task: Omit<ProjectTask, 'id' | 'created_at' | 'updated_at'>): ProjectTask {
    const all = readItem<ProjectTask[]>(STORAGE_KEYS.PROJECT_TASKS, []);
    const now = new Date().toISOString();
    const newT: ProjectTask = {
      ...task,
      id: `pt-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newT);
    writeItem(STORAGE_KEYS.PROJECT_TASKS, all);
    return newT;
  },

  updateProjectTask(id: string, data: Partial<ProjectTask>): ProjectTask | null {
    const all = readItem<ProjectTask[]>(STORAGE_KEYS.PROJECT_TASKS, []);
    const idx = all.findIndex((t) => t.id === id);
    if (idx === -1) return null;

    const completedAt = data.status === 'completed' ? new Date().toISOString() : all[idx].completed_at;
    const updated: ProjectTask = {
      ...all[idx],
      ...data,
      completed_at: completedAt,
      updated_at: new Date().toISOString(),
    };
    all[idx] = updated;
    writeItem(STORAGE_KEYS.PROJECT_TASKS, all);
    return updated;
  },

  // Goals
  getGoals(userId: string): Goal[] {
    const all = readItem<Goal[]>(STORAGE_KEYS.GOALS, []);
    const milestones = readItem<GoalMilestone[]>(STORAGE_KEYS.GOAL_MILESTONES, []);

    return all
      .filter((g) => g.user_id === userId)
      .map((g) => ({
        ...g,
        milestones: milestones.filter((m) => m.goal_id === g.id),
      }))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  createGoal(goal: Omit<Goal, 'id' | 'created_at' | 'updated_at'>): Goal {
    const all = readItem<Goal[]>(STORAGE_KEYS.GOALS, []);
    const now = new Date().toISOString();
    const newG: Goal = {
      ...goal,
      id: `goal-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newG);
    writeItem(STORAGE_KEYS.GOALS, all);
    return newG;
  },

  updateGoal(id: string, data: Partial<Goal>): Goal | null {
    const all = readItem<Goal[]>(STORAGE_KEYS.GOALS, []);
    const idx = all.findIndex((g) => g.id === id);
    if (idx === -1) return null;

    const updated: Goal = {
      ...all[idx],
      ...data,
      updated_at: new Date().toISOString(),
    };
    all[idx] = updated;
    writeItem(STORAGE_KEYS.GOALS, all);
    return updated;
  },

  // Habits
  getHabits(userId: string): Habit[] {
    const all = readItem<Habit[]>(STORAGE_KEYS.HABITS, []);
    return all.filter((h) => h.user_id === userId && !h.is_archived);
  },

  createHabit(habit: Omit<Habit, 'id' | 'created_at' | 'updated_at'>): Habit {
    const all = readItem<Habit[]>(STORAGE_KEYS.HABITS, []);
    const now = new Date().toISOString();
    const newH: Habit = {
      ...habit,
      id: `habit-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    all.push(newH);
    writeItem(STORAGE_KEYS.HABITS, all);
    return newH;
  },

  getHabitEntries(userId: string, date?: string): HabitEntry[] {
    const all = readItem<HabitEntry[]>(STORAGE_KEYS.HABIT_ENTRIES, []);
    return all.filter((e) => e.user_id === userId && (!date || e.entry_date === date));
  },

  toggleHabitEntry(userId: string, habitId: string, date: string): HabitEntry {
    const all = readItem<HabitEntry[]>(STORAGE_KEYS.HABIT_ENTRIES, []);
    const idx = all.findIndex((e) => e.habit_id === habitId && e.entry_date === date);

    if (idx >= 0) {
      all[idx].is_completed = !all[idx].is_completed;
      writeItem(STORAGE_KEYS.HABIT_ENTRIES, all);

      if (all[idx].is_completed) {
        this.recordStreakActivity(userId, 'habit', date);
        this.awardXp(userId, 10, 'habit_entry', `habit-${habitId}-${date}`, 'Completed habit for day');
        this.checkAndUnlockAchievements(userId);
      }
      return all[idx];
    } else {
      const newEntry: HabitEntry = {
        id: `he-${Date.now()}`,
        habit_id: habitId,
        user_id: userId,
        entry_date: date,
        is_completed: true,
        created_at: new Date().toISOString(),
      };
      all.push(newEntry);
      writeItem(STORAGE_KEYS.HABIT_ENTRIES, all);

      this.recordStreakActivity(userId, 'habit', date);
      this.awardXp(userId, 10, 'habit_entry', `habit-${habitId}-${date}`, 'Completed habit for day');
      this.checkAndUnlockAchievements(userId);

      return newEntry;
    }
  },

  // Daily Reflection
  getDailyReflection(userId: string, date: string): DailyReflection | null {
    const all = readItem<DailyReflection[]>(STORAGE_KEYS.REFLECTIONS, []);
    return all.find((r) => r.user_id === userId && r.entry_date === date) || null;
  },

  saveDailyReflection(reflection: Omit<DailyReflection, 'id' | 'created_at' | 'updated_at'>): DailyReflection {
    const all = readItem<DailyReflection[]>(STORAGE_KEYS.REFLECTIONS, []);
    const idx = all.findIndex((r) => r.user_id === reflection.user_id && r.entry_date === reflection.entry_date);
    const now = new Date().toISOString();

    if (idx >= 0) {
      all[idx] = {
        ...all[idx],
        ...reflection,
        updated_at: now,
      };
      writeItem(STORAGE_KEYS.REFLECTIONS, all);
      return all[idx];
    } else {
      const newR: DailyReflection = {
        ...reflection,
        id: `refl-${Date.now()}`,
        created_at: now,
        updated_at: now,
      };
      all.push(newR);
      writeItem(STORAGE_KEYS.REFLECTIONS, all);
      return newR;
    }
  },

  // Notifications
  getNotifications(userId: string): AppNotification[] {
    const all = readItem<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    return all.filter((n) => n.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  markNotificationRead(id: string): void {
    const all = readItem<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    const idx = all.findIndex((n) => n.id === id);
    if (idx >= 0) {
      all[idx].is_read = true;
      all[idx].read_at = new Date().toISOString();
      writeItem(STORAGE_KEYS.NOTIFICATIONS, all);
    }
  },

  markAllNotificationsRead(userId: string): void {
    const all = readItem<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    const now = new Date().toISOString();
    const updated = all.map((n) => (n.user_id === userId ? { ...n, is_read: true, read_at: now } : n));
    writeItem(STORAGE_KEYS.NOTIFICATIONS, updated);
  },

  getNotificationPreferences(userId: string): NotificationPreference {
    const all = readItem<Record<string, NotificationPreference>>(STORAGE_KEYS.NOTIFICATION_PREFS, {});
    return (
      all[userId] || {
        user_id: userId,
        daily_planning_reminder: true,
        daily_planning_time: '07:00:00',
        evening_review_reminder: true,
        evening_review_time: '21:00:00',
        deadline_reminders: true,
        browser_push_enabled: false,
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00:00',
        quiet_hours_end: '07:00:00',
      }
    );
  },

  updateNotificationPreferences(userId: string, prefs: Partial<NotificationPreference>): NotificationPreference {
    const all = readItem<Record<string, NotificationPreference>>(STORAGE_KEYS.NOTIFICATION_PREFS, {});
    const existing = this.getNotificationPreferences(userId);
    const updated = { ...existing, ...prefs };
    all[userId] = updated;
    writeItem(STORAGE_KEYS.NOTIFICATION_PREFS, all);
    return updated;
  },

  // ----------------------------------------------------------------------------
  // XP LEDGER & IDEMPOTENT REWARD PREVENTION
  // ----------------------------------------------------------------------------
  getXpLedger(userId: string): XpLedgerEntry[] {
    const all = readItem<XpLedgerEntry[]>(STORAGE_KEYS.XP_LEDGER, []);
    return all.filter((e) => e.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  getXpTotal(userId: string): number {
    const ledger = this.getXpLedger(userId);
    return ledger.reduce((sum, item) => sum + item.amount, 0);
  },

  awardXp(
    userId: string,
    amount: number,
    sourceType: XpSourceType,
    sourceId: string,
    description: string
  ): boolean {
    if (amount <= 0) return false;
    const all = readItem<XpLedgerEntry[]>(STORAGE_KEYS.XP_LEDGER, []);

    // Unique constraint check: (user_id, source_type, source_id)
    const alreadyAwarded = all.some(
      (e) => e.user_id === userId && e.source_type === sourceType && e.source_id === sourceId
    );
    if (alreadyAwarded) {
      return false; // Prevent duplicate rewards for repeated toggling!
    }

    const newEntry: XpLedgerEntry = {
      id: `xp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      user_id: userId,
      amount,
      source_type: sourceType,
      source_id: sourceId,
      description,
      created_at: new Date().toISOString(),
    };
    all.push(newEntry);
    writeItem(STORAGE_KEYS.XP_LEDGER, all);
    return true;
  },

  // ----------------------------------------------------------------------------
  // 5 DISTINCT STREAK TRACKS
  // ----------------------------------------------------------------------------
  getStreaks(userId: string): UserStreak[] & Record<StreakType, UserStreak> {
    const all = readItem<UserStreak[]>(STORAGE_KEYS.USER_STREAKS, []);
    const userStreaks = all.filter((s) => s.user_id === userId);

    const defaultStreak = (type: StreakType): UserStreak => ({
      id: `streak-${userId}-${type}`,
      user_id: userId,
      streak_type: type,
      current_streak: 0,
      longest_streak: 0,
      last_activity_date: '',
      updated_at: new Date().toISOString(),
    });

    const types: StreakType[] = ['planning', 'task', 'coding', 'study', 'habit'];
    const list: UserStreak[] = types.map((t) => userStreaks.find((s) => s.streak_type === t) || defaultStreak(t));

    const result = list as any;
    for (const item of list) {
      result[item.streak_type] = item;
    }
    result['daily_planning'] = result['planning'];
    result['task_completion'] = result['task'];
    result['deep_work'] = result['study'];
    result['habit_consistency'] = result['habit'];

    return result;
  },

  updateStreak(userId: string, streakType: StreakType, activityDate?: string): UserStreak {
    return this.recordStreakActivity(userId, streakType, activityDate);
  },

  recordStreakActivity(userId: string, streakType: StreakType, activityDate?: string): UserStreak {
    let canonicalType: StreakType = streakType;
    if ((streakType as string) === 'daily_planning') canonicalType = 'planning';
    else if ((streakType as string) === 'task_completion') canonicalType = 'task';
    else if ((streakType as string) === 'deep_work') canonicalType = 'study';
    else if ((streakType as string) === 'habit_consistency') canonicalType = 'habit';

    const date = activityDate || getTodayDateString();
    const all = readItem<UserStreak[]>(STORAGE_KEYS.USER_STREAKS, []);
    let streak = all.find((s) => s.user_id === userId && s.streak_type === canonicalType);

    const yesterday = shiftDateString(date, -1);
    const now = new Date().toISOString();

    if (!streak) {
      streak = {
        id: `streak-${userId}-${canonicalType}`,
        user_id: userId,
        streak_type: canonicalType,
        current_streak: 1,
        longest_streak: 1,
        last_activity_date: date,
        updated_at: now,
      };
      all.push(streak);
    } else {
      if (streak.last_activity_date === date) {
        // Already recorded today, maintain current streak
        return streak;
      } else if (streak.last_activity_date === yesterday) {
        // Consecutive day
        streak.current_streak += 1;
        if (streak.current_streak > streak.longest_streak) {
          streak.longest_streak = streak.current_streak;
        }
        streak.last_activity_date = date;
        streak.updated_at = now;
      } else {
        // Streak broken
        streak.current_streak = 1;
        streak.last_activity_date = date;
        streak.updated_at = now;
      }
    }

    writeItem(STORAGE_KEYS.USER_STREAKS, all);
    return streak;
  },

  // ----------------------------------------------------------------------------
  // ACHIEVEMENTS
  // ----------------------------------------------------------------------------
  getAchievements(userId: string): UserAchievement[] {
    const all = readItem<UserAchievement[]>(STORAGE_KEYS.USER_ACHIEVEMENTS, []);
    return all.filter((a) => a.user_id === userId);
  },

  getUserAchievements(userId: string): UserAchievement[] {
    return this.getAchievements(userId);
  },

  unlockAchievement(userId: string, key: string): UserAchievement | null {
    let canonicalKey = key;
    if (key === 'first_task') canonicalKey = 'first_task_completed';

    const all = readItem<UserAchievement[]>(STORAGE_KEYS.USER_ACHIEVEMENTS, []);
    const existing = all.find((a) => a.user_id === userId && a.achievement_key === canonicalKey);
    if (existing) return null; // already unlocked

    const def = SYSTEM_ACHIEVEMENTS.find((a) => a.key === canonicalKey);
    const xpReward = def?.xp_reward || 50;

    const newAch: UserAchievement = {
      id: `ach-${Date.now()}`,
      user_id: userId,
      achievement_key: canonicalKey as AchievementKey,
      unlocked_at: new Date().toISOString(),
      xp_awarded: xpReward,
    };
    all.push(newAch);
    writeItem(STORAGE_KEYS.USER_ACHIEVEMENTS, all);

    // Award bonus XP for achievement
    this.awardXp(userId, xpReward, 'task_completed', `ach-${key}`, `Achievement Unlocked: ${def?.title || key}`);

    // Create celebration notification
    const allNotifs = readItem<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    allNotifs.push({
      id: `notif-${Date.now()}`,
      user_id: userId,
      title: `Achievement Unlocked: ${def?.title || key}!`,
      message: `${def?.description || ''} (+${xpReward} XP awarded)`,
      type: 'achievement',
      action_url: '/app/analytics',
      is_read: false,
      created_at: new Date().toISOString(),
    });
    writeItem(STORAGE_KEYS.NOTIFICATIONS, allNotifs);

    return newAch;
  },

  checkAndUnlockAchievements(userId: string): void {
    const tasks = this.getAllTasks(userId);
    const completedTasks = tasks.filter((t) => t.is_completed);
    if (completedTasks.length >= 1) {
      this.unlockAchievement(userId, 'first_task_completed');
    }

    const streaks = this.getStreaks(userId);
    if (streaks.planning.current_streak >= 7 || streaks.task.current_streak >= 7) {
      this.unlockAchievement(userId, 'streak_7_days');
    }

    const coding = this.getPlatformActivities(userId);
    if (coding.length >= 1) {
      this.unlockAchievement(userId, 'coding_first_milestone');
    }
    const problemsSolved = coding
      .filter((c) => c.metric_name === 'problems_solved')
      .reduce((acc, curr) => acc + curr.metric_value, 0);
    if (problemsSolved >= 25) {
      this.unlockAchievement(userId, 'problems_25');
    }

    const studySessions = this.getStudySessions(userId);
    if (studySessions.length >= 10) {
      this.unlockAchievement(userId, 'study_10_sessions');
    }

    const focusSessions = this.getFocusSessions(userId);
    if (focusSessions.length >= 5) {
      this.unlockAchievement(userId, 'focus_master');
    }

    const projects = this.getProjects(userId);
    if (projects.some((p) => p.status === 'completed')) {
      this.unlockAchievement(userId, 'first_project_completed');
    }

    if (streaks.habit.current_streak >= 5) {
      this.unlockAchievement(userId, 'consistency_milestone');
    }
  },

  // ----------------------------------------------------------------------------
  // AI COACH CONVERSATIONS & MESSAGES
  // ----------------------------------------------------------------------------
  getAIConversations(userId: string): AIConversation[] {
    const all = readItem<AIConversation[]>(STORAGE_KEYS.AI_CONVERSATIONS, []);
    return all.filter((c) => c.user_id === userId).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  createAIConversation(userId: string, title: string, contextDate: string): AIConversation {
    const all = readItem<AIConversation[]>(STORAGE_KEYS.AI_CONVERSATIONS, []);
    const now = new Date().toISOString();
    const newConv: AIConversation = {
      id: `aiconv-${Date.now()}`,
      user_id: userId,
      title,
      context_date: contextDate,
      status: 'active',
      created_at: now,
      updated_at: now,
    };
    all.push(newConv);
    writeItem(STORAGE_KEYS.AI_CONVERSATIONS, all);
    return newConv;
  },

  updateAIConversation(id: string, data: Partial<AIConversation>): AIConversation | null {
    const all = readItem<AIConversation[]>(STORAGE_KEYS.AI_CONVERSATIONS, []);
    const idx = all.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const updated: AIConversation = {
      ...all[idx],
      ...data,
      updated_at: new Date().toISOString(),
    };
    all[idx] = updated;
    writeItem(STORAGE_KEYS.AI_CONVERSATIONS, all);
    return updated;
  },

  getAIMessages(conversationId: string): AIMessage[] {
    const all = readItem<AIMessage[]>(STORAGE_KEYS.AI_MESSAGES, []);
    return all.filter((m) => m.conversation_id === conversationId).sort((a, b) => a.created_at.localeCompare(b.created_at));
  },

  saveAIMessage(message: Omit<AIMessage, 'id' | 'created_at'>): AIMessage {
    const all = readItem<AIMessage[]>(STORAGE_KEYS.AI_MESSAGES, []);
    const newMsg: AIMessage = {
      ...message,
      id: `aimsg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      created_at: new Date().toISOString(),
    };
    all.push(newMsg);
    writeItem(STORAGE_KEYS.AI_MESSAGES, all);

    // Update conversation timestamp
    this.updateAIConversation(message.conversation_id, { updated_at: newMsg.created_at });

    return newMsg;
  },

  // ----------------------------------------------------------------------------
  // WEEKLY REVIEWS
  // ----------------------------------------------------------------------------
  getWeeklyReview(userId: string, weekStartDate: string): WeeklyReviewRecord | null {
    const all = readItem<WeeklyReviewRecord[]>(STORAGE_KEYS.WEEKLY_REVIEWS, []);
    return all.find((r) => r.user_id === userId && r.week_start_date === weekStartDate) || null;
  },

  saveWeeklyReview(review: Omit<WeeklyReviewRecord, 'id' | 'created_at' | 'updated_at'>): WeeklyReviewRecord {
    const all = readItem<WeeklyReviewRecord[]>(STORAGE_KEYS.WEEKLY_REVIEWS, []);
    const idx = all.findIndex((r) => r.user_id === review.user_id && r.week_start_date === review.week_start_date);
    const now = new Date().toISOString();

    if (idx >= 0) {
      all[idx] = {
        ...all[idx],
        ...review,
        updated_at: now,
      };
      writeItem(STORAGE_KEYS.WEEKLY_REVIEWS, all);
      return all[idx];
    } else {
      const newR: WeeklyReviewRecord = {
        ...review,
        id: `wrev-${Date.now()}`,
        created_at: now,
        updated_at: now,
      };
      all.push(newR);
      writeItem(STORAGE_KEYS.WEEKLY_REVIEWS, all);
      return newR;
    }
  },

  // ----------------------------------------------------------------------------
  // PROGRESS INSIGHTS (DISMISS CAPABILITY)
  // ----------------------------------------------------------------------------
  getDismissedInsightKeys(userId: string): string[] {
    const all = readItem<{ user_id: string; insight_key: string }[]>(STORAGE_KEYS.DISMISSED_INSIGHTS, []);
    return all.filter((i) => i.user_id === userId).map((i) => i.insight_key);
  },

  dismissInsight(userId: string, insightKey: string): void {
    const all = readItem<{ user_id: string; insight_key: string }[]>(STORAGE_KEYS.DISMISSED_INSIGHTS, []);
    if (!all.some((i) => i.user_id === userId && i.insight_key === insightKey)) {
      all.push({ user_id: userId, insight_key: insightKey });
      writeItem(STORAGE_KEYS.DISMISSED_INSIGHTS, all);
    }
  },
};

export const deleteUserAccount = (userId: string) => localStore.deleteUserAccount(userId);

