import { describe, it, expect } from 'vitest';
import {
  calculateDayScore,
  calculateDailyProgress,
  calculateHeatmapDays,
  calculateHabitStreaks,
  calculateTopicProgress,
  calculateProjectProgress,
  calculateGoalProgress,
} from '@/lib/analytics';
import { Task, StudySession, HabitEntry, Topic, ProjectTask, Milestone } from '@/types';

describe('LifeSync Analytics Engine', () => {
  it('correctly calculates activity day scores from 0 (none) to 4 (peak)', () => {
    expect(calculateDayScore(0, 0, 0, 0)).toBe(0);
    // 1 task = 2 pts -> score 1
    expect(calculateDayScore(1, 0, 0, 0)).toBe(1);
    // 2 tasks (4 pts) + 1 habit (1 pt) = 5 pts -> score 2
    expect(calculateDayScore(2, 0, 0, 1)).toBe(2);
    // 4 tasks (8 pts) + 50 min study (4 pts) = 12 pts -> score 3
    expect(calculateDayScore(4, 50, 0, 0)).toBe(3);
    // 5 tasks (10 pts) + 50 min study (4 pts) + 1 coding (2 pts) = 16 pts -> score 4
    expect(calculateDayScore(5, 50, 1, 0)).toBe(4);
  });

  it('calculates daily task progress percentage and counts accurately', () => {
    const tasks: Task[] = [
      {
        id: 't1',
        user_id: 'u1',
        plan_date: '2026-10-25',
        title: 'Task 1',
        priority: 'high',
        is_completed: true,
        estimated_duration_minutes: 30,
        sort_order: 1,
        created_at: '',
        updated_at: '',
      },
      {
        id: 't2',
        user_id: 'u1',
        plan_date: '2026-10-25',
        title: 'Task 2',
        priority: 'medium',
        is_completed: false,
        estimated_duration_minutes: 45,
        sort_order: 2,
        created_at: '',
        updated_at: '',
      },
    ];

    const progress = calculateDailyProgress(tasks);
    expect(progress.total).toBe(2);
    expect(progress.completed).toBe(1);
    expect(progress.remaining).toBe(1);
    expect(progress.percentage).toBe(50);
  });

  it('generates 365 calendar days for contribution heatmap with accurate scores', () => {
    const tasks: Task[] = [
      {
        id: 't1',
        user_id: 'u1',
        plan_date: '2026-03-15',
        title: 'Completed Task',
        priority: 'high',
        is_completed: true,
        estimated_duration_minutes: 60,
        sort_order: 1,
        created_at: '',
        updated_at: '',
      },
    ];

    const study: StudySession[] = [
      {
        id: 's1',
        user_id: 'u1',
        session_date: '2026-03-15',
        duration_minutes: 50,
        session_type: 'pomodoro',
        created_at: '',
      },
    ];

    const heatmap = calculateHeatmapDays(2026, tasks, study, [], []);
    expect(heatmap.length).toBe(365);

    const targetDay = heatmap.find((d) => d.date === '2026-03-15');
    expect(targetDay).toBeDefined();
    expect(targetDay?.completed_tasks).toBe(1);
    expect(targetDay?.study_minutes).toBe(50);
    expect(targetDay?.score).toBeGreaterThan(0);
  });

  it('computes current and longest habit streak correctly', () => {
    const today = '2026-10-25';
    const entries: HabitEntry[] = [
      { id: 'e1', habit_id: 'h1', user_id: 'u1', entry_date: '2026-10-23', is_completed: true, created_at: '' },
      { id: 'e2', habit_id: 'h1', user_id: 'u1', entry_date: '2026-10-24', is_completed: true, created_at: '' },
      { id: 'e3', habit_id: 'h1', user_id: 'u1', entry_date: '2026-10-25', is_completed: true, created_at: '' },
    ];

    const streaks = calculateHabitStreaks(entries, today);
    expect(streaks.currentStreak).toBe(3);
    expect(streaks.longestStreak).toBe(3);
  });

  it('computes topic mastery and curriculum progress', () => {
    const topics: Topic[] = [
      {
        id: 'top1',
        module_id: 'm1',
        user_id: 'u1',
        title: 'Topic 1',
        status: 'completed',
        estimated_minutes: 60,
        sort_order: 1,
        created_at: '',
        updated_at: '',
      },
      {
        id: 'top2',
        module_id: 'm1',
        user_id: 'u1',
        title: 'Topic 2',
        status: 'in_progress',
        estimated_minutes: 60,
        sort_order: 2,
        created_at: '',
        updated_at: '',
      },
    ];

    expect(calculateTopicProgress(topics)).toBe(50);
  });

  it('computes project progress from tasks and milestones', () => {
    const tasks: ProjectTask[] = [
      {
        id: 'pt1',
        project_id: 'p1',
        user_id: 'u1',
        title: 'Task 1',
        task_type: 'feature',
        status: 'completed',
        priority: 'high',
        created_at: '',
        updated_at: '',
      },
      {
        id: 'pt2',
        project_id: 'p1',
        user_id: 'u1',
        title: 'Task 2',
        task_type: 'bug',
        status: 'backlog',
        priority: 'medium',
        created_at: '',
        updated_at: '',
      },
    ];

    const milestones: Milestone[] = [
      {
        id: 'm1',
        project_id: 'p1',
        user_id: 'u1',
        title: 'Milestone 1',
        is_completed: true,
        created_at: '',
        updated_at: '',
      },
    ];

    // 2 completed items out of 3 total = 67%
    expect(calculateProjectProgress(tasks, milestones)).toBe(67);
  });

  it('calculates clamped goal progress percentage', () => {
    expect(calculateGoalProgress(45, 150)).toBe(30);
    expect(calculateGoalProgress(160, 150)).toBe(100);
    expect(calculateGoalProgress(0, 100)).toBe(0);
  });
});
