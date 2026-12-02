import React, { useState, useEffect } from 'react';
import { Modal } from '@/ui/Modal';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Task, Category, Priority } from '@/types';
import { useToast } from '@/context/ToastContext';
import { Plus, Check, Clock } from 'lucide-react';

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDate: string;
  taskToEdit?: Task | null;
  onTaskSaved?: (task: Task) => void;
}

const PRESET_COLORS = ['#238636', '#2EA043', '#3FB950', '#56D364', '#79B99A', '#7DD3FC', '#A1A1A1', '#E5E5E5'];

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  onClose,
  defaultDate,
  taskToEdit,
  onTaskSaved,
}) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [planDate, setPlanDate] = useState(defaultDate);
  const [categoryId, setCategoryId] = useState<string>('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [durationMinutes, setDurationMinutes] = useState<string>('30');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [targetUnit, setTargetUnit] = useState<string>('');
  const [targetValue, setTargetValue] = useState<string>('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inline custom category creation state
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#238636');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  useEffect(() => {
    if (user?.id && isOpen) {
      api.getCategories(user.id).then((cats) => {
        setCategories(cats);
        if (!categoryId && cats.length > 0 && !taskToEdit) {
          setCategoryId(cats[0].id);
        }
      });
    }
  }, [user?.id, isOpen, categoryId, taskToEdit]);

  useEffect(() => {
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description || '');
      setPlanDate(taskToEdit.plan_date);
      setCategoryId(taskToEdit.category_id || '');
      setPriority(taskToEdit.priority);
      setDurationMinutes(String(taskToEdit.estimated_duration_minutes || 30));
      setScheduledTime(taskToEdit.scheduled_time || '');
      setTargetUnit(taskToEdit.target_unit || '');
      setTargetValue(taskToEdit.target_value ? String(taskToEdit.target_value) : '');
    } else {
      setTitle('');
      setDescription('');
      setPlanDate(defaultDate);
      setPriority('medium');
      setDurationMinutes('30');
      setScheduledTime('');
      setTargetUnit('');
      setTargetValue('');
    }
    setIsCreatingCategory(false);
  }, [taskToEdit, defaultDate, isOpen]);

  const handleCreateCategoryInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || !user?.id) return;
    setIsSavingCategory(true);
    try {
      const created = await api.createCategory(user.id, newCatName.trim(), newCatColor);
      setCategories((prev) => [...prev, created]);
      setCategoryId(created.id);
      setNewCatName('');
      setIsCreatingCategory(false);
      window.dispatchEvent(new Event('lifesync-data-changed'));
      success(`Category "${created.name}" created`);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create category', e.message);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    if (rawVal === '') {
      setDurationMinutes('');
      return;
    }
    const parsed = parseInt(rawVal, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      setDurationMinutes(String(parsed));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user?.id) {
      error('Task title is required');
      return;
    }

    const durationVal = Math.max(1, parseInt(durationMinutes, 10) || 30);

    setIsSubmitting(true);
    try {
      if (taskToEdit) {
        const updated = await api.updateTask(taskToEdit.id, {
          title: title.trim(),
          description: description.trim() || undefined,
          plan_date: planDate,
          category_id: categoryId || undefined,
          priority,
          estimated_duration_minutes: durationVal,
          scheduled_time: scheduledTime || undefined,
          target_unit: targetUnit.trim() || undefined,
          target_value: targetValue ? parseFloat(targetValue) : undefined,
        });
        success('Task updated successfully');
        onTaskSaved?.(updated);
      } else {
        const created = await api.createTask({
          user_id: user.id,
          title: title.trim(),
          description: description.trim() || undefined,
          plan_date: planDate,
          category_id: categoryId || undefined,
          priority,
          is_completed: false,
          estimated_duration_minutes: durationVal,
          scheduled_time: scheduledTime || undefined,
          target_unit: targetUnit.trim() || undefined,
          target_value: targetValue ? parseFloat(targetValue) : undefined,
          actual_value: 0,
          sort_order: 1,
        });
        success('Task created for ' + planDate);
        onTaskSaved?.(created);
      }
      window.dispatchEvent(new Event('lifesync-data-changed'));
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to save task', e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={taskToEdit ? 'Edit Planned Task' : 'New Planned Task'}
      description="Define an intentional, measurable commitment for your day."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Task Title *"
          placeholder="e.g. Implement HNSW graph search logic"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
        />

        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-medium text-[#A1A1A1]">Description & Notes (Optional)</label>
          <textarea
            rows={2}
            placeholder="Add context, acceptance criteria, documentation or links..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-[#101010] hover:bg-[#141414] focus:bg-[#141414] text-[#F5F5F5] placeholder-[#737373] text-sm p-3 rounded-xl border border-[#292929] outline-none focus:border-[#484848] transition-all resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Plan Date"
            type="date"
            value={planDate}
            onChange={(e) => setPlanDate(e.target.value)}
            required
          />

          <div className="w-full flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#A1A1A1]">Category</label>
              <button
                type="button"
                onClick={() => setIsCreatingCategory(!isCreatingCategory)}
                className="text-[11px] text-[#A1A1A1] hover:text-[#F5F5F5] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>{isCreatingCategory ? 'Cancel' : 'New Category'}</span>
              </button>
            </div>

            {isCreatingCategory ? (
              <div className="p-3 rounded-xl bg-[#101010] border border-[#292929] space-y-2.5 animate-scale-in">
                <input
                  type="text"
                  placeholder="Category Name (e.g. Distributed Systems)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full bg-[#181818] text-xs px-3 py-1.5 rounded-lg border border-[#292929] text-[#F5F5F5] placeholder-[#737373] outline-none focus:border-[#484848]"
                  autoFocus
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewCatColor(c)}
                        className="w-4 h-4 rounded-full border border-white/20 flex items-center justify-center transition-transform hover:scale-110"
                        style={{ backgroundColor: c }}
                      >
                        {newCatColor === c && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleCreateCategoryInline}
                    isLoading={isSavingCategory}
                    disabled={!newCatName.trim()}
                    className="text-[11px] px-2.5 py-1"
                  >
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-[#101010] text-[#F5F5F5] text-sm px-3.5 py-2.5 rounded-xl border border-[#292929] outline-none focus:border-[#484848] transition-all cursor-pointer"
              >
                <option value="">No Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#A1A1A1]">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full bg-[#101010] text-[#F5F5F5] text-sm px-3.5 py-2.5 rounded-xl border border-[#292929] outline-none focus:border-[#484848] transition-all cursor-pointer"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
          </div>

          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#A1A1A1] flex items-center justify-between">
              <span>Duration (Minutes)</span>
              <Clock className="w-3 h-3 text-[#737373]" />
            </label>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="e.g. 23, 45, 90"
              value={durationMinutes}
              onChange={handleDurationChange}
              className="w-full bg-[#101010] hover:bg-[#141414] focus:bg-[#141414] text-[#F5F5F5] placeholder-[#737373] text-sm px-3.5 py-2.5 rounded-xl border border-[#292929] outline-none focus:border-[#484848] font-mono transition-all"
            />
          </div>

          <Input
            label="Scheduled Time"
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
          />
        </div>

        {/* Measurable Target (Optional) */}
        <div className="p-3.5 rounded-xl bg-[#101010] border border-[#292929] space-y-2">
          <span className="text-xs font-medium text-[#A1A1A1]">Measurable Progress Target (Optional)</span>
          <div className="grid grid-cols-2 gap-2">
            <Input
              placeholder="Unit (e.g. problems, pages, hrs)"
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Target amount (e.g. 2)"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#292929]">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isSubmitting}>
            {taskToEdit ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
