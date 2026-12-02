import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Category } from '@/types';
import { GlassCard } from '@/ui/GlassCard';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { Modal } from '@/ui/Modal';
import { useToast } from '@/context/ToastContext';
import {
  User,
  Database,
  Download,
  Trash2,
  ShieldAlert,
  HardDrive,
  GitBranch,
  FileSpreadsheet,
  Tags,
  Plus,
  Edit2,
  Archive,
  RotateCcw,
  Check,
  X,
} from 'lucide-react';

const PRESET_COLORS = [
  '#E8CFA5', // Sand / Gold
  '#DFA45D', // Ochre
  '#C98260', // Terracotta
  '#CE918B', // Rose / Salmon
  '#79B99A', // Sage green
  '#7DD3FC', // Sky blue
  '#C084FC', // Violet
  '#A6A19B', // Muted stone
];

export const SettingsPage: React.FC = () => {
  const { user, profile, updateProfile, isOfflineMode, deleteAccount } = useAuth();
  const { success, error } = useToast();

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [timezone, setTimezone] = useState(profile?.timezone || 'UTC');
  const [weekStart, setWeekStart] = useState<number>(profile?.week_start_day ?? 1);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Category Management State
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryFilterTab, setCategoryFilterTab] = useState<'active' | 'archived'>('active');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(PRESET_COLORS[0]);
  const [isSavingNewCategory, setIsSavingNewCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState(PRESET_COLORS[0]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [categoryToArchive, setCategoryToArchive] = useState<Category | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [restoringCategoryId, setRestoringCategoryId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    if (!user?.id) return;
    setIsLoadingCategories(true);
    try {
      const data = await api.getCategories(user.id, true);
      setCategories(data);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to load categories', e.message);
    } finally {
      setIsLoadingCategories(false);
    }
  }, [user?.id, error]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !newCatName.trim()) return;
    setIsSavingNewCategory(true);
    try {
      const created = await api.createCategory(user.id, newCatName.trim(), newCatColor);
      setCategories((prev) => [...prev, created]);
      setNewCatName('');
      setNewCatColor(PRESET_COLORS[0]);
      setIsAddingCategory(false);
      success(`Category "${created.name}" created`);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to create category', e.message);
    } finally {
      setIsSavingNewCategory(false);
    }
  };

  const startEditing = (cat: Category) => {
    setEditingCategoryId(cat.id);
    setEditCatName(cat.name);
    setEditCatColor(cat.color || PRESET_COLORS[0]);
  };

  const cancelEditing = () => {
    setEditingCategoryId(null);
    setEditCatName('');
    setEditCatColor(PRESET_COLORS[0]);
  };

  const handleSaveEdit = async (catId: string) => {
    if (!editCatName.trim()) return;
    setIsSavingEdit(true);
    try {
      const updated = await api.updateCategory(catId, {
        name: editCatName.trim(),
        color: editCatColor,
      });
      setCategories((prev) => prev.map((c) => (c.id === catId ? updated : c)));
      cancelEditing();
      success('Category updated successfully');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update category', e.message);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!categoryToArchive) return;
    setIsArchiving(true);
    try {
      const updated = await api.archiveCategory(categoryToArchive.id);
      setCategories((prev) => prev.map((c) => (c.id === categoryToArchive.id ? updated : c)));
      success(`Category "${categoryToArchive.name}" archived`);
      setCategoryToArchive(null);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to archive category', e.message);
    } finally {
      setIsArchiving(false);
    }
  };

  const handleRestore = async (cat: Category) => {
    setRestoringCategoryId(cat.id);
    try {
      const updated = await api.restoreCategory(cat.id);
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
      success(`Category "${cat.name}" restored`);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to restore category', e.message);
    } finally {
      setRestoringCategoryId(null);
    }
  };

  const activeCategories = categories.filter((c) => !c.is_archived);
  const archivedCategories = categories.filter((c) => c.is_archived);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        timezone,
        week_start_day: weekStart,
      });
      success('Settings saved successfully');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update settings', e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = async () => {
    if (!user?.id) return;
    try {
      const [tasks, subjects, platforms, activities, goals, habits, habitEntries, streaks, xpLedger] =
        await Promise.all([
          api.getAllTasks(user.id),
          api.getSubjects(user.id),
          api.getPlatforms(user.id),
          api.getPlatformActivities(user.id),
          api.getGoals(user.id),
          api.getHabits(user.id),
          api.getHabitEntries(user.id),
          api.getStreaks(user.id),
          api.getXpLedger(user.id),
        ]);

      const payload = {
        version: '2.0.0',
        exportedAt: new Date().toISOString(),
        user: { id: user.id, email: user.email, profile },
        tasks,
        subjects,
        platforms,
        activities,
        goals,
        habits,
        habitEntries,
        streaks,
        xpLedger,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `elaris-full-archive-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      success('Complete JSON archive downloaded');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to export data', e.message);
    }
  };

  const handleExportTasksCsv = async () => {
    if (!user?.id) return;
    try {
      const tasks = await api.getAllTasks(user.id);
      const headers = ['ID', 'Title', 'Date', 'Priority', 'Status', 'Duration Minutes', 'Category', 'Scheduled Time', 'Notes'];
      const escapeCsv = (val: unknown) => {
        const str = String(val ?? '').replace(/"/g, '""');
        return `"${str}"`;
      };

      const rows = tasks.map(t => [
        escapeCsv(t.id),
        escapeCsv(t.title),
        escapeCsv(t.plan_date),
        escapeCsv(t.priority),
        escapeCsv(t.is_completed ? 'completed' : 'pending'),
        escapeCsv(t.estimated_duration_minutes ?? ''),
        escapeCsv(t.category?.name || t.category_id || ''),
        escapeCsv(t.scheduled_time ?? ''),
        escapeCsv(t.description ?? ''),
      ].join(','));

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `elaris-tasks-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      success(`Exported ${tasks.length} tasks to CSV`);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to export tasks CSV', e.message);
    }
  };

  const handleExportCodingCsv = async () => {
    if (!user?.id) return;
    try {
      const activities = await api.getPlatformActivities(user.id);
      const headers = ['ID', 'Platform', 'Metric Name', 'Metric Value', 'Date', 'Verified', 'Notes'];
      const escapeCsv = (val: unknown) => {
        const str = String(val ?? '').replace(/"/g, '""');
        return `"${str}"`;
      };

      const rows = activities.map(a => [
        escapeCsv(a.id),
        escapeCsv(a.platform?.name || a.platform_id),
        escapeCsv(a.metric_name),
        escapeCsv(a.metric_value),
        escapeCsv(a.entry_date),
        escapeCsv(a.is_verified ? 'Yes' : 'No'),
        escapeCsv(a.notes ?? ''),
      ].join(','));

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `elaris-coding-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      success(`Exported ${activities.length} coding records to CSV`);
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to export coding activity CSV', e.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      confirm(
        'Are you absolutely sure you want to permanently delete your ELARIS account? This will purge all your tasks, logs, streaks, and focus records. Other users on this platform will not be affected. This action CANNOT be undone.'
      )
    ) {
      setIsDeleting(true);
      try {
        await deleteAccount();
        success('Account deleted successfully');
        window.location.href = '/login';
      } catch (err: unknown) {
        const e = err as Error;
        error('Failed to delete account', e.message);
        setIsDeleting(false);
      }
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F2ED] tracking-tight">
          Workspace Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#A6A19B] mt-1">
          Customize your profile, cadence, multi-tenant backend, and sovereign data exports.
        </p>
      </div>

      {/* Profile & Rhythm Settings */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-white/[0.06] mb-5">
          <User className="w-5 h-5 text-[#E8CFA5]" />
          <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
            Profile & Cadence
          </h3>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />

            <Input
              label="Account Email"
              value={user?.email || ''}
              disabled
              helperText="Managed by authentication provider"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="w-full flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#A6A19B]">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="bg-[#111111] text-[#F5F2ED] text-sm px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-[#E8CFA5]/50 transition-colors"
              >
                <option value={timezone}>{timezone} (Current)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              </select>
            </div>

            <div className="w-full flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#A6A19B]">Week Starts On</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWeekStart(1)}
                  className={`py-2 text-xs font-medium rounded-xl border transition-all ${
                    weekStart === 1
                      ? 'bg-[#E8CFA5]/15 border-[#E8CFA5] text-[#E8CFA5]'
                      : 'bg-white/[0.03] border-white/10 text-[#77716A] hover:text-[#F5F2ED]'
                  }`}
                >
                  Monday
                </button>
                <button
                  type="button"
                  onClick={() => setWeekStart(0)}
                  className={`py-2 text-xs font-medium rounded-xl border transition-all ${
                    weekStart === 0
                      ? 'bg-[#E8CFA5]/15 border-[#E8CFA5] text-[#E8CFA5]'
                      : 'bg-white/[0.03] border-white/10 text-[#77716A] hover:text-[#F5F2ED]'
                  }`}
                >
                  Sunday
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-white/[0.06]">
            <Button type="submit" variant="primary" isLoading={isSaving}>
              Save Preferences
            </Button>
          </div>
        </form>
      </GlassCard>

      {/* Category Taxonomy & Management */}
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06] mb-5">
          <div className="flex items-center gap-2">
            <Tags className="w-5 h-5 text-[#E8CFA5]" />
            <div>
              <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
                Category Taxonomy
              </h3>
              <p className="text-xs text-[#A6A19B] mt-0.5">
                Organize and classify tasks, habits, and daily plans with workspace categories.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Plus className="w-3.5 h-3.5 text-[#E8CFA5]" />}
            onClick={() => {
              setIsAddingCategory(!isAddingCategory);
              setEditingCategoryId(null);
            }}
            className="text-xs self-start sm:self-auto"
          >
            {isAddingCategory ? 'Cancel' : 'New Category'}
          </Button>
        </div>

        {/* Create New Category Form */}
        {isAddingCategory && (
          <form
            onSubmit={handleCreateCategory}
            className="mb-5 p-4 rounded-xl bg-white/[0.03] border border-[#E8CFA5]/30 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#E8CFA5] uppercase tracking-wider">
                Create New Category
              </h4>
              <button
                type="button"
                onClick={() => setIsAddingCategory(false)}
                className="text-[#A6A19B] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[#A6A19B] block mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Distributed Systems"
                  className="w-full bg-[#111111] text-[#F5F2ED] text-sm px-3.5 py-2 rounded-xl border border-white/10 outline-none focus:border-[#E8CFA5]/50 transition-colors"
                  autoFocus
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#A6A19B] block mb-1.5">
                  Color Accent
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {PRESET_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewCatColor(color)}
                        className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center transition-transform hover:scale-110"
                        style={{ backgroundColor: color }}
                        title={color}
                      >
                        {newCatColor === color && (
                          <Check className="w-3.5 h-3.5 text-black stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>
                  <input
                    type="color"
                    value={newCatColor}
                    onChange={(e) => setNewCatColor(e.target.value)}
                    className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 ml-auto shrink-0"
                    title="Custom color picker"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.04]">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setIsAddingCategory(false)}
                disabled={isSavingNewCategory}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="primary"
                isLoading={isSavingNewCategory}
                disabled={!newCatName.trim()}
                className="text-xs"
              >
                Create Category
              </Button>
            </div>
          </form>
        )}

        {/* Tab Pills: Active vs Archived */}
        <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3 mb-4">
          <button
            type="button"
            onClick={() => setCategoryFilterTab('active')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              categoryFilterTab === 'active'
                ? 'bg-[#E8CFA5]/15 text-[#E8CFA5] border border-[#E8CFA5]/40 font-semibold'
                : 'text-[#A6A19B] hover:text-[#F5F2ED] border border-transparent'
            }`}
          >
            Active ({activeCategories.length})
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilterTab('archived')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              categoryFilterTab === 'archived'
                ? 'bg-[#E8CFA5]/15 text-[#E8CFA5] border border-[#E8CFA5]/40 font-semibold'
                : 'text-[#A6A19B] hover:text-[#F5F2ED] border border-transparent'
            }`}
          >
            Archived ({archivedCategories.length})
          </button>
        </div>

        {/* Active Categories List */}
        {categoryFilterTab === 'active' && (
          <div className="space-y-2.5">
            {isLoadingCategories ? (
              <div className="py-6 text-center text-xs text-[#A6A19B]">
                Loading workspace categories...
              </div>
            ) : activeCategories.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#A6A19B] rounded-xl bg-white/[0.02] border border-white/[0.06]">
                No active categories found. Click "New Category" above to create one.
              </div>
            ) : (
              activeCategories.map((category) => (
                <div
                  key={category.id}
                  className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] transition-all hover:border-white/10"
                >
                  {editingCategoryId === category.id ? (
                    /* Inline Edit Mode */
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium text-[#A6A19B] block mb-1">
                            Rename Category
                          </label>
                          <input
                            type="text"
                            value={editCatName}
                            onChange={(e) => setEditCatName(e.target.value)}
                            className="w-full bg-[#111111] text-[#F5F2ED] text-sm px-3 py-1.5 rounded-lg border border-white/10 outline-none focus:border-[#E8CFA5]/50 transition-colors"
                            autoFocus
                            required
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-[#A6A19B] block mb-1">
                            Change Color
                          </label>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {PRESET_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setEditCatColor(c)}
                                className="w-5 h-5 rounded-full border border-white/20 flex items-center justify-center transition-transform hover:scale-110"
                                style={{ backgroundColor: c }}
                                title={c}
                              >
                                {editCatColor === c && (
                                  <Check className="w-3 h-3 text-black stroke-[3]" />
                                )}
                              </button>
                            ))}
                            <input
                              type="color"
                              value={editCatColor}
                              onChange={(e) => setEditCatColor(e.target.value)}
                              className="w-6 h-6 rounded-md cursor-pointer bg-transparent border-0 ml-1 shrink-0"
                              title="Custom color picker"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.04]">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={cancelEditing}
                          disabled={isSavingEdit}
                          className="text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleSaveEdit(category.id)}
                          isLoading={isSavingEdit}
                          disabled={!editCatName.trim()}
                          className="text-xs"
                        >
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Display Mode */
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: category.color }}
                        />
                        <span className="text-sm font-medium text-[#F5F2ED]">
                          {category.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Edit2 className="w-3 h-3 text-[#A6A19B]" />}
                          onClick={() => startEditing(category)}
                          className="text-xs px-2.5 py-1"
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Archive className="w-3 h-3 text-[#DFA45D]" />}
                          onClick={() => setCategoryToArchive(category)}
                          className="text-xs px-2.5 py-1 hover:border-[#DFA45D]/40 hover:text-[#DFA45D]"
                        >
                          Archive
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Archived Categories List */}
        {categoryFilterTab === 'archived' && (
          <div className="space-y-2.5">
            {archivedCategories.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#A6A19B] rounded-xl bg-white/[0.02] border border-white/[0.06]">
                No archived categories. When you archive a category, it will appear here and can be restored anytime.
              </div>
            ) : (
              archivedCategories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0 opacity-50"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="text-sm font-medium text-[#A6A19B]">
                      {category.name}
                    </span>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-white/[0.04] text-[#A6A19B] border border-white/10">
                      Archived
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<RotateCcw className="w-3 h-3 text-[#79B99A]" />}
                    onClick={() => handleRestore(category)}
                    isLoading={restoringCategoryId === category.id}
                    className="text-xs px-2.5 py-1 hover:border-[#79B99A]/40 hover:text-[#79B99A]"
                  >
                    Restore
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </GlassCard>

      {/* Archive Confirmation Dialog */}
      <Modal
        isOpen={!!categoryToArchive}
        onClose={() => !isArchiving && setCategoryToArchive(null)}
        title="Archive Category"
        description="Retire this category from planning while preserving all historical data."
        maxWidth="md"
      >
        <div className="space-y-4 pt-2">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-3">
            <span
              className="w-4 h-4 rounded-full border border-white/20 shrink-0"
              style={{ backgroundColor: categoryToArchive?.color }}
            />
            <div>
              <p className="text-sm font-semibold text-[#F5F2ED]">{categoryToArchive?.name}</p>
              <p className="text-xs text-[#A6A19B] mt-0.5">
                Workspace Category
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#DFA45D]/10 border border-[#DFA45D]/20 text-xs text-[#DFA45D] leading-relaxed">
            <strong>Data Safety Guarantee:</strong> Existing tasks and past logs linked to this category will <strong>not</strong> be deleted or uncategorized. The category will simply be hidden from daily planning forms. You can restore it at any time from this Settings page.
          </div>

          <div className="flex justify-end items-center gap-2 pt-2 border-t border-white/[0.06]">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCategoryToArchive(null)}
              disabled={isArchiving}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmArchive}
              isLoading={isArchiving}
              className="text-xs bg-[#DFA45D] text-black hover:bg-[#DFA45D]/90"
            >
              Archive Category
            </Button>
          </div>
        </div>
      </Modal>

      {/* Integrations & Backend Connectivity */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-white/[0.06] mb-5">
          <Database className="w-5 h-5 text-[#C98260]" />
          <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
            Backend Architecture & Multi-Tenant Isolation
          </h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#E8CFA5]">
                {isOfflineMode ? (
                  <HardDrive className="w-4 h-4 text-[#DFA45D]" />
                ) : (
                  <Database className="w-4 h-4 text-[#79B99A]" />
                )}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#F5F2ED]">Database Storage Engine</h4>
                <p className="text-xs text-[#A6A19B] mt-0.5">
                  {isOfflineMode
                    ? 'Running in isolated dictionary-namespaced local storage. Ready for live Supabase PostgreSQL connection.'
                    : 'Connected to live Supabase PostgreSQL backend with Row Level Security (RLS) enforcement.'}
                </p>
              </div>
            </div>

            <span
              className={`text-xs font-mono px-2.5 py-1 rounded-md border ${
                isOfflineMode
                  ? 'bg-[#DFA45D]/10 text-[#DFA45D] border-[#DFA45D]/30'
                  : 'bg-[#79B99A]/10 text-[#79B99A] border-[#79B99A]/30'
              }`}
            >
              {isOfflineMode ? 'Isolated Local Mode' : 'PostgreSQL RLS Active'}
            </span>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#F5F2ED]">
                <GitBranch className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#F5F2ED]">GitHub Activity Integration</h4>
                <p className="text-xs text-[#A6A19B] mt-0.5">
                  Platform activity tracker active. Supabase OAuth / PAT connector enabled.
                </p>
              </div>
            </div>

            <span className="text-xs font-mono text-[#77716A] bg-white/[0.04] px-2.5 py-1 rounded-md border border-white/10">
              Active Baseline
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Data Sovereignty & Danger Zone */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-white/[0.06] mb-5">
          <ShieldAlert className="w-5 h-5 text-[#CE918B]" />
          <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
            Data Sovereignty & Account
          </h3>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div>
              <h4 className="text-sm font-semibold text-[#F5F2ED]">Export Full JSON Archive</h4>
              <p className="text-xs text-[#A6A19B] mt-0.5">
                Download your complete JSON archive including tasks, coding logs, streaks, and XP history.
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportData}
              className="text-xs self-start sm:self-auto"
            >
              Export JSON Archive
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div>
              <h4 className="text-sm font-semibold text-[#F5F2ED]">Export Structured CSV Data</h4>
              <p className="text-xs text-[#A6A19B] mt-0.5">
                Export dedicated CSV spreadsheets for spreadsheet analysis in Excel or Google Sheets.
              </p>
            </div>
            <div className="flex gap-2 self-start sm:self-auto">
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-[#E8CFA5]" />}
                onClick={handleExportTasksCsv}
                className="text-xs"
              >
                Tasks CSV
              </Button>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-[#C98260]" />}
                onClick={handleExportCodingCsv}
                className="text-xs"
              >
                Coding CSV
              </Button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#D98282]/[0.05] border border-[#D98282]/20">
            <div>
              <h4 className="text-sm font-semibold text-[#D98282]">Purge & Delete Account</h4>
              <p className="text-xs text-[#A6A19B] mt-0.5">
                Permanently purge all your private data. Other users on this system remain untouched.
              </p>
            </div>
            <Button
              size="sm"
              variant="danger"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={handleDeleteAccount}
              isLoading={isDeleting}
              className="text-xs self-start sm:self-auto bg-[#D98282]/20 hover:bg-[#D98282]/30 text-[#D98282] border-[#D98282]/30"
            >
              Delete Account
            </Button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
