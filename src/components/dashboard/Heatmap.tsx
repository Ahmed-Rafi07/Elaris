// ==============================================================================
// ELARIS — YEARLY CONTRIBUTION HEATMAP (GITHUB GREEN AESTHETIC)
// ==============================================================================
// Features:
// - Authentic GitHub-inspired green intensity scale on deep black canvas.
// - Interactive Category Filtering (All, Tasks, Coding, Study, Habits).
// - Rich Date Detail Inspector with itemized completed tasks & activities.
// - Responsive horizontal scroll & year selection.
// - Grounded strictly in real recorded user activity data.
// ==============================================================================

import React, { useState, useMemo } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Modal } from '@/ui/Modal';
import { DayActivitySummary, Task, StudySession, PlatformActivityEntry, HabitEntry } from '@/types';
import { calculateHeatmapDays } from '@/lib/analytics';
import { formatFriendlyDate, formatDuration } from '@/lib/utils';
import { Calendar, CheckCircle2, Clock, Code2, Flame, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HeatmapProps {
  tasks: Task[];
  studySessions: StudySession[];
  platformActivities: PlatformActivityEntry[];
  habitEntries: HabitEntry[];
}

type FilterMode = 'all' | 'coding' | 'study' | 'tasks' | 'habits';

export const Heatmap: React.FC<HeatmapProps> = ({
  tasks,
  studySessions,
  platformActivities,
  habitEntries,
}) => {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [activeDay, setActiveDay] = useState<DayActivitySummary | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  // Filter dataset based on selected category
  const filteredTasks = useMemo(() => {
    if (filterMode === 'all' || filterMode === 'tasks') return tasks;
    return [];
  }, [tasks, filterMode]);

  const filteredStudy = useMemo(() => {
    if (filterMode === 'all' || filterMode === 'study') return studySessions;
    return [];
  }, [studySessions, filterMode]);

  const filteredCoding = useMemo(() => {
    if (filterMode === 'all' || filterMode === 'coding') return platformActivities;
    return [];
  }, [platformActivities, filterMode]);

  const filteredHabits = useMemo(() => {
    if (filterMode === 'all' || filterMode === 'habits') return habitEntries;
    return [];
  }, [habitEntries, filterMode]);

  const days = useMemo(() => {
    return calculateHeatmapDays(
      selectedYear,
      filteredTasks,
      filteredStudy,
      filteredCoding,
      filteredHabits
    );
  }, [selectedYear, filteredTasks, filteredStudy, filteredCoding, filteredHabits]);

  // Group days into columns of 7 (weeks)
  const weeks = useMemo(() => {
    const list: DayActivitySummary[][] = [];
    let curWeek: DayActivitySummary[] = [];

    if (days.length > 0) {
      const firstDayOfWeek = new Date(days[0].date + 'T00:00:00').getDay();
      for (let i = 0; i < firstDayOfWeek; i++) {
        curWeek.push({
          date: '',
          completed_tasks: 0,
          total_tasks: 0,
          study_minutes: 0,
          coding_sessions: 0,
          habit_completions: 0,
          score: 0,
          has_reflection: false,
        });
      }
    }

    for (const d of days) {
      curWeek.push(d);
      if (curWeek.length === 7) {
        list.push(curWeek);
        curWeek = [];
      }
    }
    if (curWeek.length > 0) {
      list.push(curWeek);
    }
    return list;
  }, [days]);

  const activeDaysCount = useMemo(() => days.filter((d) => d.score > 0).length, [days]);

  // GitHub-Inspired Dark Green Scale
  // 0: Nearly black (empty day)
  // 1: Dark green (low activity)
  // 2: Medium green (medium activity)
  // 3: Vivid green (high activity)
  // 4: Bright vibrant green (peak activity)
  const intensityClasses = [
    'bg-[#121212] border border-[#1e1e1e]', // 0: no activity
    'bg-[#0e4429] border border-[#006d32]/40', // 1: low
    'bg-[#006d32] border border-[#26a641]/40', // 2: medium
    'bg-[#26a641] border border-[#39d353]/40', // 3: high
    'bg-[#39d353] border border-[#39d353] shadow-[0_0_8px_rgba(57,211,83,0.35)]', // 4: peak
  ];

  // Get itemized details for activeDay
  const activeDayTasks = useMemo(() => {
    if (!activeDay) return [];
    return tasks.filter((t) => t.plan_date === activeDay.date);
  }, [activeDay, tasks]);

  const activeDayCoding = useMemo(() => {
    if (!activeDay) return [];
    return platformActivities.filter((a) => a.entry_date === activeDay.date);
  }, [activeDay, platformActivities]);

  return (
    <GlassCard className="p-6">
      {/* Header with year selection & summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#238636]" />
            <h3 className="text-base font-semibold text-[#F5F5F5] tracking-tight font-display">
              Contribution Heatmap
            </h3>
          </div>
          <p className="text-xs text-[#A1A1A1] mt-1">
            {activeDaysCount} productive days recorded in {selectedYear}. Grounded strictly in real task executions, coding sessions, and study logs.
          </p>
        </div>

        {/* Filters and Year Controls */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Category Filter Pills */}
          <div className="flex items-center bg-[#101010] p-1 rounded-xl border border-[#292929] text-xs">
            {(['all', 'tasks', 'coding', 'study', 'habits'] as FilterMode[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilterMode(f)}
                className={`px-2.5 py-1 rounded-lg capitalize transition-all select-none ${
                  filterMode === f
                    ? 'bg-[#238636] text-white font-semibold shadow-sm'
                    : 'text-[#A1A1A1] hover:text-[#F5F5F5]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#101010] p-1 rounded-xl border border-[#292929]">
            <button
              onClick={() => setSelectedYear(currentYear - 1)}
              className={`text-xs px-2.5 py-1 rounded-lg transition-all ${
                selectedYear === currentYear - 1
                  ? 'bg-[#181818] text-[#F5F5F5] font-medium border border-[#292929]'
                  : 'text-[#737373] hover:text-[#F5F5F5]'
              }`}
            >
              {currentYear - 1}
            </button>
            <button
              onClick={() => setSelectedYear(currentYear)}
              className={`text-xs px-2.5 py-1 rounded-lg transition-all ${
                selectedYear === currentYear
                  ? 'bg-[#181818] text-[#F5F5F5] font-medium border border-[#292929]'
                  : 'text-[#737373] hover:text-[#F5F5F5]'
              }`}
            >
              {currentYear}
            </button>
          </div>
        </div>
      </div>

      {/* Heatmap Grid Container */}
      <div className="overflow-x-auto pb-2 scrollbar-thin">
        <div className="inline-flex gap-1.5 min-w-[720px]">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((day, dIdx) => {
                if (!day.date) {
                  return <div key={`empty-${dIdx}`} className="w-3.5 h-3.5" />;
                }
                return (
                  <button
                    key={day.date}
                    onClick={() => setActiveDay(day)}
                    title={`${day.date}: ${day.completed_tasks} tasks, ${day.study_minutes}m study, ${day.coding_sessions} coding, ${day.habit_completions} habits`}
                    className={`w-3.5 h-3.5 rounded-sm transition-all duration-150 hover:scale-125 hover:z-10 focus:outline-none focus:ring-1 focus:ring-[#39d353] ${
                      intensityClasses[day.score]
                    }`}
                    aria-label={`Date ${day.date}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Heatmap Legend */}
      <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#292929] text-[11px] text-[#737373] font-mono">
        <span>Click any date to inspect itemized events or open plan</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {intensityClasses.map((cls, idx) => (
            <span key={idx} className={`w-3 h-3 rounded-sm ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Date Detail Drawer / Modal */}
      {activeDay && (
        <Modal
          isOpen={Boolean(activeDay)}
          onClose={() => setActiveDay(null)}
          title={formatFriendlyDate(activeDay.date)}
          description="Detailed execution log for this date."
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#101010] border border-[#292929]">
                <div className="flex items-center gap-1.5 text-xs text-[#A1A1A1]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#238636]" />
                  Tasks Completed
                </div>
                <div className="text-xl font-bold font-mono text-[#F5F5F5] mt-1">
                  {activeDay.completed_tasks} / {activeDay.total_tasks}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#101010] border border-[#292929]">
                <div className="flex items-center gap-1.5 text-xs text-[#A1A1A1]">
                  <Clock className="w-3.5 h-3.5 text-[#238636]" />
                  Study Recorded
                </div>
                <div className="text-xl font-bold font-mono text-[#F5F5F5] mt-1">
                  {formatDuration(activeDay.study_minutes)}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#101010] border border-[#292929]">
                <div className="flex items-center gap-1.5 text-xs text-[#A1A1A1]">
                  <Code2 className="w-3.5 h-3.5 text-[#238636]" />
                  Coding Verified
                </div>
                <div className="text-xl font-bold font-mono text-[#F5F5F5] mt-1">
                  {activeDay.coding_sessions} problems
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#101010] border border-[#292929]">
                <div className="flex items-center gap-1.5 text-xs text-[#A1A1A1]">
                  <Flame className="w-3.5 h-3.5 text-[#EAB308]" />
                  Habits Maintained
                </div>
                <div className="text-xl font-bold font-mono text-[#F5F5F5] mt-1">
                  {activeDay.habit_completions} completed
                </div>
              </div>
            </div>

            {/* Itemized Tasks for This Date */}
            {activeDayTasks.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#292929]">
                <span className="text-xs font-mono uppercase tracking-wider text-[#737373]">
                  Scheduled Tasks ({activeDayTasks.length})
                </span>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {activeDayTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-lg bg-[#101010] border border-[#292929] flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            t.is_completed ? 'bg-[#238636]' : 'bg-[#737373]'
                          }`}
                        />
                        <span
                          className={
                            t.is_completed
                              ? 'line-through text-[#737373] truncate'
                              : 'text-[#F5F5F5] truncate'
                          }
                        >
                          {t.title}
                        </span>
                      </div>
                      {t.category && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#181818] border border-[#292929] text-[#A1A1A1]">
                          {t.category.name}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Coding Log for This Date */}
            {activeDayCoding.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#292929]">
                <span className="text-xs font-mono uppercase tracking-wider text-[#737373]">
                  Coding Logs ({activeDayCoding.length})
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {activeDayCoding.map((c) => (
                    <div
                      key={c.id}
                      className="p-2 rounded-lg bg-[#101010] border border-[#292929] flex items-center justify-between text-xs text-[#A1A1A1]"
                    >
                      <span>{c.platform?.name || 'Coding Platform'}</span>
                      <span className="font-mono text-[#F5F5F5]">
                        +{c.metric_value} {c.metric_name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#292929]">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setActiveDay(null);
                  navigate(`/app/planner?date=${activeDay.date}`);
                }}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Open in Planner
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </GlassCard>
  );
};
