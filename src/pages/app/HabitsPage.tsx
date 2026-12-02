import React, { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useHabits, useHabitEntries, useInvalidateWorkspace } from '@/hooks/useWorkspaceData';
import { HabitRow } from '@/components/goals/HabitRow';
import { NewHabitModal } from '@/components/goals/NewHabitModal';
import { TaskListSkeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import { Plus } from 'lucide-react';
import { getTodayDateString } from '@/lib/utils';

export const HabitsPage: React.FC = () => {
  const { user, profile } = useAuth();
  const todayStr = getTodayDateString(profile?.timezone);
  const { invalidateAll } = useInvalidateWorkspace();

  const habitsQuery = useHabits(user?.id);
  const entriesQuery = useHabitEntries(user?.id);

  const habits = habitsQuery.data ?? [];
  const entries = entriesQuery.data ?? [];
  const [isModalOpen, setIsModalOpen] = useState(false);

  const refreshHabits = useCallback(() => {
    invalidateAll(user?.id);
  }, [invalidateAll, user?.id]);

  const isLoading =
    (habitsQuery.isPending && habitsQuery.data === undefined) ||
    (entriesQuery.isPending && entriesQuery.data === undefined);

  const hasError =
    (habitsQuery.isError && habitsQuery.data === undefined) ||
    (entriesQuery.isError && entriesQuery.data === undefined);

  const completedTodayCount = habits.filter((h) =>
    entries.some((e) => e.habit_id === h.id && e.entry_date === todayStr && e.is_completed)
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            Habit Consistency Engine
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Build unshakeable daily disciplines. Track streaks, weekly frequency, and consistency.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          New Habit
        </Button>
      </div>

      {/* Summary Ribbon */}
      <GlassCard elevated className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-xs text-neutral-400 font-mono">Today's Habits</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-[#A3E635] mt-0.5">
            {completedTodayCount} of {habits.length}
          </div>
        </div>

        <div>
          <span className="text-xs text-neutral-400 font-mono">Completion Rate</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-0.5">
            {habits.length > 0 ? Math.round((completedTodayCount / habits.length) * 100) : 0}%
          </div>
        </div>

        <div>
          <span className="text-xs text-neutral-400 font-mono">Total Disciplines</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-[#7DD3FC] mt-0.5">
            {habits.length} routines
          </div>
        </div>
      </GlassCard>

      {/* Habit Rows List */}
      <div className="space-y-3">
        {isLoading ? (
          <TaskListSkeleton />
        ) : hasError ? (
          <QueryErrorState
            title="Could not load habits"
            message="Failed to fetch your habits and check-ins."
            onRetry={() => {
              habitsQuery.refetch();
              entriesQuery.refetch();
            }}
          />
        ) : habits.length === 0 ? (
          <GlassCard className="p-12 text-center text-neutral-500">
            No habits created yet. Click "New Habit" to begin forging positive routines.
          </GlassCard>
        ) : (
          habits.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              entries={entries}
              onToggled={refreshHabits}
            />
          ))
        )}
      </div>

      <NewHabitModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={refreshHabits}
      />
    </div>
  );
};
