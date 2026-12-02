import React, { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  usePlatforms,
  usePlatformActivities,
  useInvalidateWorkspace,
} from '@/hooks/useWorkspaceData';
import { PlatformCard } from '@/components/coding/PlatformCard';
import { ActivityLoggerModal } from '@/components/coding/ActivityLoggerModal';
import { PlatformFormModal } from '@/components/coding/PlatformFormModal';
import { TaskListSkeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import { Code2, Plus, Calendar } from 'lucide-react';
import { getTodayDateString } from '@/lib/utils';

export const CodingPage: React.FC = () => {
  const { user, profile } = useAuth();
  const todayStr = getTodayDateString(profile?.timezone);
  const { invalidateAll } = useInvalidateWorkspace();

  const platformsQuery = usePlatforms(user?.id);
  const activitiesQuery = usePlatformActivities(user?.id);

  const platforms = platformsQuery.data ?? [];
  const activities = activitiesQuery.data ?? [];
  const [isLoggerOpen, setIsLoggerOpen] = useState(false);
  const [activePlatformId, setActivePlatformId] = useState<string | undefined>();
  const [isPlatformModalOpen, setIsPlatformModalOpen] = useState(false);

  const loadData = useCallback(() => {
    invalidateAll(user?.id);
  }, [invalidateAll, user?.id]);

  const isLoading =
    (platformsQuery.isPending && platformsQuery.data === undefined) ||
    (activitiesQuery.isPending && activitiesQuery.data === undefined);

  const hasError =
    (platformsQuery.isError && platformsQuery.data === undefined) ||
    (activitiesQuery.isError && activitiesQuery.data === undefined);

  const todayActivities = activities.filter((a) => a.entry_date === todayStr);
  const totalProblemsToday = todayActivities
    .filter((a) => a.metric_name === 'problems_solved')
    .reduce((acc, curr) => acc + curr.metric_value, 0);

  const totalCommitsToday = todayActivities
    .filter((a) => a.metric_name === 'commits_recorded')
    .reduce((acc, curr) => acc + curr.metric_value, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            Coding Platform Tracker
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Monitor daily problem solving, algorithm practice, and repository commits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsPlatformModalOpen(true)}
          >
            Add Platform
          </Button>

          <Button
            size="sm"
            variant="primary"
            leftIcon={<Code2 className="w-3.5 h-3.5" />}
            onClick={() => {
              setActivePlatformId(undefined);
              setIsLoggerOpen(true);
            }}
          >
            Record Activity
          </Button>
        </div>
      </div>

      {/* Today's Summary Ribbon */}
      <GlassCard elevated className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div>
          <span className="text-xs text-neutral-400 font-mono">Today's Practice</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-0.5">
            {todayActivities.length} logs
          </div>
        </div>

        <div>
          <span className="text-xs text-neutral-400 font-mono">Problems Solved</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-[#A3E635] mt-0.5">
            {totalProblemsToday}
          </div>
        </div>

        <div>
          <span className="text-xs text-neutral-400 font-mono">Commits Recorded</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-[#7DD3FC] mt-0.5">
            {totalCommitsToday}
          </div>
        </div>

        <div>
          <span className="text-xs text-neutral-400 font-mono">Platforms Tracked</span>
          <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-0.5">
            {platforms.length}
          </div>
        </div>
      </GlassCard>

      {/* Platforms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {platforms.map((plat) => (
          <PlatformCard
            key={plat.id}
            platform={plat}
            entries={todayActivities.filter((a) => a.platform_id === plat.id)}
            onLog={(pId) => {
              setActivePlatformId(pId);
              setIsLoggerOpen(true);
            }}
          />
        ))}
      </div>

      {/* Historical Activity Table */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#A3E635]" />
            <h3 className="text-base font-semibold text-white tracking-tight">
              Recent Activity Feed
            </h3>
          </div>
          <span className="text-xs font-mono text-neutral-400">Total Entries: {activities.length}</span>
        </div>

        <div className="divide-y divide-white/[0.04]">
          {isLoading ? (
            <div className="py-4">
              <TaskListSkeleton />
            </div>
          ) : hasError ? (
            <QueryErrorState
              title="Could not load coding logs"
              message="Failed to retrieve coding platform records."
              onRetry={() => {
                platformsQuery.refetch();
                activitiesQuery.refetch();
              }}
            />
          ) : activities.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500 italic">
              No coding activities recorded yet. Click "Record Activity" to log your first problem!
            </div>
          ) : (
            activities.slice(0, 10).map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-neutral-400 w-24">
                    {act.entry_date}
                  </span>
                  <span className="font-semibold text-white">
                    {act.platform?.name || 'Platform'}
                  </span>
                  <span className="text-neutral-400 truncate max-w-xs sm:max-w-md">
                    {act.notes || act.metric_name.replace('_', ' ')}
                  </span>
                </div>

                <span className="font-mono font-semibold text-[#A3E635]">
                  +{act.metric_value} {act.platform?.daily_target_unit || 'units'}
                </span>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Modals */}
      <ActivityLoggerModal
        isOpen={isLoggerOpen}
        onClose={() => setIsLoggerOpen(false)}
        platforms={platforms}
        defaultPlatformId={activePlatformId}
        onActivityLogged={loadData}
      />

      <PlatformFormModal
        isOpen={isPlatformModalOpen}
        onClose={() => setIsPlatformModalOpen(false)}
        onPlatformCreated={loadData}
      />
    </div>
  );
};
