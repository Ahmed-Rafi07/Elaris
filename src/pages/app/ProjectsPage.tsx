import React, { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ProjectTaskStatus } from '@/types';
import { useProjects, useInvalidateWorkspace } from '@/hooks/useWorkspaceData';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectKanban } from '@/components/projects/ProjectKanban';
import { NewProjectModal } from '@/components/projects/NewProjectModal';
import { NewProjectTaskModal } from '@/components/projects/NewProjectTaskModal';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { QueryErrorState } from '@/components/ui/QueryErrorState';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import { Plus } from 'lucide-react';

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const { invalidateAll } = useInvalidateWorkspace();
  const projectsQuery = useProjects(user?.id);
  const projects = projectsQuery.data ?? [];
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // Modals
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskInitialStatus, setTaskInitialStatus] = useState<ProjectTaskStatus>('backlog');

  const refreshProjects = useCallback(() => {
    invalidateAll(user?.id);
  }, [invalidateAll, user?.id]);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
  const isLoading = projectsQuery.isPending && projectsQuery.data === undefined;
  const hasError = projectsQuery.isError && projectsQuery.data === undefined;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            Projects & Engineering
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Build products, track feature Kanban boards, and meet architectural milestones.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsProjectModalOpen(true)}
        >
          New Project
        </Button>
      </div>

      {/* Projects Horizontal Selector */}
      {!isLoading && projects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((proj) => (
            <div
              key={proj.id}
              onClick={() => setSelectedProjectId(proj.id)}
              className={`cursor-pointer rounded-2xl transition-all ${
                activeProject?.id === proj.id
                  ? 'ring-2 ring-[#A3E635] shadow-[0_0_20px_-3px_rgba(163,230,53,0.2)]'
                  : 'opacity-85 hover:opacity-100'
              }`}
            >
              <ProjectCard project={proj} onSelect={() => setSelectedProjectId(proj.id)} />
            </div>
          ))}
        </div>
      )}

      {/* Selected Project Workspace & Kanban Board */}
      {isLoading ? (
        <CardSkeleton />
      ) : hasError ? (
        <QueryErrorState
          title="Could not load projects"
          message="Unable to fetch your projects and Kanban tasks."
          onRetry={() => projectsQuery.refetch()}
        />
      ) : activeProject ? (
        <div className="space-y-4 pt-2">
          {/* Project Details Banner */}
          <GlassCard elevated className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#A3E635]">
                    Active Project Board
                  </span>
                </div>
                <h2 className="text-xl font-display font-bold text-white tracking-tight mt-1">
                  {activeProject.name}
                </h2>
                {activeProject.description && (
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed max-w-2xl">
                    {activeProject.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <Button
                  size="sm"
                  variant="primary"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setTaskInitialStatus('backlog');
                    setIsTaskModalOpen(true);
                  }}
                >
                  Add Task
                </Button>
              </div>
            </div>
          </GlassCard>

          {/* Kanban Board */}
          <ProjectKanban
            tasks={activeProject.tasks || []}
            onTasksChanged={refreshProjects}
            onAddTask={(status) => {
              setTaskInitialStatus(status);
              setIsTaskModalOpen(true);
            }}
          />
        </div>
      ) : (
        <GlassCard className="p-12 text-center text-neutral-500">
          No projects created yet. Click "New Project" to start tracking your build.
        </GlassCard>
      )}

      {/* Modals */}
      <NewProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onCreated={(p) => {
          setSelectedProjectId(p.id);
          refreshProjects();
        }}
      />

      {activeProject && (
        <NewProjectTaskModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          projectId={activeProject.id}
          defaultStatus={taskInitialStatus}
          onCreated={refreshProjects}
        />
      )}
    </div>
  );
};
