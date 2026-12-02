import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Subject, StudySession } from '@/types';
import { PomodoroTimer } from '@/components/study/PomodoroTimer';
import { SubjectTree } from '@/components/study/SubjectTree';
import { NewSubjectModal } from '@/components/study/NewSubjectModal';
import { NewModuleModal } from '@/components/study/NewModuleModal';
import { NewTopicModal } from '@/components/study/NewTopicModal';
import { Button } from '@/ui/Button';
import { GlassCard } from '@/ui/GlassCard';
import { Plus, Clock, BookOpen } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

export const StudyPage: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);

  // Modals
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [selectedSubjectIdForModule, setSelectedSubjectIdForModule] = useState<string>('');
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [selectedModuleIdForTopic, setSelectedModuleIdForTopic] = useState<string>('');

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [subs, sess] = await Promise.all([
        api.getSubjects(user.id),
        api.getStudySessions(user.id),
      ]);
      setSubjects(subs);
      setSessions(sess);
    } catch (err) {
      console.error(err);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalStudyMinutes = sessions.reduce((acc, curr) => acc + curr.duration_minutes, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            Study Room & Academic Mastery
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Structured syllabus breakdown, topic mastery, and focused deep work sessions.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsSubjectModalOpen(true)}
        >
          Add Course / Subject
        </Button>
      </div>

      {/* Two Column Layout: Focus Timer Chamber + Curriculum Tree */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Pomodoro Focus Chamber */}
        <div className="lg:col-span-1 space-y-6">
          <PomodoroTimer subjects={subjects} onSessionSaved={loadData} />

          {/* Recent Study Sessions */}
          <GlassCard className="p-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06] mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#7DD3FC]" />
                Recent Sessions ({sessions.length})
              </span>
              <span className="text-xs font-mono text-white font-medium">
                {formatDuration(totalStudyMinutes)} total
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {sessions.length === 0 ? (
                <p className="text-xs text-neutral-500 italic py-4 text-center">
                  No focus intervals logged yet. Start the chamber above.
                </p>
              ) : (
                sessions.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <span className="text-white font-medium block truncate">
                        {s.subject?.name || 'General Focus'}
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {s.session_date}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#7DD3FC] font-semibold flex-shrink-0">
                      {s.duration_minutes}m
                    </span>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Hierarchical Curriculum Syllabus */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#A3E635]" />
              <span>Curriculum & Topics</span>
            </h3>
            <span className="text-xs font-mono text-neutral-400">
              {subjects.length} active subject(s)
            </span>
          </div>

          <SubjectTree
            subjects={subjects}
            onSubjectsChanged={loadData}
            onAddModule={(subId) => {
              setSelectedSubjectIdForModule(subId);
              setIsModuleModalOpen(true);
            }}
            onAddTopic={(modId) => {
              setSelectedModuleIdForTopic(modId);
              setIsTopicModalOpen(true);
            }}
          />
        </div>
      </div>

      {/* Modals */}
      <NewSubjectModal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        onCreated={loadData}
      />

      <NewModuleModal
        isOpen={isModuleModalOpen}
        onClose={() => setIsModuleModalOpen(false)}
        subjectId={selectedSubjectIdForModule}
        onCreated={loadData}
      />

      <NewTopicModal
        isOpen={isTopicModalOpen}
        onClose={() => setIsTopicModalOpen(false)}
        moduleId={selectedModuleIdForTopic}
        onCreated={loadData}
      />
    </div>
  );
};
