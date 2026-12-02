// ==============================================================================
// LIFESYNC 2.0 — FOCUS MODE WORKSPACE
// ==============================================================================
// Distraction-free deep work workspace with:
// - Precision countdown timer with Pomodoro presets and custom durations.
// - Real-time task linkage from today's active plan.
// - Session notes and break tracking.
// - Verified session recording, XP attribution, and daily focus analytics.
// ==============================================================================

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import {
  useTasksForDate,
  useFocusSessions,
  useInvalidateWorkspace,
} from '@/hooks/useWorkspaceData';
import { getTodayDateString, cn } from '@/lib/utils';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { useToast } from '@/context/ToastContext';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  ListTodo,
  FileText,
} from 'lucide-react';

type PresetType = 'pomodoro' | 'short_break' | 'long_break' | 'deep_work' | 'custom';

export const FocusPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { success, error } = useToast();
  const todayStr = getTodayDateString(profile?.timezone);
  const { invalidateAll } = useInvalidateWorkspace();

  const tasksQuery = useTasksForDate(user?.id, todayStr);
  const focusQuery = useFocusSessions(user?.id);

  // Today's incomplete tasks for association (from shared React Query cache)
  const tasks = useMemo(
    () => (tasksQuery.data ?? []).filter((t) => !t.is_completed),
    [tasksQuery.data]
  );

  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [sessionNotes, setSessionNotes] = useState('');

  // Timer state
  const [preset, setPreset] = useState<PresetType>('pomodoro');
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [customInput, setCustomInput] = useState('45');

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Compute today's focus stats from shared React Query cache
  const todayLogs = useMemo(
    () => (focusQuery.data ?? []).filter((s) => s.created_at.startsWith(todayStr) && s.completed),
    [focusQuery.data, todayStr]
  );
  const sessionsCompletedToday = todayLogs.length;
  const totalFocusMinutesToday = todayLogs.reduce((acc, curr) => acc + curr.duration_minutes, 0);

  // Default selected task once cached tasks arrive
  useEffect(() => {
    if (tasks.length > 0 && !selectedTaskId) {
      setSelectedTaskId(tasks[0].id);
    }
  }, [tasks, selectedTaskId]);

  // Timer Tick Logic
  useEffect(() => {
    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (secondsRemaining === 0 && isActive) {
      setIsActive(false);
      handleSessionCompleted();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, secondsRemaining]);

  const handleSelectPreset = (p: PresetType, minutes: number) => {
    setIsActive(false);
    setPreset(p);
    setDurationMinutes(minutes);
    setSecondsRemaining(minutes * 60);
  };

  const handleApplyCustom = () => {
    const val = parseInt(customInput, 10);
    if (!isNaN(val) && val > 0 && val <= 180) {
      handleSelectPreset('custom', val);
    }
  };

  const toggleTimer = () => {
    setIsActive((prev) => !prev);
  };

  const resetTimer = () => {
    setIsActive(false);
    setSecondsRemaining(durationMinutes * 60);
  };

  const handleSessionCompleted = async () => {
    if (!user?.id) return;

    try {
      const selectedTask = tasks.find((t) => t.id === selectedTaskId);
      const isBreak = preset === 'short_break' || preset === 'long_break';

      await api.createFocusSession({
        user_id: user.id,
        task_id: selectedTask?.id,
        task_title: selectedTask?.title,
        duration_minutes: durationMinutes,
        target_minutes: durationMinutes,
        completed: true,
        session_type: isBreak ? (preset === 'short_break' ? 'short_break' : 'long_break') : 'pomodoro',
        notes: sessionNotes.trim() || undefined,
      });

      if (!isBreak) {
        invalidateAll(user.id);
        success(`Focus Session Completed (+25 XP)`);
        window.dispatchEvent(new Event('lifesync-data-changed'));
      } else {
        success('Break finished! Ready to refocus.');
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to record focus session', e.message);
    }
  };

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const totalSeconds = durationMinutes * 60;
  const progressPercent = totalSeconds > 0 ? ((totalSeconds - secondsRemaining) / totalSeconds) * 100 : 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header & Stats Ribbon */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#E8CFA5]">
            <Timer className="w-3.5 h-3.5" />
            <span>Deep Work Space</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F2ED] tracking-tight mt-1">
            Focus Mode
          </h1>
          <p className="text-xs sm:text-sm text-[#A6A19B] mt-1">
            Immerse in single-task execution. Accurate interval timing and recorded progress.
          </p>
        </div>

        {/* Daily Focus Stats Pill */}
        <div className="flex items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-right">
            <span className="text-[10px] uppercase font-mono text-[#77716A] block">
              Today's Deep Work
            </span>
            <span className="text-sm font-bold font-mono text-[#E8CFA5]">
              {totalFocusMinutesToday} mins · {sessionsCompletedToday} sessions
            </span>
          </div>
        </div>
      </div>

      {/* Main Focus Center */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer Hero Card (Span 2) */}
        <div className="lg:col-span-2 space-y-4">
          <GlassCard className="p-8 sm:p-12 flex flex-col items-center justify-center relative overflow-hidden text-center">
            {/* Ambient Background Gradient Ring */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gradient-to-tr from-[#E8CFA5]/10 via-[#DFA45D]/10 to-transparent rounded-full blur-3xl pointer-events-none" />

            {/* Presets Navigation */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-8 relative z-10">
              <button
                onClick={() => handleSelectPreset('pomodoro', 25)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all select-none',
                  preset === 'pomodoro'
                    ? 'bg-gradient-to-r from-[#E8CFA5] to-[#DFA45D] text-[#090909] font-bold shadow-[0_0_16px_rgba(232,207,165,0.3)]'
                    : 'bg-white/[0.04] text-[#A6A19B] hover:text-[#F5F2ED] hover:bg-white/[0.08] border border-white/[0.06]'
                )}
              >
                Pomodoro (25m)
              </button>

              <button
                onClick={() => handleSelectPreset('deep_work', 50)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all select-none',
                  preset === 'deep_work'
                    ? 'bg-gradient-to-r from-[#E8CFA5] to-[#DFA45D] text-[#090909] font-bold shadow-[0_0_16px_rgba(232,207,165,0.3)]'
                    : 'bg-white/[0.04] text-[#A6A19B] hover:text-[#F5F2ED] hover:bg-white/[0.08] border border-white/[0.06]'
                )}
              >
                Deep Work (50m)
              </button>

              <button
                onClick={() => handleSelectPreset('short_break', 5)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all select-none',
                  preset === 'short_break'
                    ? 'bg-[#79B99A] text-[#090909] font-bold shadow-[0_0_16px_rgba(121,185,154,0.3)]'
                    : 'bg-white/[0.04] text-[#A6A19B] hover:text-[#F5F2ED] hover:bg-white/[0.08] border border-white/[0.06]'
                )}
              >
                Short Break (5m)
              </button>

              <button
                onClick={() => handleSelectPreset('long_break', 15)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all select-none',
                  preset === 'long_break'
                    ? 'bg-[#79B99A] text-[#090909] font-bold shadow-[0_0_16px_rgba(121,185,154,0.3)]'
                    : 'bg-white/[0.04] text-[#A6A19B] hover:text-[#F5F2ED] hover:bg-white/[0.08] border border-white/[0.06]'
                )}
              >
                Long Break (15m)
              </button>
            </div>

            {/* Circular Digital Display */}
            <div className="relative z-10 my-4 flex flex-col items-center">
              <span className="text-6xl sm:text-8xl font-mono font-bold tracking-tight text-[#F5F2ED] select-none tabular-nums drop-shadow-md">
                {timeFormatted}
              </span>
              <span className="text-xs uppercase font-mono tracking-widest text-[#A6A19B] mt-2">
                {isActive ? 'Session Active · Stay Immersed' : 'Timer Ready'}
              </span>
            </div>

            {/* Circular or Linear Progress Bar */}
            <div className="w-full max-w-md h-1.5 bg-white/[0.06] rounded-full overflow-hidden my-6 relative z-10">
              <div
                className="h-full bg-gradient-to-r from-[#E8CFA5] to-[#DFA45D] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Primary Controls */}
            <div className="flex items-center gap-4 relative z-10">
              <Button
                variant="primary"
                size="lg"
                onClick={toggleTimer}
                leftIcon={isActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                className="px-8 py-3 text-base"
              >
                {isActive ? 'Pause Interval' : 'Start Focus'}
              </Button>

              <Button
                variant="secondary"
                size="lg"
                onClick={resetTimer}
                leftIcon={<RotateCcw className="w-4 h-4" />}
                className="text-sm"
              >
                Reset
              </Button>
            </div>
          </GlassCard>

          {/* Custom Duration Bar */}
          <GlassCard className="p-4 flex items-center justify-between gap-4">
            <span className="text-xs font-mono text-[#A6A19B]">
              Custom Focus Interval:
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={180}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                className="w-20 bg-black/40 text-xs px-3 py-1.5 rounded-lg border border-white/10 text-center font-mono text-[#F5F2ED] outline-none focus:border-[#E8CFA5]"
              />
              <span className="text-xs text-[#77716A]">mins</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleApplyCustom}
                className="text-xs"
              >
                Apply
              </Button>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Task Linkage & Session Notes */}
        <div className="space-y-4">
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-white/[0.06]">
              <ListTodo className="w-4 h-4 text-[#E8CFA5]" />
              <h3 className="text-sm font-semibold text-[#F5F2ED] font-display">
                Task Association
              </h3>
            </div>

            <p className="text-xs text-[#A6A19B]">
              Anchor this focus block to an intentional planned task:
            </p>

            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-[#111111] text-[#F5F2ED] text-xs px-3 py-2.5 rounded-xl border border-white/[0.08] outline-none focus:border-[#E8CFA5]/60"
            >
              <option value="">No specific task (General Deep Work)</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.estimated_duration_minutes}m)
                </option>
              ))}
            </select>

            {/* Session Notes */}
            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-medium text-[#A6A19B] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#E8CFA5]" />
                <span>Session Notes / Observations</span>
              </label>
              <textarea
                rows={4}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Key decisions, code snippets, reading notes, or ideas to revisit..."
                className="w-full bg-white/[0.04] text-xs p-3 rounded-xl border border-white/[0.08] text-[#F5F2ED] placeholder-[#77716A] outline-none focus:border-[#E8CFA5]/60 transition-all resize-none"
              />
            </div>
          </GlassCard>

          {/* Quick Rules */}
          <GlassCard className="p-4 space-y-2 text-xs text-[#77716A]">
            <span className="font-mono uppercase tracking-wider text-[#A6A19B] text-[10px] block">
              Focus Architecture
            </span>
            <p>• Avoid multitasking. One task per session.</p>
            <p>• Abandoned timers are never logged as completed.</p>
            <p>• Each completed session records +25 XP and strengthens your study consistency streak.</p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
