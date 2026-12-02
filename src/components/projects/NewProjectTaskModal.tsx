import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { ProjectTask, ProjectTaskStatus, TaskType, Priority } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NewProjectTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  defaultStatus?: ProjectTaskStatus;
  onCreated: (task: ProjectTask) => void;
}

export const NewProjectTaskModal: React.FC<NewProjectTaskModalProps> = ({
  isOpen,
  onClose,
  projectId,
  defaultStatus = 'backlog',
  onCreated,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [title, setTitle] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('feature');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<ProjectTaskStatus>(defaultStatus);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user?.id || !projectId) return;

    setIsLoading(true);
    try {
      const created = await api.createProjectTask({
        user_id: user.id,
        project_id: projectId,
        title: title.trim(),
        task_type: taskType,
        status,
        priority,
      });

      success('Project task created');
      onCreated(created);
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create project task', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Project Task"
      description="Add an engineering task, bug fix, or research item."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Task Title *"
          placeholder="e.g. Implement AVX-512 vector distance kernel"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Task Type</label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as TaskType)}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="feature">Feature</option>
              <option value="bug">Bug</option>
              <option value="improvement">Improvement</option>
              <option value="research">Research</option>
              <option value="documentation">Documentation</option>
            </select>
          </div>

          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Initial State</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectTaskStatus)}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="backlog">Backlog</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            Create Task
          </Button>
        </div>
      </form>
    </Modal>
  );
};
