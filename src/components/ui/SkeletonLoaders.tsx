// ==============================================================================
// LIFESYNC 2.0 — SKELETON LOADING COMPONENTS
// ==============================================================================

import React from 'react';
import { cn } from '@/lib/utils';
import { GlassCard } from './GlassCard';

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div
      className={cn(
        'rounded-xl bg-white/[0.04] skeleton-shimmer',
        className
      )}
    />
  );
};

export const CardSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <GlassCard className={cn('p-6 space-y-4', className)}>
      <div className="flex items-center justify-between">
        <Skeleton className="w-32 h-5" />
        <Skeleton className="w-16 h-4" />
      </div>
      <Skeleton className="w-full h-16" />
      <div className="grid grid-cols-3 gap-3 pt-2">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    </GlassCard>
  );
};

export const TaskListSkeleton: React.FC = () => {
  return (
    <GlassCard className="p-6 space-y-3">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
        <Skeleton className="w-36 h-5" />
        <Skeleton className="w-20 h-4" />
      </div>
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center gap-3"
          >
            <Skeleton className="w-5 h-5 rounded-md flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="w-3/4 h-4" />
              <Skeleton className="w-1/2 h-3" />
            </div>
            <Skeleton className="w-14 h-5 rounded-md" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
};

export const HeatmapSkeleton: React.FC = () => {
  return (
    <GlassCard className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="w-48 h-5" />
        <Skeleton className="w-24 h-6" />
      </div>
      <Skeleton className="w-full h-32 rounded-xl" />
      <div className="flex justify-between">
        <Skeleton className="w-40 h-3" />
        <Skeleton className="w-28 h-3" />
      </div>
    </GlassCard>
  );
};

