import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from '@/lib/storage';
import { StreakType } from '@/types';

describe('Gamification: Streaks, Idempotent XP Ledger & Achievements', () => {
  const userId = 'gamification-test-user-001';

  beforeEach(() => {
    localStorage.clear();
  });

  it('manages 5 distinct streak tracks independently', () => {
    const streakTracks: StreakType[] = [
      'planning',
      'task',
      'coding',
      'study',
      'habit',
    ];

    // Initialize/check streaks
    const initialStreaks = localStore.getStreaks(userId);
    expect(initialStreaks.length).toBe(5);
    expect(streakTracks.length).toBe(5);

    // Update only coding streak for 2 consecutive days
    localStore.updateStreak(userId, 'coding', '2026-11-09');
    localStore.updateStreak(userId, 'coding', '2026-11-10');

    // Update daily planning for today only
    localStore.updateStreak(userId, 'planning', '2026-11-10');

    const updatedStreaks = localStore.getStreaks(userId);
    const codingStreak = updatedStreaks.find(s => s.streak_type === 'coding');
    const planningStreak = updatedStreaks.find(s => s.streak_type === 'planning');
    const deepWorkStreak = updatedStreaks.find(s => s.streak_type === 'study');

    expect(codingStreak?.current_streak).toBe(2);
    expect(codingStreak?.longest_streak).toBe(2);

    expect(planningStreak?.current_streak).toBe(1);
    expect(planningStreak?.longest_streak).toBe(1);

    expect(deepWorkStreak?.current_streak).toBe(0); // Untouched
  });

  it('idempotently prevents duplicate XP rewards for the same source activity', () => {
    const sourceId = 'task-unique-uuid-999';

    // 1st attempt to award XP
    const firstAward = localStore.awardXp(
      userId,
      50,
      'task_completed',
      sourceId,
      'Completed High Priority Task'
    );
    expect(firstAward).toBe(true);
    expect(localStore.getXpTotal(userId)).toBe(50);

    // 2nd duplicate attempt with same sourceId
    const secondAward = localStore.awardXp(
      userId,
      50,
      'task_completed',
      sourceId,
      'Completed High Priority Task Duplicate'
    );
    expect(secondAward).toBe(false); // Idempotent guard blocks duplicate!
    expect(localStore.getXpTotal(userId)).toBe(50); // Total is not inflated!

    // Different sourceId succeeds
    const differentAward = localStore.awardXp(
      userId,
      30,
      'task_completed',
      'task-unique-uuid-1000',
      'Completed Another Task'
    );
    expect(differentAward).toBe(true);
    expect(localStore.getXpTotal(userId)).toBe(80);
  });

  it('unlocks achievements dynamically without duplicate award entries', () => {
    const initialAchievements = localStore.getUserAchievements(userId);
    expect(initialAchievements.length).toBe(0);

    // Unlock 'first_task'
    const unlockedFirst = localStore.unlockAchievement(userId, 'first_task');
    expect(Boolean(unlockedFirst)).toBe(true);

    const afterFirst = localStore.getUserAchievements(userId);
    expect(afterFirst.length).toBe(1);
    expect(afterFirst[0].achievement_key).toBe('first_task_completed');

    // Attempting to unlock again returns null (already unlocked)
    const unlockDuplicate = localStore.unlockAchievement(userId, 'first_task');
    expect(unlockDuplicate).toBeNull();

    // List still contains exactly 1
    expect(localStore.getUserAchievements(userId).length).toBe(1);
  });
});
