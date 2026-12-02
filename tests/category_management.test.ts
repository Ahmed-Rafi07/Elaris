import { describe, it, expect, beforeEach, vi } from 'vitest';
import { localStore } from '@/lib/storage';
import { api } from '@/services/api';

// Mock supabase client to test persistence logic deterministically in isolated local mode
vi.mock('@/lib/supabase', () => ({
  supabase: null,
  isSupabaseConfigured: false,
}));

describe('Category Management, Archival & Task Preservation', () => {
  const userId = 'user-cat-test-001';
  const otherUserId = 'user-cat-test-002';

  beforeEach(() => {
    localStorage.clear();
  });

  it('retrieves default seeded categories on first access', async () => {
    const cats = await api.getCategories(userId);
    expect(cats.length).toBeGreaterThan(0);
    expect(cats.every((c) => c.user_id === userId)).toBe(true);
    expect(cats.every((c) => !c.is_archived)).toBe(true);
  });

  it('creates a new category with custom name and color', async () => {
    const created = await api.createCategory(userId, 'Quantum Computing', '#7DD3FC');
    expect(created.id).toBeDefined();
    expect(created.name).toBe('Quantum Computing');
    expect(created.color).toBe('#7DD3FC');
    expect(created.is_archived).toBe(false);

    const activeList = await api.getCategories(userId);
    expect(activeList.some((c) => c.id === created.id)).toBe(true);
  });

  it('renames a category and changes its color', async () => {
    const category = await api.createCategory(userId, 'Distributed Algorithms', '#E8CFA5');

    const updated = await api.updateCategory(category.id, {
      name: 'Distributed Consensus & Raft',
      color: '#DFA45D',
    });

    expect(updated.id).toBe(category.id);
    expect(updated.name).toBe('Distributed Consensus & Raft');
    expect(updated.color).toBe('#DFA45D');

    // Verify persisted state
    const activeList = await api.getCategories(userId);
    const found = activeList.find((c) => c.id === category.id);
    expect(found?.name).toBe('Distributed Consensus & Raft');
    expect(found?.color).toBe('#DFA45D');
  });

  it('archives a category safely: hides it from active list while keeping it in full archive', async () => {
    const category = await api.createCategory(userId, 'Legacy Compiler Construction', '#CE918B');

    // Archive category
    const archived = await api.archiveCategory(category.id);
    expect(archived.is_archived).toBe(true);

    // Active listing should not contain the archived category
    const activeList = await api.getCategories(userId, false);
    expect(activeList.some((c) => c.id === category.id)).toBe(false);

    // Full listing (includeArchived = true) should still contain it
    const allList = await api.getCategories(userId, true);
    const found = allList.find((c) => c.id === category.id);
    expect(found).toBeDefined();
    expect(found?.is_archived).toBe(true);
  });

  it('restores an archived category back to active status', async () => {
    const category = await api.createCategory(userId, 'Mobile Architecture', '#79B99A');

    // Archive
    await api.archiveCategory(category.id);
    let active = await api.getCategories(userId);
    expect(active.some((c) => c.id === category.id)).toBe(false);

    // Restore
    const restored = await api.restoreCategory(category.id);
    expect(restored.is_archived).toBe(false);

    // Verify it is back in active list
    active = await api.getCategories(userId);
    expect(active.some((c) => c.id === category.id)).toBe(true);
  });

  it('preserves existing task-category relationships when a category is archived', async () => {
    // 1. Create category
    const category = await api.createCategory(userId, 'Compiler Theory', '#C98260');

    // 2. Create task associated with this category
    const task = localStore.createTask({
      user_id: userId,
      plan_date: '2026-11-17',
      title: 'Implement LLVM IR Pass',
      priority: 'high',
      category_id: category.id,
      is_completed: false,
      estimated_duration_minutes: 90,
      sort_order: 1,
    });

    expect(task.category_id).toBe(category.id);

    // 3. Verify task has joined category details
    let dayTasks = localStore.getTasksForDate(userId, '2026-11-17');
    expect(dayTasks[0].category).toBeDefined();
    expect(dayTasks[0].category?.id).toBe(category.id);
    expect(dayTasks[0].category?.name).toBe('Compiler Theory');

    // 4. Archive the category
    await api.archiveCategory(category.id);

    // 5. CRITICAL REQUIREMENT: Existing tasks must STILL preserve their category_id and joined category info
    dayTasks = localStore.getTasksForDate(userId, '2026-11-17');
    expect(dayTasks[0].category_id).toBe(category.id);
    expect(dayTasks[0].category).toBeDefined();
    expect(dayTasks[0].category?.name).toBe('Compiler Theory');

    const allTasks = localStore.getAllTasks(userId);
    const matchingTask = allTasks.find((t) => t.id === task.id);
    expect(matchingTask?.category_id).toBe(category.id);
    expect(matchingTask?.category?.name).toBe('Compiler Theory');
  });

  it('maintains strict user isolation across categories', async () => {
    const userCat = await api.createCategory(userId, 'User 1 Confidential', '#E8CFA5');
    const otherCat = await api.createCategory(otherUserId, 'User 2 Secret', '#7DD3FC');

    const userCats = await api.getCategories(userId, true);
    const otherCats = await api.getCategories(otherUserId, true);

    expect(userCats.some((c) => c.id === userCat.id)).toBe(true);
    expect(userCats.some((c) => c.id === otherCat.id)).toBe(false);

    expect(otherCats.some((c) => c.id === otherCat.id)).toBe(true);
    expect(otherCats.some((c) => c.id === userCat.id)).toBe(false);
  });
});
