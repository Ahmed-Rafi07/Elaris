import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from '@/lib/storage';

describe('LifeSync Task Management & Daily Planning Logic', () => {
  const testUserId = 'test-user-001';

  beforeEach(() => {
    localStorage.clear();
  });

  it('creates, reads, and updates a task', () => {
    const task = localStore.createTask({
      user_id: testUserId,
      plan_date: '2026-10-25',
      title: 'Design distributed consensus algorithm',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 60,
      sort_order: 1,
    });

    expect(task.id).toBeDefined();
    expect(task.title).toBe('Design distributed consensus algorithm');

    // Read tasks for date
    const dayTasks = localStore.getTasksForDate(testUserId, '2026-10-25');
    expect(dayTasks.length).toBe(1);
    expect(dayTasks[0].id).toBe(task.id);

    // Edit task
    const updated = localStore.updateTask(task.id, { title: 'Design Raft protocol' });
    expect(updated?.title).toBe('Design Raft protocol');
  });

  it('completes and reopens a task', () => {
    const task = localStore.createTask({
      user_id: testUserId,
      plan_date: '2026-10-25',
      title: 'Solve LeetCode Hard',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 45,
      sort_order: 1,
    });

    // Complete
    const completed = localStore.updateTask(task.id, { is_completed: true });
    expect(completed?.is_completed).toBe(true);
    expect(completed?.completed_at).toBeDefined();

    // Reopen
    const reopened = localStore.updateTask(task.id, { is_completed: false });
    expect(reopened?.is_completed).toBe(false);
    expect(reopened?.completed_at).toBeUndefined();
  });

  it('reschedules a task to tomorrow', () => {
    const task = localStore.createTask({
      user_id: testUserId,
      plan_date: '2026-10-25',
      title: 'Review PR #42',
      priority: 'medium',
      is_completed: false,
      estimated_duration_minutes: 30,
      sort_order: 1,
    });

    const rescheduled = localStore.updateTask(task.id, {
      plan_date: '2026-10-26',
      rescheduled_from: '2026-10-25',
    });

    expect(rescheduled?.plan_date).toBe('2026-10-26');
    expect(rescheduled?.rescheduled_from).toBe('2026-10-25');

    // Should no longer appear in previous date
    const prevDateTasks = localStore.getTasksForDate(testUserId, '2026-10-25');
    expect(prevDateTasks.length).toBe(0);

    // Should appear in new date
    const newDateTasks = localStore.getTasksForDate(testUserId, '2026-10-26');
    expect(newDateTasks.length).toBe(1);
  });

  it('copies tasks from yesterday to today without mutating historical records', () => {
    // Create completed task on yesterday
    const yesterdayTask = localStore.createTask({
      user_id: testUserId,
      plan_date: '2026-10-24',
      title: 'Morning Deep Work',
      priority: 'high',
      is_completed: true,
      estimated_duration_minutes: 90,
      sort_order: 1,
    });

    // Copy to today
    const copied = localStore.copyTasksFromDate(testUserId, '2026-10-24', '2026-10-25');
    expect(copied.length).toBe(1);
    expect(copied[0].id).not.toBe(yesterdayTask.id);
    expect(copied[0].plan_date).toBe('2026-10-25');
    expect(copied[0].is_completed).toBe(false); // copied instance starts incomplete

    // Yesterday's task remains unchanged
    const yesterdayTasks = localStore.getTasksForDate(testUserId, '2026-10-24');
    expect(yesterdayTasks.length).toBe(1);
    expect(yesterdayTasks[0].is_completed).toBe(true);
  });

  it('moves unfinished tasks explicitly', () => {
    localStore.createTask({
      user_id: testUserId,
      plan_date: '2026-10-24',
      title: 'Done Task',
      priority: 'medium',
      is_completed: true,
      estimated_duration_minutes: 30,
      sort_order: 1,
    });

    localStore.createTask({
      user_id: testUserId,
      plan_date: '2026-10-24',
      title: 'Unfinished Task',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 45,
      sort_order: 2,
    });

    const moved = localStore.moveUnfinishedTasks(testUserId, '2026-10-24', '2026-10-25');
    expect(moved.length).toBe(1);
    expect(moved[0].title).toBe('Unfinished Task');
    expect(moved[0].plan_date).toBe('2026-10-25');

    // Completed task should still be on 2026-10-24
    const remainingYesterday = localStore.getTasksForDate(testUserId, '2026-10-24');
    expect(remainingYesterday.length).toBe(1);
    expect(remainingYesterday[0].title).toBe('Done Task');
  });

  it('manages daily plan finalization separately from task completion', () => {
    // Starts unfinalized
    expect(localStore.getDailyPlan(testUserId, '2026-10-25')).toBeNull();

    // Finalize
    const finalized = localStore.finalizeDailyPlan(testUserId, '2026-10-25', 'Focus on storage layer');
    expect(finalized.is_finalized).toBe(true);
    expect(finalized.finalized_at).toBeDefined();

    // Reopen
    const reopened = localStore.reopenDailyPlan(testUserId, '2026-10-25');
    expect(reopened.is_finalized).toBe(false);
  });
});
