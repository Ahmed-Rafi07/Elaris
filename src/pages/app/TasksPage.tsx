import React, { useState, useMemo, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Task } from '@/types';
import {
  useAllTasks,
  useCategories,
  useInvalidateWorkspace,
} from '@/hooks/useWorkspaceData';
import { TaskItem } from '@/components/planner/TaskItem';
import { TaskFormModal } from '@/components/planner/TaskFormModal';
import { TaskListSkeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Plus, Search, ListTodo } from 'lucide-react';
import { getTodayDateString, formatFriendlyDate } from '@/lib/utils';

export const TasksPage: React.FC = () => {
  const { user, profile } = useAuth();
  const todayStr = getTodayDateString(profile?.timezone);
  const { invalidateTasksAndPlans } = useInvalidateWorkspace();

  const tasksQuery = useAllTasks(user?.id);
  const categoriesQuery = useCategories(user?.id);

  const tasks = tasksQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'incomplete' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);

  const refreshTasks = useCallback(() => {
    invalidateTasksAndPlans(user?.id);
  }, [invalidateTasksAndPlans, user?.id]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesDesc = t.description?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc) return false;
      }

      if (statusFilter === 'incomplete' && t.is_completed) return false;
      if (statusFilter === 'completed' && !t.is_completed) return false;

      if (categoryFilter !== 'all' && t.category_id !== categoryFilter) return false;

      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;

      return true;
    });
  }, [tasks, searchQuery, statusFilter, categoryFilter, priorityFilter]);

  // Group filtered tasks by plan_date
  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Task[]>();
    for (const t of filteredTasks) {
      const d = t.plan_date;
      const list = groups.get(d) || [];
      list.push(t);
      groups.set(d, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredTasks]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            All Tasks
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Browse, filter, and manage your complete historical and upcoming task catalog.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setTaskToEdit(null);
            setIsModalOpen(true);
          }}
        >
          New Task
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <GlassCard className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="md:col-span-2">
            <Input
              placeholder="Search tasks by keyword..."
              leftIcon={<Search className="w-4 h-4" />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Status Tabs */}
          <div className="flex rounded-xl bg-white/[0.04] p-1 border border-white/10">
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${
                statusFilter === 'all' ? 'bg-white/20 text-white font-semibold' : 'text-neutral-400'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('incomplete')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${
                statusFilter === 'incomplete'
                  ? 'bg-white/20 text-white font-semibold'
                  : 'text-neutral-400'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter('completed')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${
                statusFilter === 'completed'
                  ? 'bg-white/20 text-white font-semibold'
                  : 'text-neutral-400'
              }`}
            >
              Done
            </button>
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-[#0D1117] text-[#F4F6F8] text-xs px-3 py-2 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Priority Dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-[#0D1117] text-[#F4F6F8] text-xs px-3 py-2 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
        </div>
      </GlassCard>

      {/* Grouped Task List */}
      <div className="space-y-6">
        {tasksQuery.isPending && tasksQuery.data === undefined ? (
          <TaskListSkeleton />
        ) : tasksQuery.isError && tasksQuery.data === undefined ? (
          <QueryErrorState
            title="Could not load task catalog"
            message="Failed to fetch your task history."
            onRetry={() => tasksQuery.refetch()}
          />
        ) : groupedByDate.length === 0 ? (
          <GlassCard className="p-12 text-center flex flex-col items-center justify-center">
            <ListTodo className="w-8 h-8 stroke-1 text-neutral-600 mb-2" />
            <p className="text-sm font-medium text-white">No tasks match your criteria</p>
            <p className="text-xs text-neutral-500 mt-0.5">Try clearing your filters or create a new task.</p>
          </GlassCard>
        ) : (
          groupedByDate.map(([date, dateTasks]) => (
            <div key={date} className="space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs font-mono font-semibold text-neutral-300">
                  {formatFriendlyDate(date)}
                </span>
                <span className="text-xs font-mono text-neutral-500">
                  ({dateTasks.filter((t) => t.is_completed).length}/{dateTasks.length})
                </span>
              </div>

              <div className="space-y-2">
                {dateTasks.map((t) => (
                  <TaskItem
                    key={t.id}
                    task={t}
                    onUpdated={refreshTasks}
                    onDeleted={refreshTasks}
                    onEdit={(task) => {
                      setTaskToEdit(task);
                      setIsModalOpen(true);
                    }}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <TaskFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultDate={todayStr}
        taskToEdit={taskToEdit}
        onTaskSaved={refreshTasks}
      />
    </div>
  );
};
