import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { Project, ProjectStatus } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getTodayDateString } from '@/lib/utils';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (project: Project) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const today = getTodayDateString();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('in_progress');
  const [startDate, setStartDate] = useState(today);
  const [targetDate, setTargetDate] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [deployUrl, setDeployUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user?.id) return;

    setIsLoading(true);
    try {
      const created = await api.createProject({
        user_id: user.id,
        name: name.trim(),
        description: description.trim() || undefined,
        status,
        start_date: startDate || undefined,
        target_date: targetDate || undefined,
        repository_url: repoUrl.trim() || undefined,
        deployment_url: deployUrl.trim() || undefined,
        color: '#A3E635',
      });

      success('Project initialized');
      onCreated(created);
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create project', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Project"
      description="Track milestones, tasks, repository links, and execution progress."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Project Name *"
          placeholder="e.g. Distributed Consensus Engine"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-[#A1A1A1]">Description</label>
          <textarea
            rows={2}
            placeholder="High-level architecture, goals, tech stack..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-[#101010] text-sm p-3 rounded-xl border border-[#292929] outline-none focus:border-[#484848] text-[#F5F5F5] placeholder-[#737373] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <Input
            label="Target Deadline"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Repository URL (Optional)"
            placeholder="https://github.com/..."
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
          />

          <Input
            label="Deployment URL (Optional)"
            placeholder="https://your-app.vercel.app"
            value={deployUrl}
            onChange={(e) => setDeployUrl(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            Create Project
          </Button>
        </div>
      </form>
    </Modal>
  );
};
