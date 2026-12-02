import { Task, StudySession, PlatformActivityEntry, HabitEntry, Topic, ProjectTask, Milestone, DayActivitySummary } from '@/types';
import { eachDayOfInterval, startOfYear, endOfYear, format, parseISO, subDays } from 'date-fns';

/**
 * Calculates a unified activity score from 0 (none) to 4 (peak productivity)
 * Points formula:
 * - Completed task: 2 pts
 * - Every 25 mins of study: 2 pts
 * - Coding problem or entry: 2 pts
 * - Completed habit: 1 pt
 */
export function calculateDayScore(
  completedTasks: number,
  studyMinutes: number,
  codingEntries: number,
  habitCompletions: number
): number {
  const points =
    completedTasks * 2 +
    Math.floor(studyMinutes / 25) * 2 +
    codingEntries * 2 +
    habitCompletions * 1;

  if (points === 0) return 0;
  if (points <= 3) return 1;
  if (points <= 7) return 2;
  if (points <= 12) return 3;
  return 4;
}

export function calculateDailyProgress(tasks: Task[] = []) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.is_completed).length;
  const remaining = total - completed;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, remaining, percentage };
}

export function calculateHeatmapDays(
  year: number,
  tasks: Task[] = [],
  studySessions: StudySession[] = [],
  platformActivities: PlatformActivityEntry[] = [],
  habitEntries: HabitEntry[] = []
): DayActivitySummary[] {
  const yearStart = startOfYear(new Date(year, 0, 1));
  const yearEnd = endOfYear(new Date(year, 0, 1));
  const daysInYear = eachDayOfInterval({ start: yearStart, end: yearEnd });

  // Index datasets by YYYY-MM-DD
  const tasksByDate = new Map<string, { total: number; completed: number }>();
  for (const t of tasks) {
    const d = t.plan_date;
    const current = tasksByDate.get(d) || { total: 0, completed: 0 };
    current.total += 1;
    if (t.is_completed) current.completed += 1;
    tasksByDate.set(d, current);
  }

  const studyByDate = new Map<string, number>();
  for (const s of studySessions) {
    const d = s.session_date;
    studyByDate.set(d, (studyByDate.get(d) || 0) + s.duration_minutes);
  }

  const codingByDate = new Map<string, number>();
  for (const c of platformActivities) {
    const d = c.entry_date;
    codingByDate.set(d, (codingByDate.get(d) || 0) + (c.metric_value > 0 ? 1 : 0));
  }

  const habitsByDate = new Map<string, number>();
  for (const h of habitEntries) {
    if (h.is_completed) {
      const d = h.entry_date;
      habitsByDate.set(d, (habitsByDate.get(d) || 0) + 1);
    }
  }

  return daysInYear.map((dayDate) => {
    const dateStr = format(dayDate, 'yyyy-MM-dd');
    const t = tasksByDate.get(dateStr) || { total: 0, completed: 0 };
    const studyMins = studyByDate.get(dateStr) || 0;
    const codingCount = codingByDate.get(dateStr) || 0;
    const habitCount = habitsByDate.get(dateStr) || 0;

    const score = calculateDayScore(t.completed, studyMins, codingCount, habitCount);

    return {
      date: dateStr,
      completed_tasks: t.completed,
      total_tasks: t.total,
      study_minutes: studyMins,
      coding_sessions: codingCount,
      habit_completions: habitCount,
      score,
      has_reflection: false,
    };
  });
}

/**
 * Calculates current consecutive streak and longest streak for a habit
 */
export function calculateHabitStreaks(
  entries: HabitEntry[] = [],
  todayStr: string
): { currentStreak: number; longestStreak: number } {
  const completedDates = new Set(
    entries.filter((e) => e.is_completed).map((e) => e.entry_date)
  );

  let currentStreak = 0;
  let cursor = parseISO(todayStr);

  // If completed today, start counting back from today;
  // otherwise, check if completed yesterday to maintain active streak
  if (completedDates.has(todayStr)) {
    currentStreak++;
    cursor = subDays(cursor, 1);
  } else {
    const yesterdayStr = format(subDays(cursor, 1), 'yyyy-MM-dd');
    if (completedDates.has(yesterdayStr)) {
      cursor = subDays(cursor, 1);
    } else {
      cursor = new Date(0); // broken
    }
  }

  while (completedDates.has(format(cursor, 'yyyy-MM-dd'))) {
    currentStreak++;
    cursor = subDays(cursor, 1);
  }

  // Calculate longest historical streak
  const sortedDates = Array.from(completedDates).sort();
  let longestStreak = 0;
  let tempStreak = 0;
  let lastDate: Date | null = null;

  for (const dStr of sortedDates) {
    const d = parseISO(dStr);
    if (!lastDate) {
      tempStreak = 1;
    } else {
      const diffDays = Math.round((d.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        tempStreak++;
      } else if (diffDays > 1) {
        tempStreak = 1;
      }
    }
    lastDate = d;
    if (tempStreak > longestStreak) {
      longestStreak = tempStreak;
    }
  }

  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  return { currentStreak, longestStreak };
}

export function calculateTopicProgress(topics: Topic[] = []): number {
  if (topics.length === 0) return 0;
  const completed = topics.filter((t) => t.status === 'completed').length;
  return Math.round((completed / topics.length) * 100);
}

export function calculateProjectProgress(
  tasks: ProjectTask[] = [],
  milestones: Milestone[] = []
): number {
  const totalItems = tasks.length + milestones.length;
  if (totalItems === 0) return 0;

  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const completedMilestones = milestones.filter((m) => m.is_completed).length;

  return Math.round(((completedTasks + completedMilestones) / totalItems) * 100);
}

export function calculateGoalProgress(current = 0, target = 1): number {
  if (!target || target <= 0) return 0;
  const pct = Math.round((current / target) * 100);
  return Math.min(Math.max(pct, 0), 100);
}
