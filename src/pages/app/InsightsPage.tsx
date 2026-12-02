// ==============================================================================
// LIFESYNC 2.0 — PERSONAL PROGRESS INSIGHTS ENGINE & PAGE
// ==============================================================================
// Dynamically generates objective, non-judgmental behavioral observations
// from actual historical database records with actionable next steps and dismiss capabilities.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { PersonalProgressInsight } from '@/types';
import { getTodayDateString, shiftDateString, cn } from '@/lib/utils';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { useToast } from '@/context/ToastContext';
import {
  Lightbulb,
  ArrowRight,
  X,
  TrendingUp,
  AlertCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const InsightsPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const todayStr = getTodayDateString(profile?.timezone);

  const [insights, setInsights] = useState<PersonalProgressInsight[]>([]);
  const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;

    const generateInsights = async () => {
      try {
        const [tasks, study, coding, habits, projects, dismissed] = await Promise.all([
          api.getAllTasks(user.id),
          api.getStudySessions(user.id),
          api.getPlatformActivities(user.id),
          api.getHabits(user.id),
          api.getProjects(user.id),
          api.getDismissedInsights(user.id),
        ]);

        setDismissedKeys(dismissed);

        const generated: PersonalProgressInsight[] = [];

        // 1. Completion Rate Observation
        const past7Days = Array.from({ length: 7 }, (_, i) => shiftDateString(todayStr, -i));
        const past7Tasks = tasks.filter((t) => past7Days.includes(t.plan_date));
        if (past7Tasks.length >= 5) {
          const completedCount = past7Tasks.filter((t) => t.is_completed).length;
          const rate = Math.round((completedCount / past7Tasks.length) * 100);

          if (rate >= 80) {
            generated.push({
              id: 'ins-comp-high',
              user_id: user.id,
              insight_key: 'high_completion_rate',
              title: 'Consistent Execution Discipline',
              observation: `You completed ${completedCount} of ${past7Tasks.length} tasks (${rate}%) over the past 7 days.`,
              actionable_step: 'Maintain your current task granularity and consider allocating 30 minutes to exploratory side projects.',
              category: 'tasks',
              type: 'positive',
              created_at: todayStr,
              dismissed: false,
            });
          } else if (rate < 50) {
            generated.push({
              id: 'ins-comp-low',
              user_id: user.id,
              insight_key: 'overplanning_alert',
              title: 'Potential Daily Overplanning Detected',
              observation: `Completion rate over the last 7 days is ${rate}%. Tasks may be planned in excessive quantity or duration.`,
              actionable_step: 'Cap tomorrow to 3 high-leverage priority tasks and reduce estimated durations by 25%.',
              category: 'tasks',
              type: 'attention',
              created_at: todayStr,
              dismissed: false,
            });
          }
        }

        // 2. Study & Focus Cadence
        const totalStudyMinutes = study.reduce((acc, curr) => acc + curr.duration_minutes, 0);
        if (totalStudyMinutes > 180) {
          generated.push({
            id: 'ins-study-deep',
            user_id: user.id,
            insight_key: 'deep_study_mastery',
            title: 'Sustained Deep Work Accumulation',
            observation: `You have logged ${Math.round(totalStudyMinutes / 60)} hours of dedicated study and deep focus.`,
            actionable_step: 'Schedule an evening review to synthesize key concepts into permanent notes.',
            category: 'study',
            type: 'positive',
            created_at: todayStr,
            dismissed: false,
          });
        }

        // 3. Coding Consistency
        if (coding.length > 0) {
          const distinctDays = new Set(coding.map((c) => c.entry_date)).size;
          if (distinctDays >= 3) {
            generated.push({
              id: 'ins-coding-cadence',
              user_id: user.id,
              insight_key: 'coding_frequency',
              title: 'Active Coding Practice Velocity',
              observation: `You logged engineering activity on ${distinctDays} separate days recently.`,
              actionable_step: 'Test your solutions with edge cases (e.g. empty inputs, large bounds) to verify asymptotic behavior.',
              category: 'coding',
              type: 'positive',
              created_at: todayStr,
              dismissed: false,
            });
          }
        }

        // 4. Habits Anchor System
        if (habits.length > 0) {
          generated.push({
            id: 'ins-habits-anchor',
            user_id: user.id,
            insight_key: 'habit_consistency_anchor',
            title: 'Habit Anchor Systems Active',
            observation: `You are currently tracking ${habits.length} recurring habits across your routine.`,
            actionable_step: 'Pair habit check-ins with your morning planning cadence for maximum adherence.',
            category: 'habits',
            type: 'positive',
            created_at: todayStr,
            dismissed: false,
          });
        }

        // 5. Project Stagnation Warning
        const activeProjects = projects.filter((p) => p.status === 'in_progress');
        for (const proj of activeProjects) {
          const daysSinceUpdate = Math.floor(
            (Date.now() - new Date(proj.updated_at).getTime()) / (1000 * 60 * 60 * 24)
          );
          if (daysSinceUpdate >= 7) {
            generated.push({
              id: `ins-proj-${proj.id}`,
              user_id: user.id,
              insight_key: `stagnant_project_${proj.id}`,
              title: `Project Stagnation: "${proj.name}"`,
              observation: `No new milestones or tasks have been completed for "${proj.name}" in over ${daysSinceUpdate} days.`,
              actionable_step: 'Break down the next milestone into an atomic 20-minute task for tomorrow.',
              category: 'projects',
              type: 'attention',
              created_at: todayStr,
              dismissed: false,
            });
            break;
          }
        }

        // Default baseline insight if user is just starting
        if (generated.length === 0) {
          generated.push({
            id: 'ins-baseline',
            user_id: user.id,
            insight_key: 'initial_momentum',
            title: 'Foundational Rhythm Establishing',
            observation: 'Your workspace is recording initial daily plans and focus intervals.',
            actionable_step: 'Finalize your daily plan before 10:00 AM each morning to establish a 7-day planning streak.',
            category: 'tasks',
            type: 'positive',
            created_at: todayStr,
            dismissed: false,
          });
        }

        setInsights(generated);
      } catch (err) {
        console.error('Failed to generate insights:', err);
      } finally {
        setIsLoading(false);
      }
    };

    generateInsights();
  }, [user?.id, todayStr]);

  const handleDismiss = async (key: string) => {
    if (!user?.id) return;
    try {
      await api.dismissInsight(user.id, key);
      setDismissedKeys((prev) => [...prev, key]);
      success('Insight dismissed');
    } catch (err) {
      console.error('Failed to dismiss insight:', err);
    }
  };

  const activeInsights = insights.filter((i) => !dismissedKeys.includes(i.insight_key));

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E8CFA5]/10 border border-[#E8CFA5]/20 text-[11px] font-mono text-[#E8CFA5]">
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Execution Intelligence</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F2ED] tracking-tight mt-1">
          Personal Progress Insights
        </h1>
        <p className="text-xs sm:text-sm text-[#A6A19B] mt-1">
          Objective observations and actionable recommendations derived strictly from your saved activity logs.
        </p>
      </div>

      {/* Insights Stream */}
      <div className="space-y-4">
        {isLoading ? (
          <GlassCard className="p-8 text-center text-[#77716A]">
            <p className="text-sm font-mono text-[#A6A19B]">Analyzing historical productivity logs...</p>
          </GlassCard>
        ) : activeInsights.length === 0 ? (
          <GlassCard className="p-8 text-center text-[#77716A]">
            <CheckCircle2 className="w-8 h-8 text-[#79B99A] mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-[#F5F2ED]">All Insights Addressed</h3>
            <p className="text-xs text-[#A6A19B] mt-1">
              Check back as you log more tasks, study sessions, and coding practice.
            </p>
          </GlassCard>
        ) : (
          activeInsights.map((insight) => (
            <GlassCard
              key={insight.id}
              className="p-6 transition-all hover:border-white/[0.14] space-y-3 relative overflow-hidden"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
                      insight.type === 'positive'
                        ? 'bg-[#79B99A]/15 text-[#79B99A] border border-[#79B99A]/30'
                        : insight.type === 'attention'
                        ? 'bg-[#E4B46F]/15 text-[#E4B46F] border border-[#E4B46F]/30'
                        : 'bg-[#E8CFA5]/15 text-[#E8CFA5] border border-[#E8CFA5]/30'
                    )}
                  >
                    {insight.type === 'positive' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : insight.type === 'attention' ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
                      {insight.title}
                    </h3>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#77716A]">
                      {insight.category}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleDismiss(insight.insight_key)}
                  className="p-1 rounded-lg text-[#77716A] hover:text-[#F5F2ED] hover:bg-white/[0.05] transition-all"
                  title="Dismiss this insight"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Observation statement */}
              <p className="text-sm text-[#A6A19B] leading-relaxed">
                {insight.observation}
              </p>

              {/* Actionable recommendation */}
              <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-start justify-between gap-3">
                <div className="text-xs text-[#F5F2ED]">
                  <span className="text-[#E8CFA5] font-semibold mr-1.5">Recommended Next Step:</span>
                  {insight.actionable_step}
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => {
                    if (insight.category === 'tasks') navigate('/app/planner');
                    else if (insight.category === 'coding') navigate('/app/coding');
                    else if (insight.category === 'study') navigate('/app/focus');
                    else navigate('/app/dashboard');
                  }}
                  className="text-xs text-[#E8CFA5] hover:text-white flex-shrink-0"
                >
                  Act Now
                </Button>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
};
