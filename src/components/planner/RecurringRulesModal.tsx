import React, { useState, useEffect } from 'react';
import { Modal } from '@/ui/Modal';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Plus, Trash2, Repeat, Clock } from 'lucide-react';
import { RecurringTaskRule, RecurrenceFrequency, Priority } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface RecurringRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRulesChanged?: () => void;
}

export const RecurringRulesModal: React.FC<RecurringRulesModalProps> = ({
  isOpen,
  onClose,
  onRulesChanged,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [rules, setRules] = useState<RecurringTaskRule[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  // New Rule Form State
  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('daily');
  const [priority, setPriority] = useState<Priority>('medium');
  const [duration, setDuration] = useState(30);
  const [time, setTime] = useState('09:00');

  const loadRules = async () => {
    if (!user?.id) return;
    try {
      const data = await api.getRecurringRules(user.id);
      setRules(data);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isOpen && user?.id) {
      loadRules();
    }
  }, [isOpen, user?.id]);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user?.id) return;

    try {
      const daysOfWeek =
        frequency === 'weekdays'
          ? [1, 2, 3, 4, 5]
          : frequency === 'daily'
          ? [0, 1, 2, 3, 4, 5, 6]
          : [1]; // default monday for weekly

      await api.createRecurringRule({
        user_id: user.id,
        title: title.trim(),
        priority,
        frequency,
        days_of_week: daysOfWeek,
        estimated_duration_minutes: duration,
        scheduled_time: time || undefined,
        is_active: true,
      });

      success('Recurring rule created');
      setTitle('');
      setIsCreating(false);
      await loadRules();
      window.dispatchEvent(new Event('lifesync-data-changed'));
      onRulesChanged?.();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create recurring rule', e.message);
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (confirm('Delete this recurring rule?')) {
      try {
        await api.deleteRecurringRule(id);
        success('Recurring rule removed');
        await loadRules();
        window.dispatchEvent(new Event('lifesync-data-changed'));
        onRulesChanged?.();
      } catch (err: unknown) {
        const e = err as Error;
        error('Failed to delete rule', e.message);
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Recurring Task Rules"
      description="Automate tasks that repeat daily, on weekdays, or weekly."
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* Existing Rules List */}
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {rules.length === 0 ? (
            <div className="text-center py-6 text-neutral-500 text-sm">
              No recurring task rules configured yet.
            </div>
          ) : (
            rules.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <Repeat className="w-4 h-4 text-[#A3E635]" />
                  <div>
                    <h5 className="text-sm font-medium text-white">{r.title}</h5>
                    <div className="flex items-center gap-2 text-xs text-neutral-400 mt-0.5">
                      <span className="capitalize text-[#A3E635]">{r.frequency}</span>
                      {r.scheduled_time && (
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-neutral-500" />
                          {r.scheduled_time}
                        </span>
                      )}
                      <span>{r.estimated_duration_minutes}m</span>
                    </div>
                  </div>
                </div>

                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDeleteRule(r.id)}
                  className="text-neutral-500 hover:text-[#FB7185]"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))
          )}
        </div>

        {/* Create Rule Toggle / Form */}
        {!isCreating ? (
          <Button
            variant="secondary"
            className="w-full"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreating(true)}
          >
            Add Recurring Rule
          </Button>
        ) : (
          <form
            onSubmit={handleCreateRule}
            className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3"
          >
            <h5 className="text-xs font-semibold text-white uppercase tracking-wider">
              New Recurrence Definition
            </h5>

            <Input
              label="Task Title *"
              placeholder="e.g. Daily LeetCode practice"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-neutral-300">Frequency</label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                  className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3 py-2 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
                >
                  <option value="daily">Every Day</option>
                  <option value="weekdays">Selected Weekdays (Mon-Fri)</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-neutral-300">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="bg-[#0D1117] text-[#F4F6F8] text-sm px-3 py-2 rounded-xl border border-white/10 outline-none focus:border-[#A3E635]/50"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Scheduled Time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
              <Input
                label="Duration (Mins)"
                type="number"
                min={5}
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value, 10) || 30)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="ghost" onClick={() => setIsCreating(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" type="submit">
                Save Rule
              </Button>
            </div>
          </form>
        )}

        <div className="flex justify-end pt-2 border-t border-white/[0.08]">
          <Button variant="ghost" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
};
