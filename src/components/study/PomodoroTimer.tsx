import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Play, Pause, RotateCcw, Check, Volume2, VolumeX, GraduationCap } from 'lucide-react';
import { Subject, Topic, StudySessionType } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getTodayDateString } from '@/lib/utils';

interface PomodoroTimerProps {
  subjects: Subject[];
  onSessionSaved?: () => void;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({ subjects, onSessionSaved }) => {
  const { user } = useAuth();
  const { success } = useToast();

  const [mode, setMode] = useState<StudySessionType>('pomodoro');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Durations in minutes
  const presets: Record<StudySessionType, number> = {
    pomodoro: 25,
    short_break: 5,
    long_break: 15,
    custom: 45,
    free_flow: 60,
  };

  const [initialMinutes, setInitialMinutes] = useState<number>(presets.pomodoro);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(presets.pomodoro * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const availableTopics: Topic[] = (selectedSubject?.modules || []).flatMap((m) => m.topics || []);

  // Web Audio chime sound
  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // A5
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // Audio context might be restricted before user interaction
    }
  }, [soundEnabled]);

  const switchMode = (newMode: StudySessionType) => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setMode(newMode);
    const mins = presets[newMode];
    setInitialMinutes(mins);
    setSecondsRemaining(mins * 60);
  };

  const handleStart = () => {
    setIsActive(true);
  };

  const handlePause = () => {
    setIsActive(false);
  };

  const handleReset = () => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setSecondsRemaining(initialMinutes * 60);
  };

  const completeSession = useCallback(async () => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    playChime();

    if (user?.id && initialMinutes > 0 && mode === 'pomodoro') {
      try {
        await api.createStudySession({
          user_id: user.id,
          subject_id: selectedSubjectId || undefined,
          topic_id: selectedTopicId || undefined,
          session_date: getTodayDateString(),
          duration_minutes: initialMinutes,
          session_type: mode,
          notes: 'Completed focus interval',
        });
        success(`Focus interval of ${initialMinutes} minutes logged!`);
        onSessionSaved?.();
      } catch (err) {
        console.error('Failed to log study session:', err);
      }
    }
  }, [user?.id, initialMinutes, mode, selectedSubjectId, selectedTopicId, playChime, success, onSessionSaved]);

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            completeSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, completeSession]);

  // Format MM:SS
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const totalSeconds = initialMinutes * 60;
  const progressPct = totalSeconds > 0 ? ((totalSeconds - secondsRemaining) / totalSeconds) * 100 : 0;

  return (
    <GlassCard elevated className="p-6 relative overflow-hidden flex flex-col items-center text-center">
      <div className="w-full flex items-center justify-between pb-4 border-b border-white/[0.06] mb-5">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-[#A3E635]" />
          <h3 className="text-base font-semibold text-white tracking-tight">Focus Chamber</h3>
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
          title={soundEnabled ? 'Chime sound enabled' : 'Sound muted'}
          aria-label="Toggle chime sound"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-[#A3E635]" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Mode Selectors */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] mb-6 select-none">
        <button
          onClick={() => switchMode('pomodoro')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === 'pomodoro'
              ? 'bg-[#A3E635] text-[#080A0D] font-semibold shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Pomodoro (25m)
        </button>
        <button
          onClick={() => switchMode('short_break')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === 'short_break'
              ? 'bg-white/20 text-white font-semibold'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Short Break (5m)
        </button>
        <button
          onClick={() => switchMode('long_break')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === 'long_break'
              ? 'bg-white/20 text-white font-semibold'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Long Break (15m)
        </button>
      </div>

      {/* Animated Circular Timer */}
      <div className="relative w-56 h-56 flex items-center justify-center my-2">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="44"
            className="text-white/[0.06]"
            strokeWidth="5"
            stroke="currentColor"
            fill="none"
          />
          <circle
            cx="50"
            cy="50"
            r="44"
            className="text-[#A3E635] transition-all duration-300"
            strokeWidth="5"
            strokeDasharray="276.46"
            strokeDashoffset={276.46 - (276.46 * progressPct) / 100}
            strokeLinecap="round"
            stroke="currentColor"
            fill="none"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-md">
            {timeFormatted}
          </span>
          <span className="text-xs uppercase font-mono tracking-widest text-neutral-400 mt-1 capitalize">
            {mode.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mt-6">
        <Button
          size="icon"
          variant="secondary"
          onClick={handleReset}
          title="Reset timer"
          aria-label="Reset timer"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>

        {isActive ? (
          <Button
            size="lg"
            variant="secondary"
            onClick={handlePause}
            leftIcon={<Pause className="w-5 h-5" />}
            className="px-6"
          >
            Pause
          </Button>
        ) : (
          <Button
            size="lg"
            variant="primary"
            onClick={handleStart}
            leftIcon={<Play className="w-5 h-5 fill-current" />}
            className="px-6"
          >
            Start Focus
          </Button>
        )}

        <Button
          size="icon"
          variant="secondary"
          onClick={completeSession}
          title="Mark session complete"
          aria-label="Mark session complete"
        >
          <Check className="w-4 h-4 text-[#A3E635]" />
        </Button>
      </div>

      {/* Tag Session to Subject & Topic */}
      <div className="w-full mt-6 pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
        <div>
          <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1 block">
            Target Subject (Optional)
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              setSelectedTopicId('');
            }}
            className="w-full bg-[#0D1117] text-xs text-[#F4F6F8] px-2.5 py-1.5 rounded-lg border border-white/10 outline-none focus:border-[#A3E635]/50"
          >
            <option value="">None (General Focus)</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1 block">
            Target Topic (Optional)
          </label>
          <select
            value={selectedTopicId}
            disabled={!selectedSubjectId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            className="w-full bg-[#0D1117] text-xs text-[#F4F6F8] px-2.5 py-1.5 rounded-lg border border-white/10 outline-none focus:border-[#A3E635]/50 disabled:opacity-50"
          >
            <option value="">None</option>
            {availableTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>
    </GlassCard>
  );
};
