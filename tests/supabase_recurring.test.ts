import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RecurringTaskRule, Task } from '@/types';

// In-memory mock database tables
let mockRecurringRules: RecurringTaskRule[] = [];
let mockTasks: Task[] = [];
let simulateUniqueViolation = false;

// Mock supabase client
vi.mock('@/lib/supabase', () => {
  const createQueryBuilder = (tableName: string) => {
    let filters: Array<{ column: string; value: unknown; op: 'eq' | 'in' }> = [];

    const builder: any = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        filters.push({ column: col, value: val, op: 'eq' });
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        filters.push({ column: col, value: vals, op: 'in' });
        return builder;
      },
      order: () => builder,
      insert: (rows: any[]) => {
        return {
          select: async () => {
            if (simulateUniqueViolation) {
              // Simulate another transaction just committed
              rows.forEach((r, idx) => {
                mockTasks.push({
                  ...r,
                  id: `task-race-winner-${idx}`,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                });
              });
              return {
                data: null,
                error: { code: '23505', message: 'duplicate key value violates unique constraint' },
              };
            }
            const inserted = rows.map((r, idx) => ({
              ...r,
              id: `task-mock-${Date.now()}-${idx}-${Math.random()}`,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }));
            if (tableName === 'tasks') {
              mockTasks.push(...inserted);
            }
            return { data: inserted, error: null };
          },
        };
      },
      then: (resolve: any) => {
        let results: any[] = tableName === 'recurring_task_rules' ? [...mockRecurringRules] : [...mockTasks];
        for (const f of filters) {
          if (f.op === 'eq') {
            results = results.filter((r) => r[f.column] === f.value);
          } else if (f.op === 'in') {
            const set = new Set(f.value as any[]);
            results = results.filter((r) => set.has(r[f.column]));
          }
        }
        return resolve({ data: results, error: null });
      },
    };
    return builder;
  };

  const mockSupabase = {
    from: (table: string) => createQueryBuilder(table),
  };

  return {
    supabase: mockSupabase,
    isSupabaseConfigured: true,
  };
});

// Import api AFTER mocking supabase
import { api } from '@/services/api';

describe('Supabase Recurring Task Generation & Concurrency Safety', () => {
  const userId = 'user-supabase-rec-001';
  const otherUserId = 'user-supabase-rec-002';

  beforeEach(() => {
    mockRecurringRules = [];
    mockTasks = [];
    simulateUniqueViolation = false;
  });

  it('generates Supabase tasks for active daily rules on target date (e.g. 2026-11-18)', async () => {
    const dailyRule: RecurringTaskRule = {
      id: 'rule-daily-101',
      user_id: userId,
      title: 'Daily Recurring Test',
      priority: 'medium',
      frequency: 'daily',
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      scheduled_time: '09:00',
      estimated_duration_minutes: 30,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockRecurringRules.push(dailyRule);

    // Call generateRecurringOccurrences for 2026-11-18
    const generated = await api.generateRecurringOccurrences(userId, '2026-11-18');

    expect(generated.length).toBe(1);
    expect(generated[0].title).toBe('Daily Recurring Test');
    expect(generated[0].plan_date).toBe('2026-11-18');
    expect(generated[0].recurring_rule_id).toBe('rule-daily-101');
    expect(generated[0].scheduled_time).toBe('09:00:00');
    expect(generated[0].estimated_duration_minutes).toBe(30);

    // Verify task exists in Supabase tasks table
    expect(mockTasks.length).toBe(1);
    expect(mockTasks[0].recurring_rule_id).toBe('rule-daily-101');
  });

  it('prevents duplicate task generation when navigating to the same date multiple times', async () => {
    mockRecurringRules.push({
      id: 'rule-daily-102',
      user_id: userId,
      title: 'Daily Standup Sync',
      priority: 'high',
      frequency: 'daily',
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // First navigation
    const firstRun = await api.generateRecurringOccurrences(userId, '2026-11-18');
    expect(firstRun.length).toBe(1);
    expect(mockTasks.length).toBe(1);

    // Second navigation / refresh on the same date
    const secondRun = await api.generateRecurringOccurrences(userId, '2026-11-18');
    expect(secondRun.length).toBe(0);

    // Total tasks in database remains 1
    expect(mockTasks.filter((t) => t.user_id === userId && t.plan_date === '2026-11-18').length).toBe(1);
  });

  it('matches all frequency types accurately in Supabase mode', async () => {
    // 2026-11-18 is Wednesday (Day 3)
    mockRecurringRules.push(
      {
        id: 'rule-daily',
        user_id: userId,
        title: 'Daily Morning Warmup',
        frequency: 'daily',
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'low',
      },
      {
        id: 'rule-weekdays',
        user_id: userId,
        title: 'Weekday Code Reviews',
        frequency: 'weekdays',
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'medium',
      },
      {
        id: 'rule-weekly-match',
        user_id: userId,
        title: 'Wednesday Architecture Sync',
        frequency: 'weekly',
        days_of_week: [3], // Wednesday
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'high',
      },
      {
        id: 'rule-weekly-no-match',
        user_id: userId,
        title: 'Friday Deployment Prep',
        frequency: 'weekly',
        days_of_week: [5], // Friday
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'high',
      },
      {
        id: 'rule-monthly',
        user_id: userId,
        title: 'Monthly Budgeting',
        frequency: 'monthly',
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'low',
      }
    );

    const generated = await api.generateRecurringOccurrences(userId, '2026-11-18');
    const titles = generated.map((t) => t.title);

    expect(titles).toContain('Daily Morning Warmup');
    expect(titles).toContain('Weekday Code Reviews');
    expect(titles).toContain('Wednesday Architecture Sync');
    expect(titles).not.toContain('Friday Deployment Prep');
    expect(titles).not.toContain('Monthly Budgeting');
  });

  it('enforces strict multi-user isolation in Supabase recurring generation', async () => {
    mockRecurringRules.push(
      {
        id: 'rule-user-1',
        user_id: userId,
        title: 'User 1 Private Task',
        frequency: 'daily',
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'medium',
      },
      {
        id: 'rule-user-2',
        user_id: otherUserId,
        title: 'User 2 Secret Task',
        frequency: 'daily',
        is_active: true,
        created_at: '',
        updated_at: '',
        priority: 'high',
      }
    );

    const user1Generated = await api.generateRecurringOccurrences(userId, '2026-11-18');
    expect(user1Generated.length).toBe(1);
    expect(user1Generated[0].title).toBe('User 1 Private Task');
    expect(user1Generated[0].user_id).toBe(userId);

    const user2Generated = await api.generateRecurringOccurrences(otherUserId, '2026-11-18');
    expect(user2Generated.length).toBe(1);
    expect(user2Generated[0].title).toBe('User 2 Secret Task');
    expect(user2Generated[0].user_id).toBe(otherUserId);
  });

  it('handles unique constraint violation gracefully when concurrent requests race', async () => {
    const rule: RecurringTaskRule = {
      id: 'rule-concurrent-1',
      user_id: userId,
      title: 'Concurrent Race Test',
      frequency: 'daily',
      is_active: true,
      created_at: '',
      updated_at: '',
      priority: 'medium',
    };
    mockRecurringRules.push(rule);

    // Simulate database returning unique violation 23505 on insert attempt
    simulateUniqueViolation = true;

    // The method should catch 23505 and query existing tasks rather than crashing
    const result = await api.generateRecurringOccurrences(userId, '2026-11-18');
    expect(result).toBeDefined();
    expect(result.some((t) => t.recurring_rule_id === 'rule-concurrent-1')).toBe(true);
  });
});
