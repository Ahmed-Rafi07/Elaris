import React from 'react';
import { ProjectTask, ProjectTaskStatus, TaskType } from '@/types';
import { Badge } from '@/ui/Badge';
import { CheckCircle2, ArrowRight, ArrowLeft, Plus } from 'lucide-react';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';

interface ProjectKanbanProps {
  tasks: ProjectTask[];
  onTasksChanged: () => void;
  onAddTask: (status: ProjectTaskStatus) => void;
}

export const ProjectKanban: React.FC<ProjectKanbanProps> = ({
  tasks,
  onTasksChanged,
  onAddTask,
}) => {
  const { success, error } = useToast();

  const columns: Array<{ id: ProjectTaskStatus; label: string }> = [
    { id: 'backlog', label: 'Backlog' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'completed', label: 'Completed' },
  ];

  const handleMoveStatus = async (task: ProjectTask, nextStatus: ProjectTaskStatus) => {
    try {
      await api.updateProjectTask(task.id, { status: nextStatus });
      success(`Task moved to ${nextStatus.replace('_', ' ')}`);
      onTasksChanged();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update task status', e.message);
    }
  };

  const typeBadges: Record<TaskType, { label: string; color: string }> = {
    feature: { label: 'Feature', color: '#A3E635' },
    bug: { label: 'Bug', color: '#FB7185' },
    improvement: { label: 'Improvement', color: '#7DD3FC' },
    research: { label: 'Research', color: '#C084FC' },
    documentation: { label: 'Docs', color: '#FBBF24' },
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {columns.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);

        return (
          <div
            key={col.id}
            className="flex flex-col rounded-2xl bg-white/[0.02] border border-white/[0.06] p-4 min-h-[300px]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06] mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white tracking-tight">
                  {col.label}
                </span>
                <span className="text-xs font-mono text-neutral-400 bg-white/[0.05] px-2 py-0.5 rounded-full">
                  {colTasks.length}
                </span>
              </div>

              <button
                onClick={() => onAddTask(col.id)}
                className="text-neutral-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors"
                title={`Add task to ${col.label}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Task Cards */}
            <div className="flex-1 space-y-2.5 overflow-y-auto">
              {colTasks.length === 0 ? (
                <div className="h-28 flex items-center justify-center text-xs text-neutral-500 italic">
                  No tasks in {col.label}
                </div>
              ) : (
                colTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:border-white/10 transition-all text-left space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-white leading-snug">
                        {t.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border"
                        style={{
                          color: typeBadges[t.task_type].color,
                          borderColor: `${typeBadges[t.task_type].color}40`,
                          backgroundColor: `${typeBadges[t.task_type].color}15`,
                        }}
                      >
                        {typeBadges[t.task_type].label}
                      </span>

                      <Badge priority={t.priority} />
                    </div>

                    {/* Move Status Controls */}
                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                      {col.id !== 'backlog' ? (
                        <button
                          onClick={() =>
                            handleMoveStatus(
                              t,
                              col.id === 'completed' ? 'in_progress' : 'backlog'
                            )
                          }
                          className="text-neutral-500 hover:text-white text-xs flex items-center gap-1 transition-colors"
                          title="Move Left"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <span>Back</span>
                        </button>
                      ) : (
                        <div />
                      )}

                      {col.id !== 'completed' ? (
                        <button
                          onClick={() =>
                            handleMoveStatus(
                              t,
                              col.id === 'backlog' ? 'in_progress' : 'completed'
                            )
                          }
                          className="text-[#A3E635] hover:text-[#BEF264] text-xs flex items-center gap-1 font-medium transition-colors"
                          title="Advance Status"
                        >
                          <span>Advance</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono text-[#A3E635] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Done
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
