import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/ui/GlassCard';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ArrowRight, Clock, Globe, Calendar } from 'lucide-react';
import { ElarisLogo } from '@/components/ui/ElarisLogo';

function formatTimeForInput(timeStr?: string, defaultVal = '07:00'): string {
  if (!timeStr) return defaultVal;
  return timeStr.slice(0, 5);
}

function formatTimeForDb(timeStr: string, defaultVal = '07:00:00'): string {
  if (!timeStr) return defaultVal;
  const clean = timeStr.trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(clean)) return clean;
  if (/^\d{2}:\d{2}$/.test(clean)) return `${clean}:00`;
  return defaultVal;
}

export const OnboardingPage: React.FC = () => {
  const { profile, completeOnboarding } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.display_name || 'Achiever');
  const [timezone, setTimezone] = useState(
    profile?.timezone && profile.timezone !== 'UTC'
      ? profile.timezone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  );
  const [planningTime, setPlanningTime] = useState(
    formatTimeForInput(profile?.daily_planning_reminder_time, '07:00')
  );
  const [eveningTime, setEveningTime] = useState(
    formatTimeForInput(profile?.evening_review_reminder_time, '21:00')
  );
  const [weekStart, setWeekStart] = useState<number>(profile?.week_start_day ?? 1); // Monday
  const [isLoading, setIsLoading] = useState(false);

  // Synchronize state when profile finishes loading asynchronously
  useEffect(() => {
    if (profile) {
      if (profile.display_name) {
        setDisplayName(profile.display_name);
      }
      if (profile.timezone && profile.timezone !== 'UTC') {
        setTimezone(profile.timezone);
      }
      if (profile.daily_planning_reminder_time) {
        setPlanningTime(formatTimeForInput(profile.daily_planning_reminder_time, '07:00'));
      }
      if (profile.evening_review_reminder_time) {
        setEveningTime(formatTimeForInput(profile.evening_review_reminder_time, '21:00'));
      }
      if (typeof profile.week_start_day === 'number') {
        setWeekStart(profile.week_start_day);
      }
    }
  }, [profile]);

  const handleFinish = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    try {
      await completeOnboarding({
        display_name: displayName.trim() || 'Achiever',
        timezone,
        daily_planning_reminder_time: formatTimeForDb(planningTime, '07:00:00'),
        evening_review_reminder_time: formatTimeForDb(eveningTime, '21:00:00'),
        week_start_day: weekStart,
      });
      success('Workspace configured! Welcome to ELARIS.');
      navigate('/app/dashboard', { replace: true });
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to configure workspace', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="w-full max-w-lg relative z-10 space-y-6 animate-fade-in">
        <div className="text-center flex flex-col items-center">
          <ElarisLogo size="md" showTagline={true} />
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F5F5F5] tracking-tight mt-4">
            Configure Your Rhythm
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1A1] mt-1">
            Tailor reminders, timezones, and planning cadence to your workflow.
          </p>
        </div>

        <GlassCard elevated className="p-6 sm:p-8 border-[#292929] shadow-2xl">
          <form onSubmit={handleFinish} className="space-y-5">
            <Input
              label="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="w-full flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[#A1A1A1] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#737373]" />
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="bg-[#101010] text-[#F5F5F5] text-sm px-3.5 py-2.5 rounded-xl border border-[#292929] outline-none focus:border-[#484848]"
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
                <label className="text-xs font-medium text-[#A1A1A1] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#737373]" />
                  Week Starts On
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWeekStart(1)}
                    className={`py-2 text-xs font-medium rounded-xl border transition-all ${
                      weekStart === 1
                        ? 'bg-[#238636]/15 border-[#238636] text-[#3fb950]'
                        : 'bg-[#101010] border-[#292929] text-[#737373] hover:text-[#F5F5F5]'
                    }`}
                  >
                    Monday
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeekStart(0)}
                    className={`py-2 text-xs font-medium rounded-xl border transition-all ${
                      weekStart === 0
                        ? 'bg-[#238636]/15 border-[#238636] text-[#3fb950]'
                        : 'bg-[#101010] border-[#292929] text-[#737373] hover:text-[#F5F5F5]'
                    }`}
                  >
                    Sunday
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Daily Planning Reminder Time"
                type="time"
                value={planningTime}
                onChange={(e) => setPlanningTime(e.target.value)}
                leftIcon={<Clock className="w-4 h-4" />}
                helperText="Prompt if plan unfinalized (Default: 07:00 AM)"
              />

              <Input
                label="Evening Review Reminder Time"
                type="time"
                value={eveningTime}
                onChange={(e) => setEveningTime(e.target.value)}
                leftIcon={<Clock className="w-4 h-4" />}
                helperText="Review achievements & tomorrow (Default: 09:00 PM)"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#292929]">
              <button
                type="button"
                onClick={() => handleFinish()}
                className="text-xs text-[#737373] hover:text-[#A1A1A1] transition-colors"
              >
                Skip optional setup
              </button>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Launch Workspace
              </Button>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
};
