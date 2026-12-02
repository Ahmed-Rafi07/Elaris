// ==============================================================================
// ELARIS — SHARED WORKSPACE DATA HOOKS & CACHE SYNCHRONIZATION
// ==============================================================================
// Unifies Dashboard, My Day, Planner, All Tasks, and secondary modules around a
// single React Query cache keyed by userId and date.
// Prevents:
// - Empty-state flickering before initial async fetch resolves
// - Overwriting valid data with empty defaults during background refetches
// - Race conditions when switching dates or during StrictMode double-mounts
// - Duplicate recurring occurrence generation calls across route changes
// ==============================================================================

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { queryClient } from '@/lib/queryClient';
import { DailyPlan, Task } from '@/types';

const recurringInFlight = new Map<string, Promise<void>>();
const recurringCompletedAt = new Map<string, number>();
const RECURRING_TTL_MS = 60 * 1000;

export const workspaceKeys = {
  userRoot: (userId: string) => ['workspace', userId] as const,
  tasksRoot: (userId: string) => ['workspace', userId, 'tasks'] as const,
  tasksForDate: (userId: string, date: string) => ['workspace', userId, 'tasks', 'date', date] as const,
  allTasks: (userId: string) => ['workspace', userId, 'tasks', 'all'] as const,
  dailyPlan: (userId: string, date: string) => ['workspace', userId, 'dailyPlan', date] as const,
  categories: (userId: string) => ['workspace', userId, 'categories'] as const,
  studySessions: (userId: string) => ['workspace', userId, 'studySessions'] as const,
  platforms: (userId: string) => ['workspace', userId, 'platforms'] as const,
  platformActivities: (userId: string) => ['workspace', userId, 'platformActivities'] as const,
  habits: (userId: string) => ['workspace', userId, 'habits'] as const,
  habitEntries: (userId: string) => ['workspace', userId, 'habitEntries'] as const,
  projects: (userId: string) => ['workspace', userId, 'projects'] as const,
  goals: (userId: string) => ['workspace', userId, 'goals'] as const,
  focusSessions: (userId: string) => ['workspace', userId, 'focusSessions'] as const,
  notifications: (userId: string) => ['workspace', userId, 'notifications'] as const,
};

/**
 * Ensures recurring tasks for `(userId, date)` are generated at most once per
 * concurrent burst or TTL window, avoiding duplicate blocking DB round-trips.
 */
export async function ensureRecurringForDate(userId: string, date: string): Promise<void> {
  const key = `${userId}:${date}`;
  const lastDone = recurringCompletedAt.get(key);
  if (lastDone && Date.now() - lastDone < RECURRING_TTL_MS) {
    return;
  }

  const existingPromise = recurringInFlight.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const runPromise = (async () => {
    try {
      await api.generateRecurringOccurrences(userId, date);
      recurringCompletedAt.set(key, Date.now());
    } catch (err) {
      // Do not cache failure timestamp so subsequent retries can succeed,
      // and allow task fetch to proceed or surface connectivity error cleanly.
      console.warn('Recurring occurrence check warning:', err);
    } finally {
      recurringInFlight.delete(key);
    }
  })();

  recurringInFlight.set(key, runPromise);
  return runPromise;
}

export function clearRecurringCache(userId?: string): void {
  if (!userId) {
    recurringCompletedAt.clear();
    return;
  }
  const prefix = `${userId}:`;
  for (const key of recurringCompletedAt.keys()) {
    if (key.startsWith(prefix)) {
      recurringCompletedAt.delete(key);
    }
  }
}

export async function fetchTasksForDateSynced(userId: string, date: string): Promise<Task[]> {
  await ensureRecurringForDate(userId, date);
  return api.getTasksForDate(userId, date);
}

/**
 * Prefetches essential workspace queries before revealing the app on initial load.
 */
export async function preloadEssentialWorkspace(userId: string, todayDate: string): Promise<void> {
  if (!userId) return;

  await Promise.allSettled([
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.tasksForDate(userId, todayDate),
      queryFn: () => fetchTasksForDateSynced(userId, todayDate),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.dailyPlan(userId, todayDate),
      queryFn: () => api.getDailyPlan(userId, todayDate),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.categories(userId),
      queryFn: () => api.getCategories(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.allTasks(userId),
      queryFn: () => api.getAllTasks(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.studySessions(userId),
      queryFn: () => api.getStudySessions(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.platforms(userId),
      queryFn: () => api.getPlatforms(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.platformActivities(userId),
      queryFn: () => api.getPlatformActivities(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.habits(userId),
      queryFn: () => api.getHabits(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.habitEntries(userId),
      queryFn: () => api.getHabitEntries(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.projects(userId),
      queryFn: () => api.getProjects(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.goals(userId),
      queryFn: () => api.getGoals(userId),
    }),
    queryClient.prefetchQuery({
      queryKey: workspaceKeys.notifications(userId),
      queryFn: () => api.getNotifications(userId),
    }),
  ]);
}

export function invalidateWorkspaceData(userId?: string): void {
  if (!userId) return;
  queryClient.invalidateQueries({ queryKey: workspaceKeys.userRoot(userId) });
}

export function invalidateTaskAndPlanQueries(userId?: string): void {
  if (!userId) return;
  queryClient.invalidateQueries({ queryKey: workspaceKeys.tasksRoot(userId) });
  queryClient.invalidateQueries({ queryKey: ['workspace', userId, 'dailyPlan'] });
}

export function setDailyPlanCache(userId: string, date: string, plan: DailyPlan): void {
  queryClient.setQueryData(workspaceKeys.dailyPlan(userId, date), plan);
}

// ------------------------------------------------------------------------------
// REUSABLE QUERY HOOKS
// ------------------------------------------------------------------------------

export function useTasksForDate(userId: string | undefined, date: string) {
  return useQuery({
    queryKey: workspaceKeys.tasksForDate(userId || '', date),
    queryFn: () => fetchTasksForDateSynced(userId!, date),
    enabled: Boolean(userId && date),
  });
}

export function useAllTasks(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.allTasks(userId || ''),
    queryFn: () => api.getAllTasks(userId!),
    enabled: Boolean(userId),
  });
}

export function useDailyPlan(userId: string | undefined, date: string) {
  return useQuery({
    queryKey: workspaceKeys.dailyPlan(userId || '', date),
    queryFn: () => api.getDailyPlan(userId!, date),
    enabled: Boolean(userId && date),
  });
}

export function useCategories(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.categories(userId || ''),
    queryFn: () => api.getCategories(userId!),
    enabled: Boolean(userId),
  });
}

export function useStudySessions(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.studySessions(userId || ''),
    queryFn: () => api.getStudySessions(userId!),
    enabled: Boolean(userId),
  });
}

export function usePlatforms(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.platforms(userId || ''),
    queryFn: () => api.getPlatforms(userId!),
    enabled: Boolean(userId),
  });
}

export function usePlatformActivities(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.platformActivities(userId || ''),
    queryFn: () => api.getPlatformActivities(userId!),
    enabled: Boolean(userId),
  });
}

export function useHabits(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.habits(userId || ''),
    queryFn: () => api.getHabits(userId!),
    enabled: Boolean(userId),
  });
}

export function useHabitEntries(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.habitEntries(userId || ''),
    queryFn: () => api.getHabitEntries(userId!),
    enabled: Boolean(userId),
  });
}

export function useProjects(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.projects(userId || ''),
    queryFn: () => api.getProjects(userId!),
    enabled: Boolean(userId),
  });
}

export function useGoals(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.goals(userId || ''),
    queryFn: () => api.getGoals(userId!),
    enabled: Boolean(userId),
  });
}

export function useFocusSessions(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.focusSessions(userId || ''),
    queryFn: () => api.getFocusSessions(userId!),
    enabled: Boolean(userId),
  });
}

export function useNotificationsQuery(userId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.notifications(userId || ''),
    queryFn: () => api.getNotifications(userId!),
    enabled: Boolean(userId),
  });
}

export function useInvalidateWorkspace() {
  const qc = useQueryClient();
  return {
    invalidateAll: (userId?: string) => {
      if (!userId) return;
      qc.invalidateQueries({ queryKey: workspaceKeys.userRoot(userId) });
    },
    invalidateTasksAndPlans: (userId?: string) => {
      if (!userId) return;
      qc.invalidateQueries({ queryKey: workspaceKeys.tasksRoot(userId) });
      qc.invalidateQueries({ queryKey: ['workspace', userId, 'dailyPlan'] });
    },
  };
}
