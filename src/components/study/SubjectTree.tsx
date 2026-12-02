import React, { useState } from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Subject, Topic, TopicStatus } from '@/types';
import { ChevronDown, ChevronRight, CheckCircle2, Circle, Clock, Plus, Star } from 'lucide-react';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';

interface SubjectTreeProps {
  subjects: Subject[];
  onSubjectsChanged: () => void;
  onAddModule: (subjectId: string) => void;
  onAddTopic: (moduleId: string) => void;
}

export const SubjectTree: React.FC<SubjectTreeProps> = ({
  subjects,
  onSubjectsChanged,
  onAddModule,
  onAddTopic,
}) => {
  const { success, error } = useToast();
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({
    [subjects[0]?.id || '']: true,
  });
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  const toggleSubject = (id: string) => {
    setExpandedSubjects((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUpdateTopicStatus = async (topic: Topic, nextStatus: TopicStatus) => {
    try {
      await api.updateTopic(topic.id, { status: nextStatus });
      success(`Topic updated to ${nextStatus.replace('_', ' ')}`);
      onSubjectsChanged();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update topic status', e.message);
    }
  };

  const handleUpdateConfidence = async (topic: Topic, level: number) => {
    try {
      await api.updateTopic(topic.id, { confidence_level: level });
      onSubjectsChanged();
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update confidence', e.message);
    }
  };

  return (
    <div className="space-y-4">
      {subjects.map((subject) => {
        const isSubOpen = Boolean(expandedSubjects[subject.id]);
        const allTopics = (subject.modules || []).flatMap((m) => m.topics || []);
        const completedTopics = allTopics.filter((t) => t.status === 'completed').length;
        const progressPct = allTopics.length > 0 ? Math.round((completedTopics / allTopics.length) * 100) : 0;

        return (
          <GlassCard key={subject.id} className="p-5 overflow-hidden">
            {/* Subject Header */}
            <div
              className="flex items-center justify-between cursor-pointer select-none group"
              onClick={() => toggleSubject(subject.id)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  className="p-1 text-neutral-400 group-hover:text-white transition-colors"
                >
                  {isSubOpen ? (
                    <ChevronDown className="w-5 h-5 text-[#A3E635]" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold text-white tracking-tight">
                      {subject.name}
                    </span>
                    {subject.code && (
                      <span className="text-xs font-mono text-neutral-400 px-1.5 py-0.5 rounded bg-white/[0.05]">
                        {subject.code}
                      </span>
                    )}
                    <span className="text-xs font-mono text-neutral-500">
                      ({subject.semester})
                    </span>
                  </div>
                  {subject.description && (
                    <p className="text-xs text-neutral-400 mt-0.5 truncate">{subject.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-xs font-mono text-white font-medium">
                    {completedTopics}/{allTopics.length} topics ({progressPct}%)
                  </span>
                  <div className="w-24 h-1.5 bg-white/[0.08] rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-[#A3E635] transition-all rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddModule(subject.id);
                  }}
                  className="text-xs"
                >
                  Add Module
                </Button>
              </div>
            </div>

            {/* Modules and Topics Accordion */}
            {isSubOpen && (
              <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-3 pl-2 sm:pl-6">
                {(subject.modules || []).length === 0 ? (
                  <p className="text-xs text-neutral-500 italic py-2">
                    No modules added to this subject yet. Click "+ Add Module" to begin structuring your curriculum.
                  </p>
                ) : (
                  subject.modules?.map((module) => {
                    const isModOpen = expandedModules[module.id] !== false; // default open
                    const modTopics = module.topics || [];
                    const modCompleted = modTopics.filter((t) => t.status === 'completed').length;

                    return (
                      <div
                        key={module.id}
                        className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-3.5"
                      >
                        <div
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() => toggleModule(module.id)}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-neutral-400">
                              {isModOpen ? (
                                <ChevronDown className="w-4 h-4 text-neutral-300" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-neutral-500" />
                              )}
                            </span>
                            <span className="text-sm font-medium text-neutral-200">
                              {module.name}
                            </span>
                            <span className="text-xs font-mono text-neutral-500">
                              ({modCompleted}/{modTopics.length})
                            </span>
                          </div>

                          <Button
                            size="sm"
                            variant="ghost"
                            leftIcon={<Plus className="w-3 h-3" />}
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddTopic(module.id);
                            }}
                            className="text-xs py-1 px-2"
                          >
                            Topic
                          </Button>
                        </div>

                        {isModOpen && (
                          <div className="mt-3 space-y-2 pl-6">
                            {modTopics.length === 0 ? (
                              <p className="text-xs text-neutral-500 italic">
                                No topics in this module. Click "+ Topic" to add.
                              </p>
                            ) : (
                              modTopics.map((topic) => {
                                const isDone = topic.status === 'completed';
                                return (
                                  <div
                                    key={topic.id}
                                    className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition-colors border border-white/[0.03]"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateTopicStatus(
                                            topic,
                                            isDone ? 'in_progress' : 'completed'
                                          )
                                        }
                                        className="text-neutral-400 hover:text-white transition-colors"
                                      >
                                        {isDone ? (
                                          <CheckCircle2 className="w-4 h-4 text-[#A3E635]" />
                                        ) : (
                                          <Circle className="w-4 h-4 text-neutral-500" />
                                        )}
                                      </button>
                                      <span
                                        className={`text-xs font-medium truncate ${
                                          isDone ? 'text-neutral-500 line-through' : 'text-neutral-200'
                                        }`}
                                      >
                                        {topic.title}
                                      </span>
                                    </div>

                                    {/* Confidence & effort details */}
                                    <div className="flex items-center gap-3 flex-shrink-0">
                                      {/* Confidence Rating dots/stars */}
                                      <div className="flex items-center gap-0.5" title="Confidence rating (1-5)">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                          <button
                                            key={star}
                                            type="button"
                                            onClick={() => handleUpdateConfidence(topic, star)}
                                            className="text-neutral-600 hover:text-[#FBBF24] p-0.5"
                                          >
                                            <Star
                                              className={`w-3 h-3 ${
                                                (topic.confidence_level || 0) >= star
                                                  ? 'text-[#FBBF24] fill-[#FBBF24]'
                                                  : 'text-neutral-700'
                                              }`}
                                            />
                                          </button>
                                        ))}
                                      </div>

                                      <span className="text-[11px] font-mono text-neutral-500 flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {topic.estimated_minutes}m
                                      </span>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </GlassCard>
        );
      })}
    </div>
  );
};
