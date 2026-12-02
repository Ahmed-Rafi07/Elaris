import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Project } from '@/types';
import { FolderGit2, GitBranch, Globe, Calendar, CheckCircle2 } from 'lucide-react';
import { calculateProjectProgress } from '@/lib/analytics';
import { formatShortDate } from '@/lib/utils';

interface ProjectCardProps {
  project: Project;
  onSelect: (project: Project) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onSelect }) => {
  const tasks = project.tasks || [];
  const milestones = project.milestones || [];
  const progressPct = calculateProjectProgress(tasks, milestones);

  const statusColors = {
    planned: 'text-neutral-400 bg-neutral-800/80 border-neutral-700/50',
    in_progress: 'text-[#A3E635] bg-[#A3E635]/15 border-[#A3E635]/30',
    paused: 'text-[#FBBF24] bg-[#FBBF24]/15 border-[#FBBF24]/30',
    completed: 'text-[#7DD3FC] bg-[#7DD3FC]/15 border-[#7DD3FC]/30',
    archived: 'text-neutral-500 bg-neutral-900 border-neutral-800',
  };

  return (
    <GlassCard
      interactive
      onClick={() => onSelect(project)}
      className="p-5 flex flex-col justify-between group"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/25 flex items-center justify-center text-[#A3E635] group-hover:border-[#A3E635] transition-colors">
              <FolderGit2 className="w-4 h-4" />
            </div>
            <h4 className="text-base font-semibold text-white tracking-tight group-hover:text-[#A3E635] transition-colors">
              {project.name}
            </h4>
          </div>

          <span
            className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border capitalize ${
              statusColors[project.status]
            }`}
          >
            {project.status.replace('_', ' ')}
          </span>
        </div>

        {project.description && (
          <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed mb-4">
            {project.description}
          </p>
        )}

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-mono mb-1.5">
            <span className="text-neutral-400">Total Progress</span>
            <span className="text-white font-semibold">{progressPct}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#A3E635] transition-all rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Milestones / Tasks count */}
        <div className="flex items-center gap-3 mt-4 text-xs font-mono text-neutral-400">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-neutral-500" />
            {tasks.filter((t) => t.status === 'completed').length}/{tasks.length} tasks
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-neutral-500" />
            {project.target_date ? formatShortDate(project.target_date) : 'No deadline'}
          </span>
        </div>
      </div>

      {/* External links */}
      {(project.repository_url || project.deployment_url) && (
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/[0.06] text-xs">
          {project.repository_url && (
            <a
              href={project.repository_url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-neutral-400 hover:text-white transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Repository</span>
            </a>
          )}
          {project.deployment_url && (
            <a
              href={project.deployment_url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-neutral-400 hover:text-white transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Live Site</span>
            </a>
          )}
        </div>
      )}
    </GlassCard>
  );
};
