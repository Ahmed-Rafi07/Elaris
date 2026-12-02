import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NewTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  moduleId: string;
  onCreated: () => void;
}

export const NewTopicModal: React.FC<NewTopicModalProps> = ({
  isOpen,
  onClose,
  moduleId,
  onCreated,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [title, setTitle] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);
  const [confidence, setConfidence] = useState(3);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user?.id || !moduleId) return;

    setIsLoading(true);
    try {
      await api.createTopic({
        user_id: user.id,
        module_id: moduleId,
        title: title.trim(),
        status: 'not_started',
        confidence_level: confidence,
        estimated_minutes: Number(estimatedMinutes),
        notes: notes.trim() || undefined,
        sort_order: 1,
      });

      success('Topic added');
      setTitle('');
      setNotes('');
      onCreated();
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create topic', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Specific Topic"
      description="Add a concrete topic, chapter, or revision item."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Topic Title *"
          placeholder="e.g. Write-Ahead Logging & Write Amplification"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Estimated Minutes"
            type="number"
            min={15}
            step={15}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(parseInt(e.target.value, 10) || 60)}
          />

          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Initial Confidence (1-5)</label>
            <select
              value={confidence}
              onChange={(e) => setConfidence(parseInt(e.target.value, 10))}
              className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value={1}>1 - Novice / Unfamiliar</option>
              <option value={2}>2 - Basic Awareness</option>
              <option value={3}>3 - Moderate Understanding</option>
              <option value={4}>4 - High Proficiency</option>
              <option value={5}>5 - Mastery / Exam Ready</option>
            </select>
          </div>
        </div>

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Study Notes or Formulas</label>
          <textarea
            rows={2}
            placeholder="Key concepts, page references, or reminders..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-white/[0.04] text-sm p-3 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50 text-white placeholder-neutral-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            Add Topic
          </Button>
        </div>
      </form>
    </Modal>
  );
};
