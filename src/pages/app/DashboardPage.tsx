import React, { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Task } from '@/types';
import { getTodayDateString } from '@/lib/utils';
import {
  useTasksForDate,
  useAllTasks,
  useDailyPlan,
  useStudySessions,
  usePlatforms,
  usePlatformActivities,
  useHabits,
  useHabitEntries,
  useProjects,
  useGoals,
  useInvalidateWorkspace,
} from '@/hooks/useWorkspaceData';
import { ProgressCard } from '@/components/dashboard/ProgressCard';
import { Heatmap } from '@/components/dashboard/Heatmap';
import { TodayTaskList } from '@/components/dashboard/TodayTaskList';
import { CodingOverview } from '@/components/dashboard/CodingOverview';
import { DeadlinesList } from '@/components/dashboard/DeadlinesList';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { TaskFormModal } from '@/components/planner/TaskFormModal';
import { ActivityLoggerModal } from '@/components/coding/ActivityLoggerModal';
import { AIDailyPlannerModal } from '@/components/planner/AIDailyPlannerModal';
import { CardSkeleton, HeatmapSkeleton, Skeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { CalendarCheck2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const todayStr = getTodayDateString(profile?.timezone);
  const { invalidateAll, invalidateTasksAndPlans } = useInvalidateWorkspace();

  const tasksQuery = useTasksForDate(user?.id, todayStr);
  const allTasksQuery = useAllTasks(user?.id);
  const planQuery = useDailyPlan(user?.id, todayStr);
  const studyQuery = useStudySessions(user?.id);
  const platformsQuery = usePlatforms(user?.id);
  const activitiesQuery = usePlatformActivities(user?.id);
  const habitsQuery = useHabits(user?.id);
  const habitEntriesQuery = useHabitEntries(user?.id);
  const projectsQuery = useProjects(user?.id);
  const goalsQuery = useGoals(user?.id);

  const todayTasks = tasksQuery.data ?? [];
  const allTasks = allTasksQuery.data ?? [];
  const dailyPlan = planQuery.data ?? null;
  const studySessions = studyQuery.data ?? [];
  const platforms = platformsQuery.data ?? [];
  const activities = activitiesQuery.data ?? [];
  const habits = habitsQuery.data ?? [];
  const habitEntries = habitEntriesQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const goals = goalsQuery.data ?? [];

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isActivityLoggerOpen, setIsActivityLoggerOpen] = useState(false);
  const [activePlatformId, setActivePlatformId] = useState<string | undefined>();
  const [isAiPlannerOpen, setIsAiPlannerOpen] = useState(false);

  const refreshTasks = useCallback(() => {
    invalidateTasksAndPlans(user?.id);
  }, [invalidateTasksAndPlans, user?.id]);

  const refreshAll = useCallback(() => {
    invalidateAll(user?.id);
  }, [invalidateAll, user?.id]);

  const isCoreLoading =
    (tasksQuery.isPending && tasksQuery.data === undefined) ||
    (planQuery.isPending && planQuery.data === undefined);

  const hasCoreError =
    (tasksQuery.isError && tasksQuery.data === undefined) ||
    (planQuery.isError && planQuery.data === undefined);

  // Derived today stats
  const completedTasksCount = todayTasks.filter((t) => t.is_completed).length;
  const todayStudyMins = studySessions
    .filter((s) => s.session_date === todayStr)
    .reduce((acc, curr) => acc + curr.duration_minutes, 0);

  const todayCodingActivities = activities.filter((a) => a.entry_date === todayStr);
  const todayHabitCompletions = habitEntries.filter(
    (e) => e.entry_date === todayStr && e.is_completed
  ).length;

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Header & Plan Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-neutral-400">
            <span>Welcome back, {profile?.display_name || 'Achiever'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight mt-1">
            Make today count.
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Plan deliberately. Focus on what matters. Track your progress.
          </p>
        </div>

        {/* Daily Plan Finalization Status Indicator (never flashes open before planQuery resolves) */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {planQuery.isPending && planQuery.data === undefined ? (
            <Skeleton className="w-40 h-8 rounded-xl" />
          ) : planQuery.isError && planQuery.data === undefined ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => planQuery.refetch()}
              className="text-xs"
            >
              Retry plan status
            </Button>
          ) : dailyPlan?.is_finalized ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8CFA5]/15 border border-[#E8CFA5]/30 text-xs font-medium text-[#E8CFA5]">
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>Today's Plan Finalized</span>
            </span>
          ) : (
            <Button
              size="sm"
              variant="outline"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/app/today')}
              className="text-xs"
            >
              Your day is open · Plan now
            </Button>
          )}
        </div>
      </div>

      {hasCoreError ? (
        <QueryErrorState
          title="Could not load dashboard telemetry"
          message="Your data could not be synced from the server."
          onRetry={refreshAll}
        />
      ) : (
        <>
          {/* Primary Execution Stat Ring & Supporting Metrics */}
          {isCoreLoading ? (
            <CardSkeleton />
          ) : (
            <ProgressCard
              completedTasks={completedTasksCount}
              totalTasks={todayTasks.length}
              studyMinutes={todayStudyMins}
              codingSessions={todayCodingActivities.length}
              habitsCompleted={todayHabitCompletions}
              totalHabits={habits.length}
            />
          )}

          {/* Quick Action Ribbon */}
          <QuickActions
            onAddTask={() => {
              setEditingTask(null);
              setIsTaskModalOpen(true);
            }}
            onRecordCoding={() => {
              setActivePlatformId(undefined);
              setIsActivityLoggerOpen(true);
            }}
            onOpenAiPlanner={() => setIsAiPlannerOpen(true)}
          />

          {/* Two Column Section: Today's Tasks + Coding Practice */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <TodayTaskList
                tasks={todayTasks}
                todayDate={todayStr}
                isLoading={tasksQuery.isPending && tasksQuery.data === undefined}
                isError={tasksQuery.isError && tasksQuery.data === undefined}
                onRetry={() => tasksQuery.refetch()}
                onTasksChanged={refreshTasks}
                onEditTask={(t) => {
                  setEditingTask(t);
                  setIsTaskModalOpen(true);
                }}
              />
            </div>

            <div className="space-y-6">
              <CodingOverview
                platforms={platforms}
                activities={todayCodingActivities}
                onOpenLogger={(pId) => {
                  setActivePlatformId(pId);
                  setIsActivityLoggerOpen(true);
                }}
              />
              <DeadlinesList projects={projects} goals={goals} />
            </div>
          </div>

          {/* Yearly Contribution Heatmap */}
          {allTasksQuery.isPending && allTasksQuery.data === undefined ? (
            <HeatmapSkeleton />
          ) : (
            <Heatmap
              tasks={allTasks}
              studySessions={studySessions}
              platformActivities={activities}
              habitEntries={habitEntries}
            />
          )}
        </>
      )}

      {/* Modals */}
      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        defaultDate={todayStr}
        taskToEdit={editingTask}
        onTaskSaved={refreshTasks}
      />

      <ActivityLoggerModal
        isOpen={isActivityLoggerOpen}
        onClose={() => setIsActivityLoggerOpen(false)}
        platforms={platforms}
        defaultPlatformId={activePlatformId}
        onActivityLogged={refreshAll}
      />

      <AIDailyPlannerModal
        isOpen={isAiPlannerOpen}
        onClose={() => setIsAiPlannerOpen(false)}
        targetDate={todayStr}
        onPlanCreated={refreshTasks}
      />
    </div>
  );
};
