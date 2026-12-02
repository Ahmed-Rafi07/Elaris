import React, { useState, useEffect, useMemo } from 'react';
import { Search, Check, FolderGit2, GraduationCap, Target, Flame, ArrowRight } from 'lucide-react';
import { Modal } from '@/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Task, Project, Subject, Goal, Habit } from '@/types';
import { useNavigate } from 'react-router-dom';

export const SearchModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);

  useEffect(() => {
    if (isOpen && user?.id) {
      Promise.all([
        api.getAllTasks(user.id),
        api.getProjects(user.id),
        api.getSubjects(user.id),
        api.getGoals(user.id),
        api.getHabits(user.id),
      ]).then(([t, p, s, g, h]) => {
        setTasks(t);
        setProjects(p);
        setSubjects(s);
        setGoals(g);
        setHabits(h);
      });
    }
  }, [isOpen, user?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { tasks: [], projects: [], subjects: [], goals: [], habits: [] };

    return {
      tasks: tasks.filter((t) => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)).slice(0, 5),
      projects: projects.filter((p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)).slice(0, 3),
      subjects: subjects.filter((s) => s.name.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q)).slice(0, 3),
      goals: goals.filter((g) => g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)).slice(0, 3),
      habits: habits.filter((h) => h.title.toLowerCase().includes(q)).slice(0, 3),
    };
  }, [query, tasks, projects, subjects, goals, habits]);

  const hasResults =
    filtered.tasks.length > 0 ||
    filtered.projects.length > 0 ||
    filtered.subjects.length > 0 ||
    filtered.goals.length > 0 ||
    filtered.habits.length > 0;

  const handleSelect = (url: string) => {
    onClose();
    navigate(url);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Universal Search" maxWidth="lg">
      <div className="space-y-4">
        <div className="relative flex items-center">
          <Search className="w-5 h-5 absolute left-3.5 text-[#737373]" />
          <input
            autoFocus
            type="text"
            placeholder="Search tasks, projects, subjects, goals, habits..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-[#101010] border border-[#292929] rounded-xl text-[#F5F5F5] placeholder-[#737373] focus:outline-none focus:border-[#484848] text-sm"
          />
        </div>

        {query.trim().length > 0 && !hasResults && (
          <div className="text-center py-8 text-[#737373] text-sm">
            No matching records found for "{query}".
          </div>
        )}

        <div className="max-h-80 overflow-y-auto space-y-4 pr-1">
          {/* Tasks */}
          {filtered.tasks.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#737373] mb-2">
                Tasks ({filtered.tasks.length})
              </div>
              <div className="space-y-1">
                {filtered.tasks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleSelect(`/app/planner?date=${t.plan_date}`)}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#141414] text-left transition-colors border border-transparent hover:border-[#292929]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border ${
                          t.is_completed
                            ? 'bg-[#238636] border-[#238636] text-white'
                            : 'bg-[#101010] border-[#292929]'
                        }`}
                      >
                        {t.is_completed && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="text-sm text-[#F5F5F5] truncate">{t.title}</span>
                      <span className="text-xs text-[#737373] font-mono">{t.plan_date}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#737373]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Projects */}
          {filtered.projects.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#737373] mb-2">
                Projects ({filtered.projects.length})
              </div>
              <div className="space-y-1">
                {filtered.projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelect('/app/projects')}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#141414] text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FolderGit2 className="w-4 h-4 text-[#A1A1A1] flex-shrink-0" />
                      <span className="text-sm text-[#F5F5F5] truncate">{p.name}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#737373]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subjects */}
          {filtered.subjects.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#737373] mb-2">
                Study Room ({filtered.subjects.length})
              </div>
              <div className="space-y-1">
                {filtered.subjects.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleSelect('/app/study')}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#141414] text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GraduationCap className="w-4 h-4 text-[#A1A1A1] flex-shrink-0" />
                      <span className="text-sm text-[#F5F5F5] truncate">{s.name}</span>
                      {s.code && <span className="text-xs font-mono text-[#737373]">{s.code}</span>}
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#737373]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Goals */}
          {filtered.goals.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#737373] mb-2">
                Goals ({filtered.goals.length})
              </div>
              <div className="space-y-1">
                {filtered.goals.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => handleSelect('/app/goals')}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#141414] text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Target className="w-4 h-4 text-[#A1A1A1] flex-shrink-0" />
                      <span className="text-sm text-[#F5F5F5] truncate">{g.title}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#737373]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Habits */}
          {filtered.habits.length > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#737373] mb-2">
                Habits ({filtered.habits.length})
              </div>
              <div className="space-y-1">
                {filtered.habits.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => handleSelect('/app/habits')}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#141414] text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Flame className="w-4 h-4 text-[#A1A1A1] flex-shrink-0" />
                      <span className="text-sm text-[#F5F5F5] truncate">{h.title}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#737373]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
