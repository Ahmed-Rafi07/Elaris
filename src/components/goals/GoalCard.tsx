import React, { useState } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Goal } from '@/types';
import { Target, Calendar, Plus, CheckCircle2 } from 'lucide-react';
import { calculateGoalProgress } from '@/lib/analytics';
import { formatShortDate } from '@/lib/utils';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';

interface GoalCardProps {
  goal: Goal;
  onGoalUpdated: () => void;
}

export const GoalCard: React.FC<GoalCardProps> = ({ goal, onGoalUpdated }) => {
  const { success, error } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  const pct = calculateGoalProgress(goal.current_value, goal.target_value || 1);
  const isAchieved = goal.status === 'achieved' || (goal.target_value && goal.current_value >= goal.target_value);

  const handleIncrement = async () => {
    setIsUpdating(true);
    try {
      const nextVal = (goal.current_value || 0) + 1;
      const nextStatus = goal.target_value && nextVal >= goal.target_value ? 'achieved' : goal.status;
      await api.updateGoal(goal.id, {
        current_value: nextVal,
        status: nextStatus,
      });
      success('Progress recorded');
      onGoalUpdated();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update goal', e.message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <GlassCard className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FBBF24]/10 border border-[#FBBF24]/20 flex items-center justify-center text-[#FBBF24]">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-base font-semibold text-white tracking-tight">{goal.title}</h4>
              <span className="text-xs font-mono text-neutral-400">{goal.category}</span>
            </div>
          </div>

          <span
            className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border capitalize ${
              isAchieved
                ? 'bg-[#A3E635]/15 text-[#A3E635] border-[#A3E635]/30'
                : 'bg-white/[0.04] text-neutral-400 border-white/10'
            }`}
          >
            {isAchieved ? 'Achieved' : goal.status.replace('_', ' ')}
          </span>
        </div>

        {goal.description && (
          <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed mb-4">
            {goal.description}
          </p>
        )}

        {/* Progress Bar & Numerical Target */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-mono mb-1.5">
            <span className="text-neutral-400">
              {goal.current_value} of {goal.target_value || 1} {goal.metric_name || 'units'}
            </span>
            <span className="text-white font-semibold">{pct}%</span>
          </div>

          <div className="w-full h-2 bg-white/[0.08] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                isAchieved ? 'bg-[#A3E635]' : 'bg-[#FBBF24]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {goal.target_date && (
          <div className="flex items-center gap-1.5 mt-3 text-xs font-mono text-neutral-500">
            <Calendar className="w-3.5 h-3.5" />
            <span>Target: {formatShortDate(goal.target_date)}</span>
          </div>
        )}
      </div>

      <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between">
        <Button
          size="sm"
          variant="secondary"
          onClick={handleIncrement}
          isLoading={isUpdating}
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          className="text-xs"
        >
          Add +1 {goal.metric_name || 'Unit'}
        </Button>

        {isAchieved && (
          <span className="text-xs font-mono text-[#A3E635] flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" />
            Completed
          </span>
        )}
      </div>
    </GlassCard>
  );
};
