import React, { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useGoals, useInvalidateWorkspace } from '@/hooks/useWorkspaceData';
import { GoalCard } from '@/components/goals/GoalCard';
import { NewGoalModal } from '@/components/goals/NewGoalModal';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import { Plus } from 'lucide-react';

export const GoalsPage: React.FC = () => {
  const { user } = useAuth();
  const { invalidateAll } = useInvalidateWorkspace();
  const goalsQuery = useGoals(user?.id);
  const goals = goalsQuery.data ?? [];
  const [isModalOpen, setIsModalOpen] = useState(false);

  const refreshGoals = useCallback(() => {
    invalidateAll(user?.id);
  }, [invalidateAll, user?.id]);

  const isLoading = goalsQuery.isPending && goalsQuery.data === undefined;
  const hasError = goalsQuery.isError && goalsQuery.data === undefined;

  const activeGoals = goals.filter((g) => g.status !== 'achieved');
  const achievedGoals = goals.filter((g) => g.status === 'achieved');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            Long-Term Goals
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Measurable, high-leverage milestones across coding, career, and intellectual growth.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          New Goal
        </Button>
      </div>

      {/* Active Goals Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-wider text-neutral-400">
          In Progress ({activeGoals.length})
        </h3>
        {isLoading ? (
          <CardSkeleton />
        ) : hasError ? (
          <QueryErrorState
            title="Could not load goals"
            message="Failed to sync your long-term goals."
            onRetry={() => goalsQuery.refetch()}
          />
        ) : activeGoals.length === 0 ? (
          <GlassCard className="p-8 text-center text-xs text-neutral-500 italic">
            No active goals in progress. Click "New Goal" to define your targets.
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeGoals.map((g) => (
              <GoalCard key={g.id} goal={g} onGoalUpdated={refreshGoals} />
            ))}
          </div>
        )}
      </div>

      {/* Achieved Goals Section */}
      {achievedGoals.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-white/[0.06]">
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#A3E635]">
            Completed Milestones ({achievedGoals.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {achievedGoals.map((g) => (
              <GoalCard key={g.id} goal={g} onGoalUpdated={refreshGoals} />
            ))}
          </div>
        </div>
      )}

      <NewGoalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={refreshGoals}
      />
    </div>
  );
};
