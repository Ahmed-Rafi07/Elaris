import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ToastProvider } from '@/context/ToastContext';
import { api } from '@/services/api';
import { BookLoadingExperience } from '@/components/ui/BookLoadingExperience';
import { PlannerPage } from '@/pages/app/PlannerPage';
import { TodayPage } from '@/pages/app/TodayPage';
import { DashboardPage } from '@/pages/app/DashboardPage';
import {
  clearRecurringCache,
  invalidateWorkspaceData,
  workspaceKeys,
} from '@/hooks/useWorkspaceData';
import { getTodayDateString } from '@/lib/utils';
import { DailyPlan, Task, UserProfile } from '@/types';

const mockUserId = 'user-flicker-test-001';
const mockProfile: UserProfile = {
  id: mockUserId,
  email: 'tester@elaris.app',
  display_name: 'Ahmed',
  timezone: 'UTC',
  week_start_day: 1,
  daily_planning_reminder_time: '07:00:00',
  evening_review_reminder_time: '21:00:00',
  onboarding_completed: true,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: mockUserId, email: mockProfile.email },
    profile: mockProfile,
    isLoading: false,
    isOfflineMode: true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
    completeOnboarding: vi.fn(),
    refreshProfile: vi.fn(),
    deleteAccount: vi.fn(),
  }),
}));

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('ELARIS — Anti-Flicker Loading Architecture & Book-Opening Intro', () => {
  const todayStr = getTodayDateString('UTC');

  beforeEach(() => {
    queryClient.clear();
    clearRecurringCache();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ----------------------------------------------------------------------------
  // 1. No premature empty state while async queries are still loading
  // ----------------------------------------------------------------------------
  it('PlannerPage never flashes "No tasks planned" or "Your day is still open" before initial data resolves', async () => {
    let resolveTasks!: (v: Task[]) => void;
    let resolvePlan!: (v: DailyPlan | null) => void;

    vi.spyOn(api, 'generateRecurringOccurrences').mockResolvedValue([]);
    vi.spyOn(api, 'getCategories').mockResolvedValue([]);
    vi.spyOn(api, 'getTasksForDate').mockImplementation(
      () => new Promise<Task[]>((res) => { resolveTasks = res; })
    );
    vi.spyOn(api, 'getDailyPlan').mockImplementation(
      () => new Promise<DailyPlan | null>((res) => { resolvePlan = res; })
    );

    renderWithProviders(<PlannerPage />, [`/app/planner?date=${todayStr}`]);

    // While pending: empty states MUST NOT appear
    expect(screen.queryByText(/No tasks planned/i)).toBeNull();
    expect(screen.queryByText(/Your day is still open/i)).toBeNull();

    await waitFor(() => {
      expect(typeof resolveTasks).toBe('function');
      expect(typeof resolvePlan).toBe('function');
    });

    const sampleTask: Task = {
      id: 'task-1',
      user_id: mockUserId,
      plan_date: todayStr,
      title: 'Finalize Distributed Cache Architecture',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 60,
      sort_order: 1,
      created_at: '2026-12-02T00:00:00Z',
      updated_at: '2026-12-02T00:00:00Z',
    };
    const finalizedPlan: DailyPlan = {
      id: 'plan-1',
      user_id: mockUserId,
      plan_date: todayStr,
      is_finalized: true,
      finalized_at: '2026-12-02T07:00:00Z',
      created_at: '2026-12-02T00:00:00Z',
      updated_at: '2026-12-02T07:00:00Z',
    };

    await act(async () => {
      resolveTasks([sampleTask]);
      resolvePlan(finalizedPlan);
    });

    await waitFor(() => {
      expect(screen.getByText('Finalize Distributed Cache Architecture')).toBeInTheDocument();
      expect(screen.getByText(/Plan finalized\./i)).toBeInTheDocument();
    });

    // Still must NOT show unfinalized or empty banners
    expect(screen.queryByText(/No tasks planned/i)).toBeNull();
    expect(screen.queryByText(/Your day is still open/i)).toBeNull();
  });

  // ----------------------------------------------------------------------------
  // 2. Preserve existing data during background refetches (no reverse flicker)
  // ----------------------------------------------------------------------------
  it('TodayPage and DashboardPage preserve valid tasks & finalized status during background refetches', async () => {
    const sampleTask: Task = {
      id: 'task-stay-1',
      user_id: mockUserId,
      plan_date: todayStr,
      title: 'Implement Zero-Flicker Sync',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 45,
      sort_order: 1,
      created_at: '2026-12-02T00:00:00Z',
      updated_at: '2026-12-02T00:00:00Z',
    };
    const finalizedPlan: DailyPlan = {
      id: 'plan-stay-1',
      user_id: mockUserId,
      plan_date: todayStr,
      is_finalized: true,
      finalized_at: '2026-12-02T07:00:00Z',
      created_at: '2026-12-02T00:00:00Z',
      updated_at: '2026-12-02T07:00:00Z',
    };

    vi.spyOn(api, 'generateRecurringOccurrences').mockResolvedValue([]);
    let tasksCallCount = 0;
    let resolveBackgroundRefetch!: (v: Task[]) => void;

    vi.spyOn(api, 'getTasksForDate').mockImplementation(() => {
      tasksCallCount += 1;
      if (tasksCallCount === 1) {
        return Promise.resolve([sampleTask]);
      }
      // Second call (background refetch) hangs until manually resolved
      return new Promise<Task[]>((res) => {
        resolveBackgroundRefetch = res;
      });
    });
    vi.spyOn(api, 'getDailyPlan').mockResolvedValue(finalizedPlan);

    renderWithProviders(<TodayPage />);

    await waitFor(() => {
      expect(screen.getByText('Implement Zero-Flicker Sync')).toBeInTheDocument();
      expect(screen.getByText('Plan Ready')).toBeInTheDocument();
    });

    // Trigger background refetch via invalidation
    act(() => {
      invalidateWorkspaceData(mockUserId);
    });

    // Existing valid task and Plan Ready badge MUST remain rendered while refetching
    expect(screen.getByText('Implement Zero-Flicker Sync')).toBeInTheDocument();
    expect(screen.getByText('Plan Ready')).toBeInTheDocument();
    expect(screen.queryByText(/Your day is open/i)).toBeNull();
    expect(screen.queryByText(/Your day is still open/i)).toBeNull();

    await waitFor(() => {
      expect(typeof resolveBackgroundRefetch).toBe('function');
    });

    await act(async () => {
      resolveBackgroundRefetch([sampleTask]);
    });

    expect(screen.getByText('Implement Zero-Flicker Sync')).toBeInTheDocument();
  });

  // ----------------------------------------------------------------------------
  // 3. Stale/older date requests never overwrite newer date selection
  // ----------------------------------------------------------------------------
  it('PlannerPage discards slower responses from a previously selected date', async () => {
    const dateA = '2026-12-01';
    const dateB = '2026-12-02';

    let resolveDateA!: (v: Task[]) => void;
    let resolveDateB!: (v: Task[]) => void;

    vi.spyOn(api, 'generateRecurringOccurrences').mockResolvedValue([]);
    vi.spyOn(api, 'getCategories').mockResolvedValue([]);
    vi.spyOn(api, 'getDailyPlan').mockResolvedValue(null);
    vi.spyOn(api, 'getTasksForDate').mockImplementation((_uid, d) => {
      if (d === dateA) {
        return new Promise<Task[]>((res) => { resolveDateA = res; });
      }
      return new Promise<Task[]>((res) => { resolveDateB = res; });
    });

    const PlannerNavigator: React.FC = () => {
      const navigate = useNavigate();
      return (
        <div>
          <button onClick={() => navigate(`/app/planner?date=${dateB}`)}>Go Date B</button>
          <PlannerPage />
        </div>
      );
    };

    renderWithProviders(
      <Routes>
        <Route path="/app/planner" element={<PlannerNavigator />} />
      </Routes>,
      [`/app/planner?date=${dateA}`]
    );

    // Switch immediately to Date B before Date A responds
    fireEvent.click(screen.getByText('Go Date B'));

    await waitFor(() => {
      expect(typeof resolveDateA).toBe('function');
      expect(typeof resolveDateB).toBe('function');
    });

    // Date B responds first
    await act(async () => {
      resolveDateB([
        {
          id: 'task-b',
          user_id: mockUserId,
          plan_date: dateB,
          title: 'Date B Target Task',
          priority: 'medium',
          is_completed: false,
          estimated_duration_minutes: 30,
          sort_order: 1,
          created_at: '2026-12-02T00:00:00Z',
          updated_at: '2026-12-02T00:00:00Z',
        },
      ]);
    });

    await waitFor(() => {
      expect(screen.getByText('Date B Target Task')).toBeInTheDocument();
    });

    // Now Date A's slow request resolves late
    await act(async () => {
      resolveDateA([
        {
          id: 'task-a',
          user_id: mockUserId,
          plan_date: dateA,
          title: 'Stale Date A Task',
          priority: 'low',
          is_completed: false,
          estimated_duration_minutes: 15,
          sort_order: 1,
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
        },
      ]);
    });

    // Must still display Date B's task and NOT overwrite with Date A!
    expect(screen.getByText('Date B Target Task')).toBeInTheDocument();
    expect(screen.queryByText('Stale Date A Task')).toBeNull();
  });

  // ----------------------------------------------------------------------------
  // 4. Errors handled distinctly from empty state (never shows "No tasks planned")
  // ----------------------------------------------------------------------------
  it('renders QueryErrorState with Retry button instead of empty state when query fails', async () => {
    vi.spyOn(api, 'generateRecurringOccurrences').mockResolvedValue([]);
    vi.spyOn(api, 'getCategories').mockResolvedValue([]);
    vi.spyOn(api, 'getTasksForDate').mockRejectedValue(new Error('Network offline'));
    vi.spyOn(api, 'getDailyPlan').mockRejectedValue(new Error('Network offline'));

    // Suppress retry delay in test
    queryClient.setDefaultOptions({ queries: { retry: 0 } });

    renderWithProviders(<PlannerPage />, [`/app/planner?date=${todayStr}`]);

    await waitFor(() => {
      expect(screen.getByText(new RegExp(`Could not load plan for ${todayStr}`, 'i'))).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    });

    expect(screen.queryByText(/No tasks planned/i)).toBeNull();
    expect(screen.queryByText(/Your day is still open/i)).toBeNull();

    // Restore default retry option
    queryClient.setDefaultOptions({ queries: { retry: 1 } });
  });

  // ----------------------------------------------------------------------------
  // 5. Cross-page cache consistency across Dashboard, My Day, and Planner
  // ----------------------------------------------------------------------------
  it('keeps task counts and finalized plan status synchronized across Dashboard, My Day, and Planner', async () => {
    const tasks: Task[] = [
      {
        id: 'sync-task-1',
        user_id: mockUserId,
        plan_date: todayStr,
        title: 'Synchronized Core Task',
        priority: 'high',
        is_completed: true,
        estimated_duration_minutes: 30,
        sort_order: 1,
        created_at: '2026-12-02T00:00:00Z',
        updated_at: '2026-12-02T00:00:00Z',
      },
    ];
    const finalizedPlan: DailyPlan = {
      id: 'sync-plan-1',
      user_id: mockUserId,
      plan_date: todayStr,
      is_finalized: true,
      finalized_at: '2026-12-02T07:00:00Z',
      created_at: '2026-12-02T00:00:00Z',
      updated_at: '2026-12-02T07:00:00Z',
    };

    // Hydrate shared cache directly (simulating initial load)
    queryClient.setQueryData(workspaceKeys.tasksForDate(mockUserId, todayStr), tasks);
    queryClient.setQueryData(workspaceKeys.allTasks(mockUserId), tasks);
    queryClient.setQueryData(workspaceKeys.dailyPlan(mockUserId, todayStr), finalizedPlan);
    queryClient.setQueryData(workspaceKeys.categories(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.studySessions(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.platforms(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.platformActivities(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.habits(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.habitEntries(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.projects(mockUserId), []);
    queryClient.setQueryData(workspaceKeys.goals(mockUserId), []);

    vi.spyOn(api, 'generateRecurringOccurrences').mockResolvedValue([]);
    vi.spyOn(api, 'getTasksForDate').mockResolvedValue(tasks);
    vi.spyOn(api, 'getDailyPlan').mockResolvedValue(finalizedPlan);

    const MultiRouteShell: React.FC = () => {
      const navigate = useNavigate();
      return (
        <div>
          <button onClick={() => navigate('/app/dashboard')}>Nav Dashboard</button>
          <button onClick={() => navigate('/app/today')}>Nav Today</button>
          <button onClick={() => navigate('/app/planner')}>Nav Planner</button>
          <Routes>
            <Route path="/app/dashboard" element={<DashboardPage />} />
            <Route path="/app/today" element={<TodayPage />} />
            <Route path="/app/planner" element={<PlannerPage />} />
          </Routes>
        </div>
      );
    };

    renderWithProviders(<MultiRouteShell />, ['/app/dashboard']);

    // Dashboard sees task & finalized status synchronously
    expect(screen.getByText("Today's Plan Finalized")).toBeInTheDocument();
    expect(screen.getByText('Synchronized Core Task')).toBeInTheDocument();

    // Navigate to My Day -> instant consistent state, zero empty flash
    fireEvent.click(screen.getByText('Nav Today'));
    expect(screen.getByText('Plan Ready')).toBeInTheDocument();
    expect(screen.getByText('Synchronized Core Task')).toBeInTheDocument();
    expect(screen.queryByText(/Your day is open/i)).toBeNull();

    // Navigate to Planner -> instant consistent state, zero empty flash
    fireEvent.click(screen.getByText('Nav Planner'));
    expect(screen.getByText('Daily Plan: 1/1 Completed')).toBeInTheDocument();
    expect(screen.getByText('Synchronized Core Task')).toBeInTheDocument();
    expect(screen.queryByText(/No tasks planned/i)).toBeNull();
  });

  // ----------------------------------------------------------------------------
  // 6. Obsidian Book-Opening Initial Loading Experience
  // ----------------------------------------------------------------------------
  it('renders ELARIS obsidian book loader with tagline and completes sequence once ready', () => {
    vi.useFakeTimers();

    // Ensure rAF advances under fake timers
    const originalRaf = window.requestAnimationFrame;
    const originalCancelRaf = window.cancelAnimationFrame;
    window.requestAnimationFrame = (cb: FrameRequestCallback) =>
      window.setTimeout(() => cb(performance.now()), 16);
    window.cancelAnimationFrame = (id: number) => window.clearTimeout(id);

    const onComplete = vi.fn();

    const { rerender, unmount } = render(
      <BookLoadingExperience isReady={false} onComplete={onComplete} />
    );

    const loader = screen.getByTestId('elaris-book-loader');
    expect(loader).toHaveAttribute('data-phase', 'loading');
    expect(screen.getAllByText('ELARIS').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Make today count.').length).toBeGreaterThanOrEqual(1);
    expect(onComplete).not.toHaveBeenCalled();

    // Once app initialization is complete -> opens -> enters -> reveals app
    rerender(<BookLoadingExperience isReady={true} onComplete={onComplete} />);

    act(() => {
      vi.advanceTimersByTime(60);
    });
    expect(screen.getByTestId('elaris-book-loader')).toHaveAttribute('data-phase', 'opening');

    act(() => {
      vi.advanceTimersByTime(1050);
    });
    expect(screen.getByTestId('elaris-book-loader')).toHaveAttribute('data-phase', 'entering');

    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);

    unmount();
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCancelRaf;
  });

  it('respects prefers-reduced-motion accessibility preference for quick gentle reveal', () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const onComplete = vi.fn();
    render(<BookLoadingExperience isReady={true} onComplete={onComplete} />);

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    window.matchMedia = originalMatchMedia;
  });

  it('does not replay BookLoadingExperience during internal navigation between Dashboard, Today, and Planner', async () => {
    const tasks: Task[] = [
      {
        id: 'nav-task-1',
        user_id: mockUserId,
        plan_date: todayStr,
        title: 'Keep Shell Mounted Task',
        priority: 'medium',
        is_completed: false,
        estimated_duration_minutes: 30,
        sort_order: 1,
        created_at: '2026-12-02T00:00:00Z',
        updated_at: '2026-12-02T00:00:00Z',
      },
    ];

    vi.spyOn(api, 'generateRecurringOccurrences').mockResolvedValue([]);
    vi.spyOn(api, 'getTasksForDate').mockResolvedValue(tasks);
    vi.spyOn(api, 'getAllTasks').mockResolvedValue(tasks);
    vi.spyOn(api, 'getDailyPlan').mockResolvedValue(null);
    vi.spyOn(api, 'getCategories').mockResolvedValue([]);
    vi.spyOn(api, 'getStudySessions').mockResolvedValue([]);
    vi.spyOn(api, 'getPlatforms').mockResolvedValue([]);
    vi.spyOn(api, 'getPlatformActivities').mockResolvedValue([]);
    vi.spyOn(api, 'getHabits').mockResolvedValue([]);
    vi.spyOn(api, 'getHabitEntries').mockResolvedValue([]);
    vi.spyOn(api, 'getProjects').mockResolvedValue([]);
    vi.spyOn(api, 'getGoals').mockResolvedValue([]);
    vi.spyOn(api, 'getNotifications').mockResolvedValue([]);
    vi.spyOn(api, 'getStreaks').mockResolvedValue({} as never);

    // Mock reduced motion so initial intro completes immediately
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { App } = await import('@/App');
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </QueryClientProvider>
    );

    // Wait for initial intro to complete and reveal Dashboard
    await waitFor(() => {
      expect(screen.queryByTestId('elaris-book-loader')).toBeNull();
      expect(screen.getByText('Keep Shell Mounted Task')).toBeInTheDocument();
    });

    // Navigate via sidebar / UI links between Dashboard -> My Day -> Planner -> Dashboard
    fireEvent.click(screen.getByText('Open My Day'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'My Day' })).toBeInTheDocument();
    });
    expect(screen.queryByTestId('elaris-book-loader')).toBeNull();
    expect(screen.getByText('Keep Shell Mounted Task')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Detailed Planner'));
    await waitFor(() => {
      expect(screen.getByText(/Daily Plan: 0\/1 Completed/i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId('elaris-book-loader')).toBeNull();
    expect(screen.getByText('Keep Shell Mounted Task')).toBeInTheDocument();

    window.matchMedia = originalMatchMedia;
  }, 15000);
});
