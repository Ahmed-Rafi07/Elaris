import React, { useState } from 'react';
import { Modal } from '@/ui/Modal';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Copy, ArrowRight, Calendar } from 'lucide-react';
import { shiftDateString } from '@/lib/utils';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface CopyPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetDate: string;
  onCopied: () => void;
}

export const CopyPlanModal: React.FC<CopyPlanModalProps> = ({
  isOpen,
  onClose,
  targetDate,
  onCopied,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const yesterday = shiftDateString(targetDate, -1);
  const [sourceDate, setSourceDate] = useState<string>(yesterday);
  const [isLoading, setIsLoading] = useState(false);

  const handleCopy = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const copied = await api.copyTasksFromDate(user.id, sourceDate, targetDate);
      if (copied.length === 0) {
        error(`No tasks found on ${sourceDate} to copy`);
      } else {
        success(`Successfully copied ${copied.length} task(s) to ${targetDate}`);
        window.dispatchEvent(new Event('lifesync-data-changed'));
        onCopied();
        onClose();
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to copy tasks', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMoveUnfinished = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const moved = await api.moveUnfinishedTasks(user.id, sourceDate, targetDate);
      if (moved.length === 0) {
        error(`No unfinished tasks found on ${sourceDate}`);
      } else {
        success(`Moved ${moved.length} unfinished task(s) to ${targetDate}`);
        window.dispatchEvent(new Event('lifesync-data-changed'));
        onCopied();
        onClose();
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to move tasks', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Import or Reschedule Tasks"
      description="Copy previous task templates or carry over unfinished work."
      maxWidth="md"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <Calendar className="w-5 h-5 text-[#A3E635] flex-shrink-0" />
          <div className="flex-1">
            <span className="text-xs text-neutral-400">Target Planning Date</span>
            <div className="text-sm font-semibold text-white font-mono">{targetDate}</div>
          </div>
        </div>

        <Input
          label="Source Date to Copy / Move From"
          type="date"
          value={sourceDate}
          onChange={(e) => setSourceDate(e.target.value)}
        />

        <div className="space-y-3 pt-2">
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-medium text-white">Copy All Tasks As New Instances</h4>
              <p className="text-xs text-neutral-400 mt-0.5">
                Duplicates tasks for {targetDate}. Leaves historical records intact.
              </p>
            </div>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Copy className="w-3.5 h-3.5" />}
              isLoading={isLoading}
              onClick={handleCopy}
            >
              Copy
            </Button>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-medium text-white">Carry Over Unfinished Tasks</h4>
              <p className="text-xs text-neutral-400 mt-0.5">
                Moves incomplete tasks from {sourceDate} to {targetDate}.
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<ArrowRight className="w-3.5 h-3.5" />}
              isLoading={isLoading}
              onClick={handleMoveUnfinished}
            >
              Move
            </Button>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
};
