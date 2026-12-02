import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { Habit } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NewHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (habit: Habit) => void;
}

export const NewHabitModal: React.FC<NewHabitModalProps> = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekdays' | 'weekly'>('daily');
  const [targetDays, setTargetDays] = useState(7);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user?.id) return;

    setIsLoading(true);
    try {
      const created = await api.createHabit({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || undefined,
        frequency,
        target_days_per_week: Number(targetDays),
        color: '#A3E635',
        is_archived: false,
      });

      success('Habit created');
      onCreated(created);
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create habit', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Daily Habit"
      description="Build sustainable routines through atomic daily consistency."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Habit Title *"
          placeholder="e.g. Read Research Papers (30 Mins)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => {
                const freq = e.target.value as 'daily' | 'weekdays' | 'weekly';
                setFrequency(freq);
                if (freq === 'weekdays') setTargetDays(5);
                else if (freq === 'weekly') setTargetDays(1);
                else setTargetDays(7);
              }}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="daily">Every Day</option>
              <option value="weekdays">Selected Weekdays (Mon-Fri)</option>
              <option value="weekly">Weekly Target</option>
            </select>
          </div>

          <Input
            label="Target Days Per Week"
            type="number"
            min={1}
            max={7}
            value={targetDays}
            onChange={(e) => setTargetDays(parseInt(e.target.value, 10) || 7)}
            required
          />
        </div>

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Description / Intention</label>
          <textarea
            rows={2}
            placeholder="When, where, and what specific action will you take?"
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
            Create Habit
          </Button>
        </div>
      </form>
    </Modal>
  );
};
