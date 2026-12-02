import React from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  useAllTasks,
  useStudySessions,
  usePlatformActivities,
  useHabitEntries,
} from '@/hooks/useWorkspaceData';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { Heatmap } from '@/components/dashboard/Heatmap';
import { GlassCard } from '@/ui/GlassCard';
import { CheckCircle2, Clock, Code2, Flame } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const tasksQuery = useAllTasks(user?.id);
  const studyQuery = useStudySessions(user?.id);
  const activitiesQuery = usePlatformActivities(user?.id);
  const habitEntriesQuery = useHabitEntries(user?.id);

  const tasks = tasksQuery.data ?? [];
  const studySessions = studyQuery.data ?? [];
  const activities = activitiesQuery.data ?? [];
  const habitEntries = habitEntriesQuery.data ?? [];

  const completedTasks = tasks.filter((t) => t.is_completed).length;
  const totalStudyMinutes = studySessions.reduce((acc, curr) => acc + curr.duration_minutes, 0);
  const totalCodingEntries = activities.length;
  const totalHabitCompletions = habitEntries.filter((e) => e.is_completed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
          Performance Analytics & Heatmaps
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 mt-1">
          Objective visual records of your execution, study volume, and algorithmic discipline.
        </p>
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard elevated className="p-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <CheckCircle2 className="w-4 h-4 text-[#A3E635]" />
            <span>Tasks Finished</span>
          </div>
          <div className="text-2xl font-display font-bold font-mono text-white mt-2">
            {completedTasks}
          </div>
          <span className="text-[11px] text-neutral-500 font-mono mt-1 block">
            out of {tasks.length} planned ({tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0}%)
          </span>
        </GlassCard>

        <GlassCard elevated className="p-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <Clock className="w-4 h-4 text-[#7DD3FC]" />
            <span>Total Study Time</span>
          </div>
          <div className="text-2xl font-display font-bold font-mono text-white mt-2">
            {formatDuration(totalStudyMinutes)}
          </div>
          <span className="text-[11px] text-neutral-500 font-mono mt-1 block">
            {studySessions.length} recorded session(s)
          </span>
        </GlassCard>

        <GlassCard elevated className="p-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <Code2 className="w-4 h-4 text-[#A3E635]" />
            <span>Coding Logs</span>
          </div>
          <div className="text-2xl font-display font-bold font-mono text-white mt-2">
            {totalCodingEntries}
          </div>
          <span className="text-[11px] text-neutral-500 font-mono mt-1 block">
            verified practice entries
          </span>
        </GlassCard>

        <GlassCard elevated className="p-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <Flame className="w-4 h-4 text-[#FBBF24]" />
            <span>Habit Check-ins</span>
          </div>
          <div className="text-2xl font-display font-bold font-mono text-white mt-2">
            {totalHabitCompletions}
          </div>
          <span className="text-[11px] text-neutral-500 font-mono mt-1 block">
            atomic daily completions
          </span>
        </GlassCard>
      </div>

      {/* Trajectory and Distribution Charts */}
      <AnalyticsCharts
        tasks={tasks}
        studySessions={studySessions}
        platformActivities={activities}
      />

      {/* Contribution Heatmap */}
      <Heatmap
        tasks={tasks}
        studySessions={studySessions}
        platformActivities={activities}
        habitEntries={habitEntries}
      />
    </div>
  );
};
