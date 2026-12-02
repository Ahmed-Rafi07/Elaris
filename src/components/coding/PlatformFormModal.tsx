import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { CodingPlatform } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface PlatformFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlatformCreated: (platform: CodingPlatform) => void;
}

export const PlatformFormModal: React.FC<PlatformFormModalProps> = ({
  isOpen,
  onClose,
  onPlatformCreated,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [name, setName] = useState('');
  const [platformUrl, setPlatformUrl] = useState('');
  const [username, setUsername] = useState('');
  const [targetValue, setTargetValue] = useState(2);
  const [targetUnit, setTargetUnit] = useState('problems');
  const [trackingCategory, setTrackingCategory] = useState('practice');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user?.id) return;

    setIsSubmitting(true);
    try {
      const created = await api.createPlatform({
        user_id: user.id,
        name: name.trim(),
        slug: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        platform_url: platformUrl.trim() || undefined,
        username: username.trim() || undefined,
        tracking_category: trackingCategory,
        tracking_method: 'manual',
        daily_target_value: Number(targetValue),
        daily_target_unit: targetUnit.trim() || 'problems',
        is_active: true,
      });

      success('Platform configured successfully');
      onPlatformCreated(created);
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create platform', e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Coding Platform"
      description="Configure a new platform or custom coding challenge tracker."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Platform Name *"
          placeholder="e.g. Codeforces, Kaggle, HackerRank"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <Input
          label="Platform URL"
          placeholder="https://..."
          value={platformUrl}
          onChange={(e) => setPlatformUrl(e.target.value)}
        />

        <Input
          label="Your Username / Handle"
          placeholder="e.g. alex_coder"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Daily Target Amount"
            type="number"
            min={1}
            value={targetValue}
            onChange={(e) => setTargetValue(parseInt(e.target.value, 10) || 1)}
            required
          />

          <Input
            label="Target Metric Unit"
            placeholder="problems, commits, hrs"
            value={targetUnit}
            onChange={(e) => setTargetUnit(e.target.value)}
            required
          />
        </div>

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Tracking Category</label>
          <select
            value={trackingCategory}
            onChange={(e) => setTrackingCategory(e.target.value)}
            className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
          >
            <option value="practice">Algorithm & Problem Solving</option>
            <option value="projects">Development & Commits</option>
            <option value="open_source">Open Source Contributions</option>
            <option value="data_science">Kaggle & Data Science</option>
          </select>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isSubmitting}>
            Add Platform
          </Button>
        </div>
      </form>
    </Modal>
  );
};
