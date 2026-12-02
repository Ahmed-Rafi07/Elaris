import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Clock, Code2, Flame, Award } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface ProgressCardProps {
  completedTasks: number;
  totalTasks: number;
  studyMinutes: number;
  codingSessions: number;
  habitsCompleted: number;
  totalHabits: number;
  xpToday?: number;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({
  completedTasks,
  totalTasks,
  studyMinutes,
  codingSessions,
  habitsCompleted,
  totalHabits,
  xpToday = 0,
}) => {
  const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <GlassCard elevated className="p-6 relative overflow-hidden border border-[#E8CFA5]/15">
      {/* Ambient background glow */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-[#E8CFA5]/10 via-[#DFA45D]/05 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Main Progress Metric */}
        <div className="flex items-center gap-5">
          {/* Progress Circular Ring */}
          <div className="relative w-20 h-20 flex-shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              {/* Background Ring */}
              <path
                className="text-white/[0.08]"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              {/* Completed Ring */}
              <path
                className="text-[#E8CFA5] transition-all duration-700 ease-out"
                strokeDasharray={`${percentage}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display font-bold text-lg text-[#F5F2ED]">{percentage}%</span>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="text-xs uppercase font-mono tracking-wider text-[#A6A19B]">
              Today's Execution Cadence
            </div>
            <div className="text-xl sm:text-2xl font-display font-bold text-[#F5F2ED] tracking-tight mt-0.5">
              {completedTasks} of {totalTasks} tasks completed
            </div>
            <p className="text-xs text-[#A6A19B] mt-1 flex items-center gap-2">
              <span>
                {totalTasks === 0
                  ? 'Your day is open. Set deliberate targets to make progress.'
                  : percentage === 100
                  ? 'All scheduled tasks completed for today. Exceptional discipline.'
                  : `${totalTasks - completedTasks} planned task(s) remaining.`}
              </span>
              {xpToday > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E8CFA5]/10 border border-[#E8CFA5]/25 text-[#E8CFA5] font-mono text-[11px]">
                  <Award className="w-3 h-3" />
                  +{xpToday} XP
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Supporting metrics breakdown */}
        <div className="grid grid-cols-3 gap-3 sm:gap-6 border-t md:border-t-0 md:border-l border-white/[0.08] pt-4 md:pt-0 md:pl-6">
          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-xs text-[#A6A19B]">
              <Clock className="w-3.5 h-3.5 text-[#DFA45D]" />
              Study & Focus
            </span>
            <span className="text-base sm:text-lg font-mono font-semibold text-[#F5F2ED] mt-1">
              {formatDuration(studyMinutes)}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-xs text-[#A6A19B]">
              <Code2 className="w-3.5 h-3.5 text-[#C98260]" />
              Coding Logs
            </span>
            <span className="text-base sm:text-lg font-mono font-semibold text-[#F5F2ED] mt-1">
              {codingSessions} logs
            </span>
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-xs text-[#A6A19B]">
              <Flame className="w-3.5 h-3.5 text-[#CE918B]" />
              Habits Maintained
            </span>
            <span className="text-base sm:text-lg font-mono font-semibold text-[#F5F2ED] mt-1">
              {habitsCompleted}/{totalHabits}
            </span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
};
