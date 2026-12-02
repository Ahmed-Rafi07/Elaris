import React, { useState } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { TaskItem } from '@/components/planner/TaskItem';
import { Task } from '@/types';
import { ListTodo, ArrowRight } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Skeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';

interface TodayTaskListProps {
  tasks: Task[];
  todayDate: string;
  onTasksChanged: () => void;
  onEditTask: (task: Task) => void;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

export const TodayTaskList: React.FC<TodayTaskListProps> = ({
  tasks,
  todayDate,
  onTasksChanged,
  onEditTask,
  isLoading = false,
  isError = false,
  onRetry,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [quickTitle, setQuickTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !user?.id) return;

    setIsSubmitting(true);
    try {
      await api.createTask({
        user_id: user.id,
        plan_date: todayDate,
        title: quickTitle.trim(),
        priority: 'medium',
        is_completed: false,
        estimated_duration_minutes: 30,
        actual_value: 0,
        sort_order: tasks.length + 1,
      });
      setQuickTitle('');
      success('Task added to today');
      window.dispatchEvent(new Event('lifesync-data-changed'));
      onTasksChanged();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create task', e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <GlassCard className="p-6 flex flex-col h-full">
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
        <div className="flex items-center gap-2">
          <ListTodo className="w-4 h-4 text-[#E8CFA5]" />
          <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">Today's Focus</h3>
          <span className="text-xs font-mono text-[#A6A19B] bg-white/[0.05] px-2 py-0.5 rounded-full border border-white/[0.06]">
            {tasks.filter((t) => t.is_completed).length}/{tasks.length}
          </span>
        </div>

        <NavLink
          to="/app/today"
          className="text-xs text-[#A6A19B] hover:text-[#F5F2ED] flex items-center gap-1 transition-colors"
        >
          <span>Open My Day</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      {/* Inline Quick Add Input */}
      <form onSubmit={handleQuickAdd} className="mb-4">
        <div className="relative flex items-center">
          <input
            type="text"
            placeholder="Quick-add a task for today (Press Enter)..."
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            disabled={isSubmitting}
            className="w-full pl-3.5 pr-20 py-2.5 bg-white/[0.03] hover:bg-white/[0.05] focus:bg-white/[0.06] border border-white/10 rounded-xl text-sm text-[#F5F2ED] placeholder-[#77716A] outline-none focus:border-[#E8CFA5]/60 transition-all"
          />
          <div className="absolute right-1.5">
            <Button
              size="sm"
              variant="primary"
              type="submit"
              isLoading={isSubmitting}
              className="text-xs px-2.5 py-1"
            >
              Add
            </Button>
          </div>
        </div>
      </form>

      {/* Tasks List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[360px] pr-1">
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center gap-3">
                <Skeleton className="w-5 h-5 rounded-md flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="w-3/4 h-4" />
                  <Skeleton className="w-1/2 h-3" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <QueryErrorState
            title="Could not load today's tasks"
            message="Unable to fetch tasks right now."
            onRetry={onRetry}
          />
        ) : tasks.length === 0 ? (
          <div className="text-center py-10 flex flex-col items-center justify-center text-[#77716A]">
            <ListTodo className="w-8 h-8 stroke-1 text-[#77716A] mb-2" />
            <p className="text-sm font-medium text-[#A6A19B]">No tasks planned for today</p>
            <p className="text-xs text-[#77716A] mt-0.5 max-w-xs">
              Define your high-impact priorities above to build momentum.
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onUpdated={onTasksChanged}
              onDeleted={onTasksChanged}
              onEdit={onEditTask}
            />
          ))
        )}
      </div>
    </GlassCard>
  );
};
