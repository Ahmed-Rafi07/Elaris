import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Project, Goal } from '@/types';
import { Calendar, FolderGit2, Target, ArrowRight } from 'lucide-react';
import { formatShortDate } from '@/lib/utils';
import { NavLink } from 'react-router-dom';

interface DeadlinesListProps {
  projects: Project[];
  goals: Goal[];
}

export const DeadlinesList: React.FC<DeadlinesListProps> = ({ projects, goals }) => {
  // Aggregate items with target dates
  const items: Array<{
    id: string;
    title: string;
    type: 'project' | 'milestone' | 'goal';
    date: string;
    parentTitle?: string;
  }> = [];

  for (const p of projects) {
    if (p.target_date && p.status !== 'completed' && p.status !== 'archived') {
      items.push({ id: p.id, title: p.name, type: 'project', date: p.target_date });
    }
    for (const m of p.milestones || []) {
      if (m.target_date && !m.is_completed) {
        items.push({
          id: m.id,
          title: m.title,
          type: 'milestone',
          date: m.target_date,
          parentTitle: p.name,
        });
      }
    }
  }

  for (const g of goals) {
    if (g.target_date && g.status !== 'achieved') {
      items.push({ id: g.id, title: g.title, type: 'goal', date: g.target_date });
    }
  }

  items.sort((a, b) => a.date.localeCompare(b.date));
  const displayItems = items.slice(0, 5);

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#DFA45D]" />
          <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">Upcoming Deadlines</h3>
        </div>

        <NavLink
          to="/app/projects"
          className="text-xs text-[#A6A19B] hover:text-[#F5F2ED] flex items-center gap-1 transition-colors"
        >
          <span>Projects</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      <div className="space-y-2.5">
        {displayItems.length === 0 ? (
          <div className="text-center py-6 text-[#77716A] text-xs">
            No upcoming milestones or target dates scheduled.
          </div>
        ) : (
          displayItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.type === 'goal' ? (
                  <Target className="w-4 h-4 text-[#DFA45D] flex-shrink-0" />
                ) : (
                  <FolderGit2 className="w-4 h-4 text-[#A3E635] flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <span className="text-xs font-medium text-white truncate block">
                    {item.title}
                  </span>
                  {item.parentTitle && (
                    <span className="text-[10px] text-neutral-500 truncate block">
                      {item.parentTitle}
                    </span>
                  )}
                </div>
              </div>

              <span className="text-xs font-mono font-medium text-neutral-300 bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.06] flex-shrink-0">
                {formatShortDate(item.date)}
              </span>
            </div>
          ))
        )}
      </div>
    </GlassCard>
  );
};
