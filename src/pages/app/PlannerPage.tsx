import React, { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Task } from '@/types';
import { getTodayDateString } from '@/lib/utils';
import {
  useTasksForDate,
  useDailyPlan,
  useCategories,
  useInvalidateWorkspace,
  setDailyPlanCache,
} from '@/hooks/useWorkspaceData';
import { DatePickerNav } from '@/components/planner/DatePickerNav';
import { TaskItem } from '@/components/planner/TaskItem';
import { TaskFormModal } from '@/components/planner/TaskFormModal';
import { CopyPlanModal } from '@/components/planner/CopyPlanModal';
import { RecurringRulesModal } from '@/components/planner/RecurringRulesModal';
import { TaskListSkeleton, Skeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import {
  Plus,
  Copy,
  Repeat,
  CalendarCheck2,
  Sparkles,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';

export const PlannerPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { success, error } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { invalidateTasksAndPlans } = useInvalidateWorkspace();

  const todayStr = getTodayDateString(profile?.timezone);
  const selectedDate = searchParams.get('date') || todayStr;

  const tasksQuery = useTasksForDate(user?.id, selectedDate);
  const planQuery = useDailyPlan(user?.id, selectedDate);
  const categoriesQuery = useCategories(user?.id);

  const tasks = tasksQuery.data ?? [];
  const dailyPlan = planQuery.data ?? null;
  const categories = categoriesQuery.data ?? [];

  const isInitialLoading =
    (tasksQuery.isPending && tasksQuery.data === undefined) ||
    (planQuery.isPending && planQuery.data === undefined);

  const hasError =
    (tasksQuery.isError && tasksQuery.data === undefined) ||
    (planQuery.isError && planQuery.data === undefined);

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);

  const refreshDatePlan = useCallback(() => {
    invalidateTasksAndPlans(user?.id);
  }, [invalidateTasksAndPlans, user?.id]);

  const handleDateChange = (newDate: string) => {
    setSearchParams({ date: newDate });
  };

  const handleTogglePlanFinalized = async () => {
    if (!user?.id) return;
    try {
      if (dailyPlan?.is_finalized) {
        const reopened = await api.reopenDailyPlan(user.id, selectedDate);
        setDailyPlanCache(user.id, selectedDate, reopened);
        invalidateTasksAndPlans(user.id);
        window.dispatchEvent(new Event('lifesync-data-changed'));
        success('Plan reopened for modifications');
      } else {
        const finalized = await api.finalizeDailyPlan(user.id, selectedDate);
        setDailyPlanCache(user.id, selectedDate, finalized);
        invalidateTasksAndPlans(user.id);
        window.dispatchEvent(new Event('lifesync-data-changed'));
        success('Daily plan marked ready and finalized!');
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update plan status', e.message);
    }
  };

  // Filter tasks by category if selected
  const filteredTasks =
    selectedCategoryFilter === 'all'
      ? tasks
      : tasks.filter((t) => t.category_id === selectedCategoryFilter);

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const isToday = selectedDate === todayStr;

  return (
    <div className="space-y-6">
      {/* Date Navigation Bar */}
      <DatePickerNav
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        timezone={profile?.timezone}
      />

      {/* Plan Status Banner — strictly rendered only after planQuery completes */}
      {!isInitialLoading && !hasError && !dailyPlan?.is_finalized && (
        <GlassCard className="p-5 border-[#A3E635]/20 bg-[#A3E635]/[0.02]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#A3E635]/10 border border-[#A3E635]/30 flex items-center justify-center text-[#A3E635] flex-shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white tracking-tight">
                  {isToday ? 'Your day is still open.' : 'This date has an unfinalized plan.'}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Choose what you want to accomplish. Add tasks or import templates, then finalize your plan.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Button
                size="sm"
                variant="primary"
                onClick={handleTogglePlanFinalized}
                leftIcon={<CalendarCheck2 className="w-4 h-4" />}
                className="text-xs"
              >
                Mark Plan Ready
              </Button>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Header with Title, Actions & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {isInitialLoading ? (
            <div className="space-y-1.5">
              <Skeleton className="w-52 h-7" />
              <Skeleton className="w-64 h-4" />
            </div>
          ) : (
            <>
              <h2 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">
                Daily Plan: {completedCount}/{tasks.length} Completed
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                {dailyPlan?.is_finalized
                  ? 'Plan finalized. Focus on executing tasks in priority order.'
                  : 'Drafting mode. Add and arrange your planned priorities.'}
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isInitialLoading && dailyPlan?.is_finalized && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handleTogglePlanFinalized}
              className="text-xs"
            >
              Reopen Plan
            </Button>
          )}

          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Copy className="w-3.5 h-3.5" />}
            onClick={() => setIsCopyModalOpen(true)}
            className="text-xs"
          >
            Import / Move
          </Button>

          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Repeat className="w-3.5 h-3.5" />}
            onClick={() => setIsRecurringModalOpen(true)}
            className="text-xs"
          >
            Recurring Rules
          </Button>

          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setTaskToEdit(null);
              setIsTaskModalOpen(true);
            }}
            className="text-xs"
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* Category filter pills */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
              selectedCategoryFilter === 'all'
                ? 'bg-white/20 text-white font-semibold'
                : 'text-neutral-400 hover:text-white bg-white/[0.03]'
            }`}
          >
            All Categories ({tasks.length})
          </button>
          {categories.map((c) => {
            const count = tasks.filter((t) => t.category_id === c.id).length;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategoryFilter(c.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  selectedCategoryFilter === c.id
                    ? 'bg-white/20 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white bg-white/[0.03]'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                <span>{c.name}</span>
                <span className="text-[10px] opacity-60">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {isInitialLoading ? (
          <TaskListSkeleton />
        ) : hasError ? (
          <QueryErrorState
            title={`Could not load plan for ${selectedDate}`}
            message="Unable to sync tasks or plan status from the server."
            onRetry={() => {
              tasksQuery.refetch();
              planQuery.refetch();
            }}
          />
        ) : filteredTasks.length === 0 ? (
          <GlassCard className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-neutral-500 mb-3">
              <CalendarCheck2 className="w-6 h-6 stroke-1" />
            </div>
            <h3 className="text-base font-semibold text-white tracking-tight">No tasks planned</h3>
            <p className="text-xs text-neutral-400 max-w-sm mt-1 leading-relaxed">
              Define your first priority for {selectedDate}, or copy tasks over from yesterday.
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
                Create Task
              </Button>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Copy className="w-3.5 h-3.5" />}
                onClick={() => setIsCopyModalOpen(true)}
              >
                Copy Yesterday's Plan
              </Button>
            </div>
          </GlassCard>
        ) : (
          filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onUpdated={refreshDatePlan}
              onDeleted={refreshDatePlan}
              onEdit={(t) => {
                setTaskToEdit(t);
                setIsTaskModalOpen(true);
              }}
            />
          ))
        )}
      </div>

      {/* Modals */}
      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        defaultDate={selectedDate}
        taskToEdit={taskToEdit}
        onTaskSaved={refreshDatePlan}
      />

      <CopyPlanModal
        isOpen={isCopyModalOpen}
        onClose={() => setIsCopyModalOpen(false)}
        targetDate={selectedDate}
        onCopied={refreshDatePlan}
      />

      <RecurringRulesModal
        isOpen={isRecurringModalOpen}
        onClose={() => setIsRecurringModalOpen(false)}
        onRulesChanged={refreshDatePlan}
      />
    </div>
  );
};
