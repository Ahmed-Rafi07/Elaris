import React, { useState } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Habit, HabitEntry } from '@/types';
import { Flame, Check } from 'lucide-react';
import { calculateHabitStreaks } from '@/lib/analytics';
import { getTodayDateString, shiftDateString } from '@/lib/utils';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface HabitRowProps {
  habit: Habit;
  entries: HabitEntry[];
  onToggled: () => void;
}

export const HabitRow: React.FC<HabitRowProps> = ({ habit, entries, onToggled }) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const todayStr = getTodayDateString();

  const habitEntries = entries.filter((e) => e.habit_id === habit.id);
  const { currentStreak, longestStreak } = calculateHabitStreaks(habitEntries, todayStr);

  const [isToggling, setIsToggling] = useState(false);

  // Last 7 days dates array
  const last7Days = Array.from({ length: 7 }, (_, i) => shiftDateString(todayStr, -(6 - i)));

  const handleToggleDate = async (date: string) => {
    if (!user?.id || isToggling) return;
    setIsToggling(true);
    try {
      await api.toggleHabitEntry(user.id, habit.id, date);
      success('Habit status recorded');
      onToggled();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to toggle habit', e.message);
    } finally {
      setIsToggling(false);
    }
  };

  const isCompletedOnDate = (date: string) => {
    return habitEntries.some((e) => e.entry_date === date && e.is_completed);
  };

  const isCompletedToday = isCompletedOnDate(todayStr);

  return (
    <GlassCard className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      {/* Title & Streak Stats */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          disabled={isToggling}
          onClick={() => handleToggleDate(todayStr)}
          className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all flex-shrink-0 ${
            isCompletedToday
              ? 'bg-[#A3E635] text-[#080A0D] border-[#A3E635] shadow-[0_0_15px_rgba(163,230,53,0.3)]'
              : 'bg-white/[0.04] text-neutral-500 border-white/10 hover:border-[#A3E635]/50 hover:text-white'
          }`}
          title={isCompletedToday ? 'Completed today! Click to toggle' : 'Click to complete for today'}
        >
          <Check className="w-5 h-5 stroke-[2.5]" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4
              className={`text-sm font-semibold tracking-tight truncate ${
                isCompletedToday ? 'text-[#A3E635]' : 'text-white'
              }`}
            >
              {habit.title}
            </h4>
            <span className="text-[10px] font-mono text-neutral-400 bg-white/[0.04] px-1.5 py-0.5 rounded capitalize">
              {habit.frequency}
            </span>
          </div>

          {habit.description && (
            <p className="text-xs text-neutral-400 truncate mt-0.5">{habit.description}</p>
          )}

          <div className="flex items-center gap-3 mt-1.5 text-xs font-mono">
            <span className="flex items-center gap-1 text-[#A3E635]">
              <Flame className="w-3.5 h-3.5 fill-current" />
              <span>{currentStreak}d streak</span>
            </span>
            <span className="text-neutral-500">Best: {longestStreak}d</span>
          </div>
        </div>
      </div>

      {/* 7-Day Consistency Check-In Grid */}
      <div className="flex items-center gap-1.5 self-end sm:self-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.04]">
        {last7Days.map((d) => {
          const done = isCompletedOnDate(d);
          const isToday = d === todayStr;
          const dayInitial = new Date(d + 'T00:00:00').toLocaleDateString('en-US', {
            weekday: 'narrow',
          });

          return (
            <div key={d} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-mono text-neutral-500 uppercase">
                {dayInitial}
              </span>
              <button
                type="button"
                onClick={() => handleToggleDate(d)}
                className={`w-7 h-7 rounded-lg border text-xs flex items-center justify-center transition-all ${
                  done
                    ? 'bg-[#A3E635]/20 border-[#A3E635]/60 text-[#A3E635]'
                    : isToday
                    ? 'bg-white/[0.04] border-white/20 text-neutral-500 hover:border-white/40'
                    : 'bg-white/[0.02] border-white/[0.06] text-neutral-600 hover:border-white/20'
                }`}
                title={`${d}: ${done ? 'Completed' : 'Missed / Not recorded'}`}
              >
                {done ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : null}
              </button>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
};
