import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NewModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: string;
  onCreated: () => void;
}

export const NewModuleModal: React.FC<NewModuleModalProps> = ({
  isOpen,
  onClose,
  subjectId,
  onCreated,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user?.id || !subjectId) return;

    setIsLoading(true);
    try {
      await api.createModule({
        user_id: user.id,
        subject_id: subjectId,
        name: name.trim(),
        sort_order: 1,
      });

      success('Module added');
      setName('');
      onCreated();
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create module', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Module / Unit"
      description="Divide your subject into structured thematic units."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Module Title *"
          placeholder="e.g. Unit 2: Storage Engines & LSM Trees"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            Add Module
          </Button>
        </div>
      </form>
    </Modal>
  );
};
