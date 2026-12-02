import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { CodingPlatform, PlatformActivityEntry } from '@/types';
import { Code2, ArrowRight, ExternalLink, Plus } from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface CodingOverviewProps {
  platforms: CodingPlatform[];
  activities: PlatformActivityEntry[];
  onOpenLogger: (platformId?: string) => void;
}

export const CodingOverview: React.FC<CodingOverviewProps> = ({
  platforms,
  activities,
  onOpenLogger,
}) => {
  // Map today's activity per platform
  const todayActivityMap = new Map<string, number>();
  for (const act of activities) {
    const cur = todayActivityMap.get(act.platform_id) || 0;
    todayActivityMap.set(act.platform_id, cur + act.metric_value);
  }

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-[#E8CFA5]" />
          <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">Coding Practice</h3>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => onOpenLogger()}
            className="text-xs text-[#A6A19B] hover:text-[#F5F2ED]"
          >
            Log Entry
          </Button>
          <NavLink
            to="/app/coding"
            className="text-xs text-[#A6A19B] hover:text-[#F5F2ED] flex items-center gap-1 transition-colors"
          >
            <span>Manage</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>
      </div>

      <div className="space-y-3">
        {platforms.length === 0 ? (
          <div className="text-center py-6 text-[#77716A] text-xs">
            No platforms configured. Click Manage to configure LeetCode, GitHub, or custom platforms.
          </div>
        ) : (
          platforms.map((plat) => {
            const actual = todayActivityMap.get(plat.id) || 0;
            const target = plat.daily_target_value;
            const pct = target > 0 ? Math.min(Math.round((actual / target) * 100), 100) : 0;
            const isCompleted = actual >= target && target > 0;

            return (
              <div
                key={plat.id}
                className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-white/10 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#F5F2ED]">{plat.name}</span>
                    {plat.platform_url && (
                      <a
                        href={plat.platform_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#77716A] hover:text-[#F5F2ED] transition-colors"
                        aria-label={`Open ${plat.name}`}
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#A6A19B]">
                      {actual}/{target} {plat.daily_target_unit}
                    </span>
                    {isCompleted && (
                      <span className="text-[10px] font-mono uppercase bg-[#E8CFA5]/15 text-[#E8CFA5] px-1.5 py-0.5 rounded border border-[#E8CFA5]/30">
                        Target Met
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-white/[0.08] rounded-full mt-2.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#E8CFA5] to-[#DFA45D] transition-all duration-300 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </GlassCard>
  );
};
