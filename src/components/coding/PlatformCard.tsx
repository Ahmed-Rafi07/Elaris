import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { CodingPlatform, PlatformActivityEntry } from '@/types';
import { ExternalLink, Plus, Code2 } from 'lucide-react';

interface PlatformCardProps {
  platform: CodingPlatform;
  entries: PlatformActivityEntry[];
  onLog: (platformId: string) => void;
}

export const PlatformCard: React.FC<PlatformCardProps> = ({ platform, entries, onLog }) => {
  const totalValue = entries.reduce((acc, curr) => acc + curr.metric_value, 0);
  const target = platform.daily_target_value;
  const pct = target > 0 ? Math.min(Math.round((totalValue / target) * 100), 100) : 0;
  const isTargetAchieved = totalValue >= target && target > 0;

  return (
    <GlassCard className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#A3E635]">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-semibold text-white tracking-tight flex items-center gap-1.5">
                {platform.name}
                {platform.platform_url && (
                  <a
                    href={platform.platform_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-neutral-500 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </h4>
              {platform.username && (
                <span className="text-xs font-mono text-neutral-400">@{platform.username}</span>
              )}
            </div>
          </div>

          {isTargetAchieved ? (
            <span className="text-[11px] font-mono uppercase tracking-wider bg-[#A3E635]/15 text-[#A3E635] px-2 py-0.5 rounded border border-[#A3E635]/30">
              Completed
            </span>
          ) : (
            <span className="text-[11px] font-mono text-neutral-400 bg-white/[0.04] px-2 py-0.5 rounded">
              In Progress
            </span>
          )}
        </div>

        {/* Progress Display */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-mono mb-1.5">
            <span className="text-neutral-400">Today's Progress</span>
            <span className="text-white font-semibold">
              {totalValue} / {target} {platform.daily_target_unit}
            </span>
          </div>

          <div className="w-full h-2 bg-white/[0.08] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#A3E635] transition-all duration-300 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Recent logs */}
        <div className="mt-4 pt-3 border-t border-white/[0.06] space-y-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
            Today's Log Entries ({entries.length})
          </span>
          {entries.length === 0 ? (
            <p className="text-xs text-neutral-500 italic">No activity recorded today yet.</p>
          ) : (
            entries.map((e) => (
              <div key={e.id} className="text-xs text-neutral-300 flex items-center justify-between">
                <span className="truncate">{e.notes || e.metric_name}</span>
                <span className="font-mono text-[#A3E635] flex-shrink-0 ml-2">
                  +{e.metric_value}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-white/[0.06]">
        <Button
          size="sm"
          variant="secondary"
          className="w-full text-xs"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => onLog(platform.id)}
        >
          Record Entry
        </Button>
      </div>
    </GlassCard>
  );
};
