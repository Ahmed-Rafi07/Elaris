import React, { useState, useEffect } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { CodingPlatform } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getTodayDateString } from '@/lib/utils';

interface ActivityLoggerModalProps {
  isOpen: boolean;
  onClose: () => void;
  platforms: CodingPlatform[];
  defaultPlatformId?: string;
  onActivityLogged: () => void;
}

export const ActivityLoggerModal: React.FC<ActivityLoggerModalProps> = ({
  isOpen,
  onClose,
  platforms,
  defaultPlatformId,
  onActivityLogged,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const today = getTodayDateString();

  const [platformId, setPlatformId] = useState(defaultPlatformId || '');
  const [entryDate, setEntryDate] = useState(today);
  const [metricName, setMetricName] = useState('problems_solved');
  const [metricValue, setMetricValue] = useState<number>(1);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (defaultPlatformId) {
      setPlatformId(defaultPlatformId);
    } else if (platforms.length > 0 && !platformId) {
      setPlatformId(platforms[0].id);
    }
  }, [defaultPlatformId, platforms, platformId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!platformId || !user?.id) {
      error('Please select a coding platform');
      return;
    }

    setIsLoading(true);
    try {
      await api.recordPlatformActivity({
        user_id: user.id,
        platform_id: platformId,
        entry_date: entryDate,
        metric_name: metricName,
        metric_value: Number(metricValue),
        notes: notes.trim() || undefined,
        is_verified: false,
      });

      success('Coding activity recorded');
      onActivityLogged();
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to log activity', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Coding Practice"
      description="Log practice sessions, problems solved, or commits."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Platform *</label>
          <select
            value={platformId}
            onChange={(e) => setPlatformId(e.target.value)}
            className="w-full bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            required
          >
            {platforms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.daily_target_value} {p.daily_target_unit}/day)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Date"
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            required
          />

          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-300">Activity Metric</label>
            <select
              value={metricName}
              onChange={(e) => setMetricName(e.target.value)}
              className="w-full bg-[#0D1117] text-[#F4F6F8] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
            >
              <option value="problems_solved">Problems Solved</option>
              <option value="minutes_practiced">Minutes Practiced</option>
              <option value="commits_recorded">Commits</option>
              <option value="pr_count">Pull Requests</option>
            </select>
          </div>
        </div>

        <Input
          label="Value / Quantity *"
          type="number"
          min={1}
          step={1}
          value={metricValue}
          onChange={(e) => setMetricValue(parseFloat(e.target.value) || 1)}
          required
        />

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-neutral-300">Notes or Problems (Optional)</label>
          <textarea
            rows={2}
            placeholder="e.g. Solved LeetCode 200 (Number of Islands) using BFS"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-white/[0.04] text-sm p-3 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50 text-white placeholder-neutral-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            Record Activity
          </Button>
        </div>
      </form>
    </Modal>
  );
};
