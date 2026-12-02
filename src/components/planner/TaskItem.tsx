import React, { useState } from 'react';
import { Clock, MoreVertical, Edit2, Calendar, Trash2, Check, Target } from 'lucide-react';
import { Task } from '@/types';
import { Badge } from '@/ui/Badge';
import { formatTime, cn, shiftDateString } from '@/lib/utils';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';

interface TaskItemProps {
  task: Task;
  onUpdated: (task: Task) => void;
  onDeleted: (taskId: string) => void;
  onEdit: (task: Task) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({ task, onUpdated, onDeleted, onEdit }) => {
  const { success, error } = useToast();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const handleToggleComplete = async () => {
    setIsToggling(true);
    try {
      const nextState = !task.is_completed;
      const updated = await api.updateTask(task.id, {
        is_completed: nextState,
        actual_value: nextState && task.target_value ? task.target_value : task.actual_value,
      });
      onUpdated(updated);
      window.dispatchEvent(new Event('lifesync-data-changed'));

      if (nextState) {
        window.dispatchEvent(new CustomEvent('lifesync-task-completed', { detail: { task: updated } }));
      } else {
        success('Task reopened');
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update task', e.message);
    } finally {
      setIsToggling(false);
    }
  };

  const handleIncrementProgress = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!task.target_value) return;

    const current = task.actual_value || 0;
    const nextVal = current + 1;
    const isNowDone = nextVal >= task.target_value;

    try {
      const updated = await api.updateTask(task.id, {
        actual_value: nextVal,
        is_completed: isNowDone,
      });
      onUpdated(updated);
      window.dispatchEvent(new Event('lifesync-data-changed'));
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update progress', e.message);
    }
  };

  const handleRescheduleTomorrow = async () => {
    setIsMenuOpen(false);
    const tomorrow = shiftDateString(task.plan_date, 1);
    try {
      const updated = await api.updateTask(task.id, {
        plan_date: tomorrow,
        rescheduled_from: task.plan_date,
      });
      onUpdated(updated);
      window.dispatchEvent(new Event('lifesync-data-changed'));
      success('Rescheduled to ' + tomorrow);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to reschedule task', e.message);
    }
  };

  const handleDelete = async () => {
    setIsMenuOpen(false);
    if (confirm(`Delete "${task.title}"?`)) {
      try {
        await api.deleteTask(task.id);
        onDeleted(task.id);
        window.dispatchEvent(new Event('lifesync-data-changed'));
        success('Task removed');
      } catch (err: unknown) {
        const e = err as Error;
        error('Failed to delete task', e.message);
      }
    }
  };

  return (
    <div
      className={cn(
        'group relative flex items-start gap-3 p-3.5 rounded-xl border transition-all duration-200',
        task.is_completed
          ? 'bg-[#080808]/80 border-[#292929] opacity-75'
          : 'bg-[#101010] border-[#292929] hover:bg-[#141414] hover:border-[#3A3A3A]'
      )}
    >
      {/* GitHub-style Checkbox */}
      <button
        type="button"
        disabled={isToggling}
        onClick={handleToggleComplete}
        className="mt-0.5 flex-shrink-0 focus:outline-none"
        aria-label={task.is_completed ? 'Mark task incomplete' : 'Mark task complete'}
      >
        <div
          className={cn(
            'w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-150',
            task.is_completed
              ? 'bg-[#238636] border-[#238636] text-white shadow-[0_0_8px_rgba(35,134,54,0.35)]'
              : 'bg-[#101010] border-[#292929] hover:border-[#484848] text-transparent'
          )}
        >
          <Check
            className={cn(
              'w-3.5 h-3.5 stroke-[3] text-white transition-transform duration-150',
              task.is_completed ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
            )}
          />
        </div>
      </button>

      {/* Task Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={cn(
              'text-sm font-medium transition-all leading-snug',
              task.is_completed ? 'text-[#737373] line-through' : 'text-[#F5F5F5]'
            )}
          >
            {task.title}
          </span>

          {/* Accessibility status badge */}
          {task.is_completed && (
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#238636]/15 text-[#3fb950] border border-[#238636]/30 select-none">
              Done
            </span>
          )}
        </div>

        {task.description && (
          <p className="text-xs text-[#A1A1A1] mt-1 line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        )}

        {/* Badges / Metadata */}
        <div className="flex items-center gap-2 mt-2.5 flex-wrap">
          {task.category && (
            <Badge color={task.category.color}>{task.category.name}</Badge>
          )}

          <Badge priority={task.priority} />

          {task.scheduled_time && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A1A1A1] bg-[#080808] px-2 py-0.5 rounded-md border border-[#292929]">
              <Clock className="w-3 h-3 text-[#737373]" />
              {formatTime(task.scheduled_time)}
            </span>
          )}

          {task.estimated_duration_minutes > 0 && (
            <span className="text-[11px] font-mono text-[#737373]">
              {task.estimated_duration_minutes}m
            </span>
          )}

          {/* Measurable Target indicator & Quick Increment */}
          {task.target_value && (
            <button
              onClick={handleIncrementProgress}
              title="Click to increment progress"
              className={cn(
                'inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-md border transition-all',
                task.is_completed
                  ? 'bg-[#238636]/10 text-[#3fb950] border-[#238636]/30'
                  : 'bg-[#141414] text-[#A1A1A1] border-[#292929] hover:border-[#3A3A3A] hover:text-[#F5F5F5]'
              )}
            >
              <Target className="w-3 h-3 text-[#238636]" />
              <span>
                {task.actual_value || 0}/{task.target_value} {task.target_unit || 'units'}
              </span>
            </button>
          )}

          {task.rescheduled_from && (
            <span className="text-[10px] font-mono text-[#EAB308] bg-[#EAB308]/10 px-1.5 py-0.5 rounded border border-[#EAB308]/20">
              Rescheduled
            </span>
          )}
        </div>
      </div>

      {/* Action Menu button */}
      <div className="relative">
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="text-[#737373] hover:text-[#F5F5F5] p-1 rounded-lg hover:bg-[#181818] transition-colors"
          aria-label="Task options"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {isMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setIsMenuOpen(false)}
            />
            <div className="absolute right-0 top-7 z-30 w-44 rounded-xl bg-[#181818] border border-[#292929] shadow-2xl p-1 text-xs text-[#F5F5F5] animate-scale-in">
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onEdit(task);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#202020] text-left transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5 text-[#A1A1A1]" />
                <span>Edit details</span>
              </button>
              <button
                onClick={handleRescheduleTomorrow}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#202020] text-left transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-[#A1A1A1]" />
                <span>Move to tomorrow</span>
              </button>
              <div className="my-1 border-t border-[#292929]" />
              <button
                onClick={handleDelete}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-500/10 text-red-400 text-left transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete task</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
