import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NewSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export const NewSubjectModal: React.FC<NewSubjectModalProps> = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [semester, setSemester] = useState('Current');
  const [description, setDescription] = useState('');
  const [targetHours, setTargetHours] = useState(40);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user?.id) return;

    setIsLoading(true);
    try {
      await api.createSubject({
        user_id: user.id,
        name: name.trim(),
        code: code.trim() || undefined,
        semester: semester.trim() || 'Current',
        description: description.trim() || undefined,
        target_study_hours: Number(targetHours),
        color: '#7DD3FC',
        is_archived: false,
      });

      success('Subject created');
      onCreated();
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create subject', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Academic Subject"
      description="Add a new course or subject to your curriculum."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Subject Name *"
          placeholder="e.g. Distributed Systems & Cloud Architecture"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Subject Code"
            placeholder="e.g. CS-402"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />

          <Input
            label="Semester / Term"
            placeholder="e.g. Fall 2026, Sem 4"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
          />
        </div>

        <Input
          label="Target Study Hours"
          type="number"
          min={5}
          value={targetHours}
          onChange={(e) => setTargetHours(parseInt(e.target.value, 10) || 40)}
        />

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Description (Optional)</label>
          <textarea
            rows={2}
            placeholder="Syllabus scope, learning goals, exam details..."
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
            Create Subject
          </Button>
        </div>
      </form>
    </Modal>
  );
};
