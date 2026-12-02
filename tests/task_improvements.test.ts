import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from '@/lib/storage';

describe('Task Management Improvements (LifeSync 2.0)', () => {
  const userId = 'test-task-improvements-user';

  beforeEach(() => {
    localStorage.clear();
  });

  it('accepts arbitrary manual keyboard minutes input without 5-minute constraints', () => {
    // Arbitrary minutes testing: 23, 37, 73, 117
    const arbitraryDurations = [10, 15, 23, 37, 75, 117];

    arbitraryDurations.forEach((duration, idx) => {
      const task = localStore.createTask({
        user_id: userId,
        plan_date: '2026-11-10',
        title: `Arbitrary duration test ${duration}m`,
        priority: 'medium',
        is_completed: false,
        estimated_duration_minutes: duration,
        sort_order: idx + 1,
      });

      expect(task.estimated_duration_minutes).toBe(duration);

      const retrieved = localStore.getTasksForDate(userId, '2026-11-10').find(t => t.id === task.id);
      expect(retrieved?.estimated_duration_minutes).toBe(duration);
    });
  });

  it('creates custom category inline and assigns it to task', () => {
    // Initial categories (default)
    const initialCategories = localStore.getCategories(userId);
    expect(initialCategories.length).toBeGreaterThan(0);

    // User creates custom category inline
    const customCategory = localStore.createCategory({
      user_id: userId,
      name: 'Distributed Systems Research',
      color: '#E8CFA5',
      icon: 'Cpu',
    });

    expect(customCategory.id).toBeDefined();
    expect(customCategory.name).toBe('Distributed Systems Research');

    // Retrieve categories and ensure it is included
    const updatedCategories = localStore.getCategories(userId);
    expect(updatedCategories.some(c => c.id === customCategory.id)).toBe(true);

    // Create a task using this custom category
    const task = localStore.createTask({
      user_id: userId,
      plan_date: '2026-11-10',
      title: 'Analyze Paxos vs Raft consensus tradeoffs',
      priority: 'high',
      category_id: customCategory.id,
      is_completed: false,
      estimated_duration_minutes: 45,
      sort_order: 1,
    });

    expect(task.category_id).toBe(customCategory.id);
  });

  it('handles task completion and instant undo operation cleanly', () => {
    const task = localStore.createTask({
      user_id: userId,
      plan_date: '2026-11-10',
      title: 'Deploy Production Hotfix',
      priority: 'high',
      is_completed: false,
      estimated_duration_minutes: 20,
      sort_order: 1,
    });

    // 1. User clicks Done
    const completedTask = localStore.updateTask(task.id, {
      is_completed: true,
      completed_at: new Date().toISOString(),
    });

    expect(completedTask?.is_completed).toBe(true);
    expect(completedTask?.completed_at).toBeDefined();

    // 2. User clicks "Undo Completion" on celebration toast/modal
    const revertedTask = localStore.updateTask(task.id, {
      is_completed: false,
      completed_at: undefined,
    });

    expect(revertedTask?.is_completed).toBe(false);
    expect(revertedTask?.completed_at).toBeUndefined();

    // Verify stored state in storage
    const storedTask = localStore.getTasksForDate(userId, '2026-11-10')[0];
    expect(storedTask.is_completed).toBe(false);
  });
});

