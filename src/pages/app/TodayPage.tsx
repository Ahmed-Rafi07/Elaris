import React, { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Task } from '@/types';
import { getTodayDateString, formatFriendlyDate } from '@/lib/utils';
import {
  useTasksForDate,
  useDailyPlan,
  useInvalidateWorkspace,
  setDailyPlanCache,
} from '@/hooks/useWorkspaceData';
import { TaskItem } from '@/components/planner/TaskItem';
import { TaskFormModal } from '@/components/planner/TaskFormModal';
import { TaskListSkeleton, Skeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import { Plus, CalendarCheck2, ArrowRight, Sparkles, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/context/ToastContext';

export const TodayPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const { invalidateTasksAndPlans } = useInvalidateWorkspace();

  const todayStr = getTodayDateString(profile?.timezone);
  const tasksQuery = useTasksForDate(user?.id, todayStr);
  const planQuery = useDailyPlan(user?.id, todayStr);

  const tasks = tasksQuery.data ?? [];
  const dailyPlan = planQuery.data ?? null;

  const isInitialLoading =
    (tasksQuery.isPending && tasksQuery.data === undefined) ||
    (planQuery.isPending && planQuery.data === undefined);

  const hasError =
    (tasksQuery.isError && tasksQuery.data === undefined) ||
    (planQuery.isError && planQuery.data === undefined);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);

  const refreshToday = useCallback(() => {
    invalidateTasksAndPlans(user?.id);
  }, [invalidateTasksAndPlans, user?.id]);

  const handleFinalizePlan = async () => {
    if (!user?.id) return;
    try {
      const plan = await api.finalizeDailyPlan(user.id, todayStr);
      setDailyPlanCache(user.id, todayStr, plan);
      invalidateTasksAndPlans(user.id);
      window.dispatchEvent(new Event('lifesync-data-changed'));
      success('Today plan finalized! Focus on executing.');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to finalize plan', e.message);
    }
  };

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header with Title and Planning State */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-neutral-400">
            {formatFriendlyDate(todayStr)}
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight mt-0.5">
            My Day
          </h1>
          {isInitialLoading ? (
            <Skeleton className="w-48 h-4 mt-1.5" />
          ) : (
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              {completedCount} of {tasks.length} tasks completed ({progressPct}%).
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {planQuery.isPending && planQuery.data === undefined ? (
            <Skeleton className="w-28 h-8 rounded-xl" />
          ) : !dailyPlan?.is_finalized ? (
            <Button
              size="sm"
              variant="primary"
              onClick={handleFinalizePlan}
              leftIcon={<CalendarCheck2 className="w-4 h-4" />}
            >
              Mark Plan Ready
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#A3E635]/15 border border-[#A3E635]/30 text-xs font-medium text-[#A3E635]">
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>Plan Ready</span>
            </span>
          )}

          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate('/app/planner')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Detailed Planner
          </Button>

          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setTaskToEdit(null);
              setIsTaskModalOpen(true);
            }}
          >
            New Task
          </Button>
        </div>
      </div>

      {/* Unfinalized Plan Prompt — only shown after dailyPlan query settles */}
      {!isInitialLoading && !hasError && !dailyPlan?.is_finalized && (
        <GlassCard className="p-5 border-[#A3E635]/30 bg-[#A3E635]/[0.02]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#A3E635]/10 border border-[#A3E635]/30 flex items-center justify-center text-[#A3E635]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Your day is still open.</h4>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Choose what you want to accomplish today.
                </p>
              </div>
            </div>

            <Button size="sm" variant="primary" onClick={handleFinalizePlan}>
              Plan my day
            </Button>
          </div>
        </GlassCard>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {isInitialLoading ? (
          <TaskListSkeleton />
        ) : hasError ? (
          <QueryErrorState
            title="Could not load today's workspace"
            message="Failed to sync your tasks or plan status."
            onRetry={() => {
              tasksQuery.refetch();
              planQuery.refetch();
            }}
          />
        ) : tasks.length === 0 ? (
          <GlassCard className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-neutral-500 mb-3">
              <CalendarCheck2 className="w-6 h-6 stroke-1" />
            </div>
            <h3 className="text-base font-semibold text-white">Your day is open</h3>
            <p className="text-xs text-neutral-400 max-w-sm mt-1">
              Add your immediate priorities or launch your day with a deep study session.
            </p>
            <div className="flex items-center gap-2.5 mt-5">
              <Button
                size="sm"
                variant="primary"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setTaskToEdit(null);
                  setIsTaskModalOpen(true);
                }}
              >
                Add Priority Task
              </Button>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Clock className="w-3.5 h-3.5" />}
                onClick={() => navigate('/app/study')}
              >
                Start Study Chamber
              </Button>
            </div>
          </GlassCard>
        ) : (
          tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onUpdated={refreshToday}
              onDeleted={refreshToday}
              onEdit={(t) => {
                setTaskToEdit(t);
                setIsTaskModalOpen(true);
              }}
            />
          ))
        )}
      </div>

      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        defaultDate={todayStr}
        taskToEdit={taskToEdit}
        onTaskSaved={refreshToday}
      />
    </div>
  );
};
