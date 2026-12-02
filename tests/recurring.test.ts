import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from '@/lib/storage';

describe('LifeSync Recurring Tasks Engine', () => {
  const testUserId = 'test-user-recurring-001';

  beforeEach(() => {
    localStorage.clear();
  });

  it('creates and retrieves active recurring task rules', () => {
    const rule = localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Review System Architecture Paper',
      frequency: 'daily',
      priority: 'high',
      is_active: true,
      estimated_duration_minutes: 45,
    });

    expect(rule.id).toBeDefined();
    expect(rule.title).toBe('Review System Architecture Paper');

    const rules = localStore.getRecurringRules(testUserId);
    expect(rules.length).toBe(1);
    expect(rules[0].id).toBe(rule.id);
  });

  it('generates daily task instances accurately on a target date', () => {
    const rule = localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Morning Code Review',
      frequency: 'daily',
      priority: 'high',
      is_active: true,
      target_unit: 'prs',
      target_value: 3,
    });

    const targetDate = '2026-10-26';
    const generated = localStore.generateRecurringOccurrences(testUserId, targetDate);

    expect(generated.length).toBe(1);
    expect(generated[0].title).toBe('Morning Code Review');
    expect(generated[0].plan_date).toBe(targetDate);
    expect(generated[0].recurring_rule_id).toBe(rule.id);
    expect(generated[0].is_completed).toBe(false);

    // Verify task exists in daily plan
    const dayTasks = localStore.getTasksForDate(testUserId, targetDate);
    expect(dayTasks.some((t) => t.id === generated[0].id)).toBe(true);
  });

  it('prevents duplicate task generation for the same recurring rule on the same date', () => {
    localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Solve Daily LeetCode Challenge',
      frequency: 'daily',
      priority: 'high',
      is_active: true,
    });

    const targetDate = '2026-10-26';

    // First generation
    const firstRun = localStore.generateRecurringOccurrences(testUserId, targetDate);
    expect(firstRun.length).toBe(1);

    // Second generation on same date should produce 0 duplicates
    const secondRun = localStore.generateRecurringOccurrences(testUserId, targetDate);
    expect(secondRun.length).toBe(0);

    // Total tasks for that date should still be 1
    const tasks = localStore.getTasksForDate(testUserId, targetDate);
    expect(tasks.filter((t) => t.title === 'Solve Daily LeetCode Challenge').length).toBe(1);
  });

  it('generates weekday occurrences only on Monday through Friday', () => {
    localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Standup Sync & Backlog Triage',
      frequency: 'weekdays',
      priority: 'medium',
      is_active: true,
    });

    // 2026-10-26 is Monday (Day 1)
    const mondayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-10-26');
    expect(mondayTasks.length).toBe(1);
    expect(mondayTasks[0].title).toBe('Standup Sync & Backlog Triage');

    // 2026-10-25 is Sunday (Day 0)
    const sundayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-10-25');
    expect(sundayTasks.length).toBe(0);

    // 2026-10-31 is Saturday (Day 6)
    const saturdayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-10-31');
    expect(saturdayTasks.length).toBe(0);
  });

  it('generates weekly occurrences matching specific days of week', () => {
    // Weekly rule for Wednesday (3) and Friday (5)
    localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Distributed Systems Deep Dive',
      frequency: 'weekly',
      days_of_week: [3, 5],
      priority: 'high',
      is_active: true,
    });

    // 2026-10-28 is Wednesday
    const wednesdayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-10-28');
    expect(wednesdayTasks.length).toBe(1);

    // 2026-10-29 is Thursday (not configured)
    const thursdayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-10-29');
    expect(thursdayTasks.length).toBe(0);

    // 2026-10-30 is Friday
    const fridayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-10-30');
    expect(fridayTasks.length).toBe(1);
  });

  it('guarantees each occurrence has an isolated completion state', () => {
    const rule = localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Database Index Maintenance',
      frequency: 'daily',
      priority: 'medium',
      is_active: true,
    });

    // Generate for Day 1
    const [day1Task] = localStore.generateRecurringOccurrences(testUserId, '2026-10-26');
    // Generate for Day 2
    const [day2Task] = localStore.generateRecurringOccurrences(testUserId, '2026-10-27');

    expect(day1Task.id).not.toBe(day2Task.id);
    expect(day1Task.recurring_rule_id).toBe(rule.id);
    expect(day2Task.recurring_rule_id).toBe(rule.id);

    // Complete Day 1's occurrence
    localStore.updateTask(day1Task.id, { is_completed: true });

    // Verify Day 1 is completed, but Day 2 remains incomplete
    const d1Tasks = localStore.getTasksForDate(testUserId, '2026-10-26');
    const d2Tasks = localStore.getTasksForDate(testUserId, '2026-10-27');

    expect(d1Tasks.find((t) => t.id === day1Task.id)?.is_completed).toBe(true);
    expect(d2Tasks.find((t) => t.id === day2Task.id)?.is_completed).toBe(false);
  });

  it('deletes recurring rule without removing previously generated historical task occurrences', () => {
    const rule = localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Temporary Weekly Audit',
      frequency: 'daily',
      priority: 'low',
      is_active: true,
    });

    const [task] = localStore.generateRecurringOccurrences(testUserId, '2026-10-26');
    expect(task).toBeDefined();

    // Delete the rule
    localStore.deleteRecurringRule(rule.id);
    const activeRules = localStore.getRecurringRules(testUserId);
    expect(activeRules.some((r) => r.id === rule.id)).toBe(false);

    // Historical task remains preserved in database
    const dayTasks = localStore.getTasksForDate(testUserId, '2026-10-26');
    expect(dayTasks.some((t) => t.id === task.id)).toBe(true);
  });

  it('generates monthly recurring occurrences strictly on the 1st of the month', () => {
    localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Monthly Ledger Reconciliation & Goals Review',
      frequency: 'monthly',
      priority: 'high',
      is_active: true,
    });

    // 2026-11-01 is 1st of the month
    const firstOfMonthTasks = localStore.generateRecurringOccurrences(testUserId, '2026-11-01');
    expect(firstOfMonthTasks.length).toBe(1);
    expect(firstOfMonthTasks[0].title).toBe('Monthly Ledger Reconciliation & Goals Review');

    // 2026-11-18 is NOT 1st of the month
    const midMonthTasks = localStore.generateRecurringOccurrences(testUserId, '2026-11-18');
    expect(midMonthTasks.length).toBe(0);
  });

  it('generates custom frequency occurrences strictly on specified days of week', () => {
    // Custom rule for Sunday (0) and Tuesday (2)
    localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Bi-Weekly Backup & Snapshot Verification',
      frequency: 'custom',
      days_of_week: [0, 2],
      priority: 'medium',
      is_active: true,
    });

    // 2026-11-17 is Tuesday (Day 2) -> should match
    const tuesdayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-11-17');
    expect(tuesdayTasks.some((t) => t.title === 'Bi-Weekly Backup & Snapshot Verification')).toBe(true);

    // 2026-11-18 is Wednesday (Day 3) -> should not match
    const wednesdayTasks = localStore.generateRecurringOccurrences(testUserId, '2026-11-18');
    expect(wednesdayTasks.some((t) => t.title === 'Bi-Weekly Backup & Snapshot Verification')).toBe(false);
  });

  it('guarantees timezone-safe date parsing on November 18, 2026', () => {
    localStore.createRecurringRule({
      user_id: testUserId,
      title: 'Daily Recurring Test',
      frequency: 'daily',
      scheduled_time: '09:00',
      estimated_duration_minutes: 30,
      priority: 'medium',
      is_active: true,
    });

    // Target date from user problem report: 2026-11-18
    const generated = localStore.generateRecurringOccurrences(testUserId, '2026-11-18');
    expect(generated.length).toBe(1);
    expect(generated[0].title).toBe('Daily Recurring Test');
    expect(generated[0].plan_date).toBe('2026-11-18');
    expect(generated[0].scheduled_time).toBe('09:00');
    expect(generated[0].estimated_duration_minutes).toBe(30);
  });
});
