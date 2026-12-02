import React, { useState, useEffect } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { BookOpen, Sparkles } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface ReflectionEditorProps {
  date: string;
  onSaved?: () => void;
}

export const ReflectionEditor: React.FC<ReflectionEditorProps> = ({ date, onSaved }) => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [highlights, setHighlights] = useState('');
  const [learned, setLearned] = useState('');
  const [challenges, setChallenges] = useState('');
  const [ideas, setIdeas] = useState('');
  const [priorities, setPriorities] = useState('');
  const [moodRating, setMoodRating] = useState<number>(4);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user?.id && date) {
      api.getDailyReflection(user.id, date).then((ref) => {
        if (ref) {
          setHighlights(ref.highlights || '');
          setLearned(ref.what_i_learned || '');
          setChallenges(ref.challenges || '');
          setIdeas(ref.ideas || '');
          setPriorities(ref.tomorrow_priorities || '');
          setMoodRating(ref.mood_rating || 4);
        } else {
          setHighlights('');
          setLearned('');
          setChallenges('');
          setIdeas('');
          setPriorities('');
          setMoodRating(4);
        }
      });
    }
  }, [user?.id, date]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    setIsLoading(true);
    try {
      await api.saveDailyReflection({
        user_id: user.id,
        entry_date: date,
        highlights: highlights.trim() || undefined,
        what_i_learned: learned.trim() || undefined,
        challenges: challenges.trim() || undefined,
        ideas: ideas.trim() || undefined,
        tomorrow_priorities: priorities.trim() || undefined,
        mood_rating: moodRating,
      });

      success('Daily reflection saved');
      onSaved?.();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to save reflection', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const moods = [
    { rating: 1, label: 'Exhausted' },
    { rating: 2, label: 'Challenging' },
    { rating: 3, label: 'Balanced' },
    { rating: 4, label: 'Productive' },
    { rating: 5, label: 'Peak Flow' },
  ];

  return (
    <GlassCard className="p-6">
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#E8CFA5]" />
            <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
              Daily Reflection & Highlights
            </h3>
          </div>

          {/* Mood rating selector */}
          <div className="flex items-center gap-1.5 bg-white/[0.03] p-1 rounded-xl border border-white/[0.06]">
            {moods.map((m) => (
              <button
                key={m.rating}
                type="button"
                onClick={() => setMoodRating(m.rating)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                  moodRating === m.rating
                    ? 'bg-gradient-to-r from-[#E8CFA5] to-[#DFA45D] text-[#090909] font-bold shadow-sm'
                    : 'text-[#A6A19B] hover:text-[#F5F2ED]'
                }`}
                title={m.label}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#A6A19B] block mb-1.5 font-mono">
              1. Key Highlights & Victories
            </label>
            <textarea
              rows={2}
              placeholder="What meaningful progress did you make today?"
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              className="w-full bg-white/[0.03] focus:bg-white/[0.05] text-sm p-3.5 rounded-xl border border-white/10 outline-none focus:border-[#E8CFA5]/50 text-[#F5F2ED] placeholder-[#77716A] transition-all resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#A6A19B] block mb-1.5 font-mono">
              2. What Did You Learn?
            </label>
            <textarea
              rows={2}
              placeholder="New insights, coding techniques, concepts, or mental models..."
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              className="w-full bg-white/[0.03] focus:bg-white/[0.05] text-sm p-3.5 rounded-xl border border-white/10 outline-none focus:border-[#E8CFA5]/50 text-[#F5F2ED] placeholder-[#77716A] transition-all resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#A6A19B] block mb-1.5 font-mono">
                3. Friction & Challenges
              </label>
              <textarea
                rows={2}
                placeholder="What slowed you down or needs troubleshooting?"
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                className="w-full bg-white/[0.03] focus:bg-white/[0.05] text-sm p-3.5 rounded-xl border border-white/10 outline-none focus:border-[#E8CFA5]/50 text-[#F5F2ED] placeholder-[#77716A] transition-all resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#A6A19B] block mb-1.5 font-mono">
                4. Tomorrow's Top Priorities
              </label>
              <textarea
                rows={2}
                placeholder="What must happen tomorrow first thing?"
                value={priorities}
                onChange={(e) => setPriorities(e.target.value)}
                className="w-full bg-white/[0.03] focus:bg-white/[0.05] text-sm p-3.5 rounded-xl border border-white/10 outline-none focus:border-[#E8CFA5]/50 text-[#F5F2ED] placeholder-[#77716A] transition-all resize-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-white/[0.06]">
          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Save Daily Reflection
          </Button>
        </div>
      </form>
    </GlassCard>
  );
};
