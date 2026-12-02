import { describe, it, expect, beforeEach } from 'vitest';
import { localStore, deleteUserAccount } from '@/lib/storage';

describe('Multi-User SaaS Data Isolation & Sovereignty', () => {
  const userA = 'user-tenant-alpha-001';
  const userB = 'user-tenant-beta-002';

  beforeEach(() => {
    localStorage.clear();
  });

  it('strictly isolates tasks between two distinct users', () => {
    // User A creates task
    const taskA = localStore.createTask({
      user_id: userA,
      title: 'Secret Alpha Strategy Document',
      plan_date: '2026-11-10',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 45,
      sort_order: 1,
    });

    // User B creates task
    const taskB = localStore.createTask({
      user_id: userB,
      title: 'Beta Customer Discovery Call',
      plan_date: '2026-11-10',
      priority: 'medium',
      is_completed: false,
      estimated_duration_minutes: 30,
      sort_order: 1,
    });

    // Verify User A only sees their own task
    const tasksA = localStore.getTasksForDate(userA, '2026-11-10');
    expect(tasksA.length).toBe(1);
    expect(tasksA[0].id).toBe(taskA.id);
    expect(tasksA[0].title).toBe('Secret Alpha Strategy Document');

    // Verify User B only sees their own task
    const tasksB = localStore.getTasksForDate(userB, '2026-11-10');
    expect(tasksB.length).toBe(1);
    expect(tasksB[0].id).toBe(taskB.id);
    expect(tasksB[0].title).toBe('Beta Customer Discovery Call');

    // Cross-check: User A's ID never yields User B's task
    const allTasksA = localStore.getAllTasks(userA);
    expect(allTasksA.some(t => t.id === taskB.id)).toBe(false);

    const allTasksB = localStore.getAllTasks(userB);
    expect(allTasksB.some(t => t.id === taskA.id)).toBe(false);
  });

  it('isolates user profiles and prevents cross-user overwrites', () => {
    localStore.saveProfile({
      id: userA,
      email: 'alpha@example.com',
      display_name: 'Alpha Founder',
      timezone: 'America/New_York',
      week_start_day: 1,
      daily_planning_reminder_time: '08:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    localStore.saveProfile({
      id: userB,
      email: 'beta@example.com',
      display_name: 'Beta Engineer',
      timezone: 'Europe/London',
      week_start_day: 0,
      daily_planning_reminder_time: '07:30:00',
      evening_review_reminder_time: '20:30:00',
      onboarding_completed: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const profileA = localStore.getProfile(userA);
    const profileB = localStore.getProfile(userB);

    expect(profileA?.display_name).toBe('Alpha Founder');
    expect(profileA?.timezone).toBe('America/New_York');

    expect(profileB?.display_name).toBe('Beta Engineer');
    expect(profileB?.timezone).toBe('Europe/London');
  });

  it('isolates coding activities, focus sessions, and streak tracks', () => {
    // User A logs coding activity & focus session
    localStore.createPlatformActivity({
      user_id: userA,
      platform_id: 'leetcode',
      entry_date: '2026-11-10',
      metric_name: 'problems_solved',
      metric_value: 3,
      is_verified: true,
      notes: 'Trapping Rain Water and LRU Cache',
    });

    localStore.createFocusSession({
      user_id: userA,
      duration_minutes: 50,
      target_minutes: 50,
      session_type: 'pomodoro',
      completed: true,
      notes: 'Deep work sprint',
    });

    // User B logs coding activity & focus session
    localStore.createPlatformActivity({
      user_id: userB,
      platform_id: 'github',
      entry_date: '2026-11-10',
      metric_name: 'commits_pushed',
      metric_value: 5,
      is_verified: true,
      notes: 'PR #102 merge',
    });

    localStore.createFocusSession({
      user_id: userB,
      duration_minutes: 25,
      target_minutes: 25,
      session_type: 'custom',
      completed: true,
      notes: 'Documentation review',
    });

    // Assert User A sees only A's data
    const activitiesA = localStore.getPlatformActivities(userA);
    expect(activitiesA.length).toBe(1);
    expect(activitiesA[0].notes).toBe('Trapping Rain Water and LRU Cache');

    const focusA = localStore.getFocusSessions(userA);
    expect(focusA.length).toBe(1);
    expect(focusA[0].duration_minutes).toBe(50);

    // Assert User B sees only B's data
    const activitiesB = localStore.getPlatformActivities(userB);
    expect(activitiesB.length).toBe(1);
    expect(activitiesB[0].notes).toBe('PR #102 merge');

    const focusB = localStore.getFocusSessions(userB);
    expect(focusB.length).toBe(1);
    expect(focusB[0].duration_minutes).toBe(25);
  });

  it('safely deletes User A account without affecting User B records', () => {
    // Seed data for both users
    localStore.createTask({
      user_id: userA,
      title: 'Task A to be purged',
      plan_date: '2026-11-10',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 30,
      sort_order: 1,
    });

    localStore.createTask({
      user_id: userB,
      title: 'Task B must survive',
      plan_date: '2026-11-10',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 30,
      sort_order: 1,
    });

    localStore.awardXp(userA, 100, 'task_completed', 'task-a', 'Task A completed');
    localStore.awardXp(userB, 250, 'coding_logged', 'code-b', 'Solved Hard Problem');

    // Purge User A
    deleteUserAccount(userA);

    // Verify User A data is purged
    expect(localStore.getAllTasks(userA).length).toBe(0);
    expect(localStore.getXpTotal(userA)).toBe(0);
    expect(localStore.getProfile(userA)).toBeNull();

    // Verify User B data is completely untouched
    const userBTasks = localStore.getAllTasks(userB);
    expect(userBTasks.length).toBe(1);
    expect(userBTasks[0].title).toBe('Task B must survive');
    expect(localStore.getXpTotal(userB)).toBe(250);
  });
});
