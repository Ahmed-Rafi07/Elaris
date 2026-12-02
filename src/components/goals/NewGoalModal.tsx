import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { Goal } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NewGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (goal: Goal) => void;
}

export const NewGoalModal: React.FC<NewGoalModalProps> = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career');
  const [metricName, setMetricName] = useState('problems');
  const [targetValue, setTargetValue] = useState(100);
  const [targetDate, setTargetDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user?.id) return;

    setIsLoading(true);
    try {
      const created = await api.createGoal({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        metric_name: metricName.trim() || 'units',
        target_value: Number(targetValue),
        current_value: 0,
        target_date: targetDate || undefined,
        status: 'in_progress',
      });

      success('Goal created');
      onCreated(created);
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create goal', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Measurable Goal"
      description="Define an overarching milestone, qualification, or achievement target."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Goal Title *"
          placeholder="e.g. Master 150 Hard Graph Problems"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="Coding">Coding</option>
              <option value="Academics">Academics</option>
              <option value="Projects">Projects</option>
              <option value="Career">Career</option>
              <option value="Fitness">Fitness</option>
              <option value="Personal">Personal</option>
            </select>
          </div>

          <Input
            label="Target Date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Target Value"
            type="number"
            min={1}
            value={targetValue}
            onChange={(e) => setTargetValue(parseInt(e.target.value, 10) || 100)}
            required
          />

          <Input
            label="Metric Unit"
            placeholder="problems, hours, books"
            value={metricName}
            onChange={(e) => setMetricName(e.target.value)}
            required
          />
        </div>

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Description</label>
          <textarea
            rows={2}
            placeholder="Why this goal matters and what success looks like..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-white/[0.04] text-sm p-3 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50 text-white placeholder-neutral-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            Create Goal
          </Button>
        </div>
      </form>
    </Modal>
  );
};
