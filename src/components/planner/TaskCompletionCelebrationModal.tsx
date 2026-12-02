// ==============================================================================
// ELARIS — TASK COMPLETION CELEBRATION MODAL & TOAST
// ==============================================================================

import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Flame, Award, X } from 'lucide-react';
import { Task, UserStreak } from '@/types';
import { Button } from '@/ui/Button';

export interface TaskCompletionCelebrationProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onUndo: (task: Task) => void;
  completedTasksCount: number;
  totalTasksCount: number;
  streak?: UserStreak;
  xpEarned?: number;
}

export const TaskCompletionCelebrationModal: React.FC<TaskCompletionCelebrationProps> = ({
  task,
  isOpen,
  onClose,
  onUndo,
  completedTasksCount,
  totalTasksCount,
  streak,
  xpEarned = 20,
}) => {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!isOpen || !task) return;
    setProgress(100);

    const interval = 50; // update every 50ms
    const totalDuration = 6000; // auto-dismiss after 6s
    const decrement = (interval / totalDuration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev <= decrement) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - decrement;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isOpen, task, onClose]);

  if (!isOpen || !task) return null;

  const completionTimeStr = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(task.completed_at ? new Date(task.completed_at) : new Date());

  const progressPct =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 100;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-slide-up select-none">
      <div className="relative rounded-2xl bg-[#181818] border border-[#292929] shadow-[0_16px_48px_-8px_rgba(0,0,0,0.9)] p-5 text-[#F5F5F5] backdrop-blur-2xl overflow-hidden">
        {/* Subtle Ambient Glow */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#238636]/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header & Close */}
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#238636] flex items-center justify-center text-white shadow-[0_0_16px_rgba(35,134,54,0.35)] flex-shrink-0 animate-scale-in">
              <Check className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-display font-bold text-[#F5F5F5] tracking-tight">
                  Task Completed
                </span>
              </div>
              <p className="text-xs text-[#A1A1A1]">
                Another step forward. Your progress has been updated.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#737373] hover:text-[#F5F5F5] p-1 rounded-lg hover:bg-[#202020] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Task Details & Metrics Pill Grid */}
        <div className="mt-3.5 pt-3 border-t border-[#292929] relative z-10 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#F5F5F5] truncate max-w-[240px]">
              "{task.title}"
            </span>
            <span className="font-mono text-[#737373] text-[11px]">{completionTimeStr}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {/* Daily Progress */}
            <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] flex flex-col items-center justify-center text-center">
              <span className="text-[10px] uppercase font-mono tracking-wider text-[#737373]">
                Today
              </span>
              <span className="text-xs font-bold font-mono text-[#F5F5F5] mt-0.5">
                {completedTasksCount}/{totalTasksCount} ({progressPct}%)
              </span>
            </div>

            {/* XP Awarded */}
            <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1 text-[10px] uppercase font-mono tracking-wider text-[#A1A1A1]">
                <Award className="w-3 h-3 text-[#238636]" />
                <span>Earned</span>
              </div>
              <span className="text-xs font-bold font-mono text-[#F5F5F5] mt-0.5">
                +{xpEarned} XP
              </span>
            </div>

            {/* Execution Streak */}
            <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1 text-[10px] uppercase font-mono tracking-wider text-[#A1A1A1]">
                <Flame className="w-3 h-3 text-[#EAB308]" />
                <span>Streak</span>
              </div>
              <span className="text-xs font-bold font-mono text-[#F5F5F5] mt-0.5">
                {streak?.current_streak ? `${streak.current_streak} days` : 'Active'}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3.5 pt-2.5 flex items-center justify-between gap-2 relative z-10">
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => onUndo(task)}
            className="text-xs text-[#737373] hover:text-red-400"
          >
            Undo Completion
          </Button>

          <Button
            size="sm"
            variant="primary"
            onClick={onClose}
            className="text-xs px-3"
          >
            Continue
          </Button>
        </div>

        {/* Progress Bar Timer */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#101010]">
          <div
            className="h-full bg-[#238636] transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
