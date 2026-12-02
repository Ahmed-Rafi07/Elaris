// ==============================================================================
// ELARIS — AI ACCOUNTABILITY COACH PAGE
// ==============================================================================

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { aiCoachService } from '@/services/aiCoachService';
import {
  Task,
  StudySession,
  PlatformActivityEntry,
  AIConversation,
  AIMessage,
  AIStructuredEvaluation,
  TechnicalAnswerEvaluation,
  AICoachInteractionMode,
} from '@/types';
import { getTodayDateString, formatFriendlyDate, cn } from '@/lib/utils';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { useToast } from '@/context/ToastContext';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import {
  Bot,
  Send,
  Plus,
  ShieldCheck,
  CheckCircle2,
  Award,
  ChevronRight,
  FileCheck,
  MessageSquare,
  Sparkles,
  HelpCircle,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  BookOpen,
} from 'lucide-react';

export const AICoachPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { success, error, info } = useToast();
  const todayStr = getTodayDateString(profile?.timezone);

  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<AIConversation | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmedEvals, setConfirmedEvals] = useState<Record<string, boolean>>({});

  // 3 Explicit Interaction Modes
  // manualMode tracks explicit user clicks on mode selector; null means auto-detect from context
  const [manualMode, setManualMode] = useState<AICoachInteractionMode | null>(null);

  // Error & Retry state
  const [lastError, setLastError] = useState<{
    message: string;
    failedInput: string;
    mode: AICoachInteractionMode;
    questionContext?: string;
  } | null>(null);

  // Today's context
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [todayStudy, setTodayStudy] = useState<StudySession[]>([]);
  const [todayCoding, setTodayCoding] = useState<PlatformActivityEntry[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Inspect recent assistant message to detect if a technical question was asked
  const questionContext = aiCoachService.extractQuestionContext(
    messages.map((m) => ({
      sender: m.sender as 'user' | 'assistant',
      content: m.content,
      hasEvaluation: Boolean(m.evaluation || m.technical_evaluation),
    }))
  );

  // Auto-detect mode based on question context if user hasn't explicitly clicked a mode
  const interactionMode: AICoachInteractionMode =
    manualMode !== null ? manualMode : questionContext ? 'evaluate_answer' : 'chat';

  // Load user's conversations, tasks, and existing XP confirmations
  useEffect(() => {
    if (!user?.id) return;

    const loadInitial = async () => {
      try {
        const [convs, tasks, study, coding, ledger] = await Promise.all([
          api.getAIConversations(user.id),
          api.getTasksForDate(user.id, todayStr),
          api.getStudySessions(user.id, todayStr),
          api.getPlatformActivities(user.id, todayStr),
          api.getXpLedger(user.id),
        ]);

        setConversations(convs);
        setTodayTasks(tasks);
        setTodayStudy(study);
        setTodayCoding(coding);

        // Restore confirmed evaluations from XP ledger by exact source_id so confirmation state survives refresh
        const confirmedMap: Record<string, boolean> = {};
        for (const entry of ledger) {
          if (entry.source_type === 'ai_review_verified') {
            confirmedMap[entry.source_id] = true;
          }
        }
        setConfirmedEvals(confirmedMap);

        if (convs.length > 0) {
          const todayExisting = convs.find((c) => c.context_date === todayStr);
          const targetConv = todayExisting || convs[0];
          setActiveConversation(targetConv);
          const msgs = await api.getAIMessages(targetConv.id);
          setMessages(msgs);
        } else {
          await startNewDebrief(tasks, study, coding);
        }
      } catch (err) {
        console.error('Failed to load AI conversations:', err);
      }
    };

    loadInitial();
  }, [user?.id, todayStr]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  const selectConversation = async (conv: AIConversation) => {
    setActiveConversation(conv);
    setLastError(null);
    setManualMode(null);
    try {
      const msgs = await api.getAIMessages(conv.id);
      setMessages(msgs);
    } catch (err) {
      console.error('Failed to load messages for conversation:', err);
    }
  };

  const startNewDebrief = async (
    tasksOverride?: Task[],
    studyOverride?: StudySession[],
    codingOverride?: PlatformActivityEntry[]
  ) => {
    if (!user?.id) return;

    const existingToday = conversations.find((c) => c.context_date === todayStr);
    if (existingToday && !tasksOverride) {
      selectConversation(existingToday);
      info("Switched to today's active debrief session");
      return;
    }

    try {
      const currentTasks = tasksOverride || todayTasks;
      const currentStudy = studyOverride || todayStudy;
      const currentCoding = codingOverride || todayCoding;

      const newConv = await api.createAIConversation(
        user.id,
        `Accountability Debrief · ${formatFriendlyDate(todayStr)}`,
        todayStr
      );

      const welcomeText = aiCoachService.generateWelcomeDebrief(
        profile?.display_name || 'Achiever',
        todayStr,
        currentTasks,
        currentStudy,
        currentCoding
      );

      const welcomeMsg = await api.saveAIMessage({
        conversation_id: newConv.id,
        user_id: user.id,
        sender: 'assistant',
        content: welcomeText,
        interaction_mode: 'chat',
      });

      setConversations((prev) => [newConv, ...prev]);
      setActiveConversation(newConv);
      setMessages([welcomeMsg]);
      setLastError(null);
      setManualMode(null);
      success('Started daily debrief session');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to start debrief', e.message);
    }
  };

  const handleSendMessage = async (
    e?: React.FormEvent,
    retryPayload?: { text: string; mode: AICoachInteractionMode; questionContext?: string }
  ) => {
    if (e) e.preventDefault();

    const userText = (retryPayload ? retryPayload.text : inputValue).trim();
    if (!userText || !activeConversation || !user?.id || isProcessing) return;

    const modeOverride = retryPayload ? retryPayload.mode : manualMode ?? undefined;
    const modeToSend = modeOverride || interactionMode;
    const activeQuestionContext = retryPayload?.questionContext ?? questionContext;
    if (!retryPayload) setInputValue('');
    setIsProcessing(true);
    setLastError(null);

    try {
      // 1. Save user's message (skip duplicate persistence when retrying a failed turn)
      if (!retryPayload) {
        const savedUserMsg = await api.saveAIMessage({
          conversation_id: activeConversation.id,
          user_id: user.id,
          sender: 'user',
          content: userText,
          interaction_mode: modeToSend,
        });

        setMessages((prev) => [...prev, savedUserMsg]);
      }

      // 2. Prepare conversation history (excluding duplicate current user text if already present)
      const historyContext = messages
        .filter((m, idx) => !(retryPayload && idx === messages.length - 1 && m.sender === 'user' && m.content === userText))
        .map((m) => ({
          sender: m.sender as 'user' | 'assistant',
          content: m.content,
          hasEvaluation: Boolean(m.evaluation || m.technical_evaluation),
        }));
      historyContext.push({ sender: 'user', content: userText, hasEvaluation: false });

      // 3. Dispatch to AI Coach service with explicit override (or auto-detect when null) and context
      const analysis = await aiCoachService.analyzeDebrief(
        userText,
        historyContext,
        todayTasks,
        modeOverride,
        activeQuestionContext
      );

      // 4. Handle evaluation error visibly with retry option, without persisting fake scores
      if (analysis.error && !analysis.technical_evaluation && !analysis.evaluation) {
        setLastError({
          message: analysis.error,
          failedInput: userText,
          mode: analysis.mode || modeToSend,
          questionContext: activeQuestionContext,
        });
        error('Evaluation failed', analysis.error);
        return;
      }

      // 5. Save AI response
      const savedAiMsg = await api.saveAIMessage({
        conversation_id: activeConversation.id,
        user_id: user.id,
        sender: 'assistant',
        content: analysis.replyText,
        verification_level: analysis.evaluation?.verification_level,
        evaluation: analysis.evaluation,
        technical_evaluation: analysis.technical_evaluation,
        interaction_mode: analysis.mode || modeToSend,
      });

      setMessages((prev) => [...prev, savedAiMsg]);

      // If user received an evaluation, reset manual mode so next turn auto-detects cleanly
      if (analysis.technical_evaluation || analysis.evaluation) {
        setManualMode(null);
      }

      window.dispatchEvent(new Event('lifesync-data-changed'));
    } catch (err: unknown) {
      const e = err as Error;
      setLastError({
        message: e.message || 'Execution error during AI evaluation',
        failedInput: userText,
        mode: modeToSend,
        questionContext: activeQuestionContext,
      });
      error('Error processing response', e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSkipQuestion = async () => {
    if (!activeConversation || !user?.id || isProcessing) return;

    setIsProcessing(true);
    try {
      const skippedText = 'I would like to record my activities as self-reported without further detailed questioning.';
      const savedUserMsg = await api.saveAIMessage({
        conversation_id: activeConversation.id,
        user_id: user.id,
        sender: 'user',
        content: skippedText,
        interaction_mode: 'daily_debrief',
      });

      setMessages((prev) => [...prev, savedUserMsg]);

      const selfReportedEval: AIStructuredEvaluation = {
        specificity_score: 50,
        consistency_score: 80,
        supporting_details_score: 40,
        overall_outcome: 'accepted_self_reported',
        verification_level: 'self_reported',
        reasoning: 'User elected to record daily activities as self-reported without domain-specific follow-up.',
        target_activities: todayTasks.slice(0, 3).map((t) => ({
          title: t.title,
          status: 'completed',
        })),
        xp_awarded: 20,
      };

      const savedAiMsg = await api.saveAIMessage({
        conversation_id: activeConversation.id,
        user_id: user.id,
        sender: 'assistant',
        content:
          `Acknowledged. Your daily accomplishments are summarized at the Self-Reported tier.\n\n` +
          `You can confirm this record below to officially credit +20 XP to your ledger.`,
        verification_level: 'self_reported',
        evaluation: selfReportedEval,
        interaction_mode: 'daily_debrief',
      });

      setMessages((prev) => [...prev, savedAiMsg]);
      window.dispatchEvent(new Event('lifesync-data-changed'));
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to log self-reported', e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // Explicit confirmation for Daily Debrief XP
  const handleConfirmActivityRecord = async (evalData: AIStructuredEvaluation) => {
    if (!user?.id || !activeConversation) return;

    const sourceId = `debrief-${activeConversation.id}-${activeConversation.context_date || todayStr}`;
    if (confirmedEvals[sourceId]) {
      info('This debrief record has already been confirmed and XP recorded.');
      return;
    }

    try {
      const awarded = await api.awardXp(
        user.id,
        evalData.xp_awarded,
        'ai_review_verified',
        sourceId,
        `AI Accountability Debrief: ${evalData.verification_level} (+${evalData.xp_awarded} XP)`
      );

      setConfirmedEvals((prev) => ({ ...prev, [sourceId]: true }));

      if (awarded) {
        success(`Daily record confirmed! +${evalData.xp_awarded} XP credited to your account.`);
        window.dispatchEvent(new Event('lifesync-data-changed'));
      } else {
        info('Record verified. XP was previously recorded for this date.');
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to confirm record', e.message);
    }
  };

  // Explicit confirmation for Technical Answer Evaluation XP
  const handleConfirmTechnicalAnswer = async (techEval: TechnicalAnswerEvaluation, msgId?: string) => {
    if (!user?.id || !activeConversation) return;

    // Deterministic, unique sourceId matching database constraint: uq_xp_user_source (user_id, source_type, source_id)
    const sourceId = `technical-eval-${activeConversation.id}-${msgId || Date.now()}`;
    if (confirmedEvals[sourceId]) {
      info('XP has already been credited for this technical answer.');
      return;
    }

    if (techEval.xp_recommendation <= 0) {
      info('No XP is awarded for incorrect or unverified answers.');
      return;
    }

    try {
      const awarded = await api.awardXp(
        user.id,
        techEval.xp_recommendation,
        'ai_review_verified',
        sourceId,
        `Technical Evaluation: ${techEval.verdict} (+${techEval.xp_recommendation} XP)`
      );

      setConfirmedEvals((prev) => ({ ...prev, [sourceId]: true }));

      if (awarded) {
        success(`Technical answer verified! +${techEval.xp_recommendation} XP credited to your ledger.`);
        window.dispatchEvent(new Event('lifesync-data-changed'));
      } else {
        info('XP has already been credited for this answer.');
      }
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to credit XP', e.message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto select-none">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#238636]">
            <Bot className="w-3.5 h-3.5" />
            <span>AI Accountability Coach</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F5F5] tracking-tight mt-1">
            Execution Debrief & Mastery
          </h1>
          <p className="text-xs sm:text-sm text-[#A1A1A1] mt-1">
            Socratic technical examinations, task accountability reviews, and verified mastery attribution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => startNewDebrief()}
          >
            New Debrief
          </Button>
        </div>
      </div>

      {/* Main Grid: Sidebar History + Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: History & Verification Level Legend */}
        <div className="space-y-4">
          <GlassCard className="p-4 bg-[#101010] border-[#292929]">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#737373] mb-3">
              Debrief History
            </h3>

            <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1 scrollbar-thin">
              {conversations.length === 0 ? (
                <p className="text-xs text-[#737373] py-2">No debriefs recorded yet.</p>
              ) : (
                conversations.map((c) => {
                  const isSelected = activeConversation?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => selectConversation(c)}
                      className={cn(
                        'w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-center justify-between group',
                        isSelected
                          ? 'bg-[#181818] border border-[#292929] text-[#F5F5F5]'
                          : 'text-[#A1A1A1] hover:text-[#F5F5F5] hover:bg-[#141414]'
                      )}
                    >
                      <div className="truncate min-w-0 pr-2">
                        <p className="font-medium truncate">{c.title}</p>
                        <span className="text-[10px] text-[#737373] font-mono">{c.context_date}</span>
                      </div>
                      <ChevronRight
                        className={cn(
                          'w-3.5 h-3.5 transition-transform',
                          isSelected
                            ? 'text-[#238636] translate-x-0.5'
                            : 'text-[#737373] opacity-0 group-hover:opacity-100'
                        )}
                      />
                    </button>
                  );
                })
              )}
            </div>
          </GlassCard>

          {/* Verification Levels Explainer */}
          <GlassCard className="p-4 space-y-3 bg-[#101010] border-[#292929]">
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#238636]" />
              <span>3-Mode Architecture</span>
            </h4>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#141414] border border-[#292929]">
                <div className="flex items-center gap-1.5 font-medium text-[#A1A1A1]">
                  <MessageSquare className="w-3 h-3 text-[#737373]" />
                  <span>Chat & Socratic</span>
                </div>
                <p className="text-[11px] text-[#737373] mt-0.5 leading-relaxed">
                  Natural conversation, concept explanations, and adaptive question generation without XP or scoring.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#141414] border border-[#292929]">
                <div className="flex items-center gap-1.5 font-medium text-[#3fb950]">
                  <Sparkles className="w-3 h-3 text-[#238636]" />
                  <span>Evaluate Technical Answer</span>
                </div>
                <p className="text-[11px] text-[#737373] mt-0.5 leading-relaxed">
                  Rigorously grades technical answers on correctness, completeness, and depth.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#141414] border border-[#292929]">
                <div className="flex items-center gap-1.5 font-medium text-[#56d364]">
                  <FileCheck className="w-3 h-3 text-[#39d353]" />
                  <span>Daily Task Debrief</span>
                </div>
                <p className="text-[11px] text-[#737373] mt-0.5 leading-relaxed">
                  Verifies daily commitments across Self-Reported, AI-Reviewed, and Externally Verified tiers.
                </p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Center / Right Column: Active Conversation Workspace */}
        <div className="lg:col-span-3 flex flex-col h-[740px]">
          <GlassCard className="flex-1 flex flex-col p-6 overflow-hidden bg-[#101010] border-[#292929]">
            {/* Conversation Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#292929] mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#181818] border border-[#292929] flex items-center justify-center text-[#238636] shadow-sm">
                  <Bot className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#F5F5F5] font-display">
                    {activeConversation?.title || 'Accountability Session'}
                  </h3>
                  <p className="text-[11px] text-[#737373] font-mono">
                    Context: {todayTasks.length} planned task(s) · {todayTasks.filter((t) => t.is_completed).length} completed · {todayCoding.length} coding log(s)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#238636]/15 text-[#3fb950] border border-[#238636]/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#238636] animate-pulse" />
                  <span>{aiCoachService.isLiveAiConfigured() ? 'Edge Coach · Gemini 3.8' : 'Local Coach Engine'}</span>
                </span>
              </div>
            </div>

            {/* Message Stream */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#737373]">
                  <MessageSquare className="w-10 h-10 stroke-[1.5] text-[#292929] mb-3" />
                  <p className="text-sm font-medium text-[#A1A1A1]">Start your debrief conversation</p>
                  <p className="text-xs text-[#737373] mt-1 max-w-sm">
                    Say hello, describe what you accomplished today, or ask the coach to test your learning.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isUser = m.sender === 'user';
                  const debriefKey = `debrief-${activeConversation?.id}-${activeConversation?.context_date || todayStr}`;
                  const isDebriefConfirmed = Boolean(confirmedEvals[debriefKey]);
                  const techKey = `technical-eval-${activeConversation?.id}-${m.id}`;
                  const isTechConfirmed = Boolean(confirmedEvals[techKey]);

                  return (
                    <div
                      key={m.id}
                      className={cn('flex gap-3', isUser ? 'justify-end' : 'justify-start')}
                    >
                      {!isUser && (
                        <div className="w-7 h-7 rounded-lg bg-[#181818] border border-[#292929] flex items-center justify-center text-[#238636] flex-shrink-0 mt-0.5">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}

                      <div
                        className={cn(
                          'max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed transition-all',
                          isUser
                            ? 'bg-[#181818] border border-[#292929] text-[#F5F5F5] rounded-tr-none'
                            : 'bg-[#141414] border border-[#292929] text-[#F5F5F5] rounded-tl-none'
                        )}
                      >
                        <MarkdownRenderer content={m.content} />

                        {/* MODE B: Technical Answer Evaluation Card */}
                        {m.technical_evaluation && (
                          <div className="mt-4 pt-3 border-t border-[#292929] space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] uppercase font-mono tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-[#3fb950]" />
                                <span>Technical Answer Evaluation</span>
                              </span>
                              <span
                                className={cn(
                                  'text-[10px] font-mono px-2 py-0.5 rounded-md border uppercase font-medium',
                                  m.technical_evaluation.verdict === 'correct'
                                    ? 'bg-[#238636]/15 text-[#39d353] border-[#238636]/40'
                                    : m.technical_evaluation.verdict === 'partially_correct'
                                    ? 'bg-[#d29922]/15 text-[#e3b341] border-[#d29922]/40'
                                    : 'bg-[#f85149]/15 text-[#f85149] border-[#f85149]/40'
                                )}
                              >
                                {m.technical_evaluation.verdict === 'correct'
                                  ? 'Technically Correct ✓'
                                  : m.technical_evaluation.verdict === 'partially_correct'
                                  ? 'Partially Correct'
                                  : 'Incorrect / Incomplete'}
                              </span>
                            </div>

                            {/* 4 Score Metric Badges */}
                            <div className="grid grid-cols-4 gap-2">
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Correctness
                                </span>
                                <span className="text-xs font-mono font-bold text-[#F5F5F5] mt-0.5">
                                  {m.technical_evaluation.correctness_score}/100
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Completeness
                                </span>
                                <span className="text-xs font-mono font-bold text-[#F5F5F5] mt-0.5">
                                  {m.technical_evaluation.completeness_score}/100
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Depth
                                </span>
                                <span className="text-xs font-mono font-bold text-[#F5F5F5] mt-0.5">
                                  {m.technical_evaluation.technical_depth_score}/100
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Overall
                                </span>
                                <span className="text-xs font-mono font-bold text-[#3fb950] mt-0.5">
                                  {m.technical_evaluation.overall_score}/100
                                </span>
                              </div>
                            </div>

                            {/* Strengths */}
                            {m.technical_evaluation.strengths.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-[#101010] border border-[#292929] text-xs space-y-1">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-[#3fb950] font-semibold flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3 h-3 text-[#3fb950]" />
                                  <span>Demonstrated Strengths</span>
                                </p>
                                <ul className="list-disc list-inside space-y-0.5 text-[#A1A1A1] pl-1">
                                  {m.technical_evaluation.strengths.map((str, idx) => (
                                    <li key={idx}>{str}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Missing Concepts */}
                            {m.technical_evaluation.missing_concepts.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-[#101010] border border-[#292929] text-xs space-y-1">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-[#e3b341] font-semibold flex items-center gap-1.5">
                                  <AlertTriangle className="w-3 h-3 text-[#e3b341]" />
                                  <span>Missing Concepts & Caveats</span>
                                </p>
                                <ul className="list-disc list-inside space-y-0.5 text-[#A1A1A1] pl-1">
                                  {m.technical_evaluation.missing_concepts.map((mis, idx) => (
                                    <li key={idx}>{mis}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Corrections */}
                            {m.technical_evaluation.corrections.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-[#101010] border border-[#292929] text-xs space-y-1">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-[#f85149] font-semibold flex items-center gap-1.5">
                                  <AlertCircle className="w-3 h-3 text-[#f85149]" />
                                  <span>Corrections Required</span>
                                </p>
                                <ul className="list-disc list-inside space-y-0.5 text-[#A1A1A1] pl-1">
                                  {m.technical_evaluation.corrections.map((cor, idx) => (
                                    <li key={idx}>{cor}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Model Answer (Collapsible details) */}
                            {m.technical_evaluation.model_answer && (
                              <details className="group rounded-xl bg-[#101010] border border-[#292929] p-2.5 text-xs">
                                <summary className="cursor-pointer text-[11px] font-mono uppercase tracking-wider text-[#A1A1A1] hover:text-[#F5F5F5] flex items-center gap-1.5 list-none">
                                  <BookOpen className="w-3.5 h-3.5 text-[#238636]" />
                                  <span>Model Reference Answer</span>
                                  <ChevronRight className="w-3 h-3 ml-auto transition-transform group-open:rotate-90 text-[#737373]" />
                                </summary>
                                <div className="mt-2 pt-2 border-t border-[#292929] text-[#F5F5F5] leading-relaxed">
                                  <MarkdownRenderer content={m.technical_evaluation.model_answer} />
                                </div>
                              </details>
                            )}

                            {/* Explicit User Confirmation for Technical XP */}
                            <div className="pt-1 flex items-center justify-between">
                              <span className="text-[11px] text-[#737373]">
                                {m.technical_evaluation.xp_recommendation > 0
                                  ? `Recommended: +${m.technical_evaluation.xp_recommendation} XP based on answer quality`
                                  : 'No XP recommended for unverified/incorrect answer'}
                              </span>

                              {m.technical_evaluation.xp_recommendation > 0 ? (
                                <Button
                                  size="sm"
                                  variant={isTechConfirmed ? 'secondary' : 'primary'}
                                  disabled={isTechConfirmed}
                                  leftIcon={<Award className="w-3.5 h-3.5" />}
                                  onClick={() => handleConfirmTechnicalAnswer(m.technical_evaluation!, m.id)}
                                  className="text-xs"
                                >
                                  {isTechConfirmed
                                    ? 'Answer XP Confirmed ✓'
                                    : `Confirm Answer XP (+${m.technical_evaluation.xp_recommendation} XP)`}
                                </Button>
                              ) : (
                                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#181818] text-[#737373] border border-[#292929]">
                                  0 XP (Review corrections)
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* MODE C: Daily Debrief Evaluation Card */}
                        {m.evaluation && (
                          <div className="mt-4 pt-3 border-t border-[#292929] space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] uppercase font-mono tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
                                <Award className="w-3.5 h-3.5 text-[#238636]" />
                                <span>Daily Debrief Assessment</span>
                              </span>
                              <span
                                className={cn(
                                  'text-[10px] font-mono px-2 py-0.5 rounded-md border uppercase',
                                  m.evaluation.verification_level === 'externally_verified'
                                    ? 'bg-[#238636]/15 text-[#39d353] border-[#238636]/40'
                                    : m.evaluation.verification_level === 'ai_reviewed'
                                    ? 'bg-[#238636]/15 text-[#3fb950] border-[#238636]/30'
                                    : 'bg-[#181818] text-[#A1A1A1] border-[#292929]'
                                )}
                              >
                                {m.evaluation.verification_level === 'externally_verified'
                                  ? 'Externally Verified ★'
                                  : m.evaluation.verification_level === 'ai_reviewed'
                                  ? 'AI-Reviewed ✓'
                                  : 'Self-Reported ℹ'}
                              </span>
                            </div>

                            {/* Score Metric Badges */}
                            <div className="grid grid-cols-3 gap-2">
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Specificity
                                </span>
                                <span className="text-xs font-mono font-bold text-[#F5F5F5] mt-0.5">
                                  {m.evaluation.specificity_score}/100
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Consistency
                                </span>
                                <span className="text-xs font-mono font-bold text-[#F5F5F5] mt-0.5">
                                  {m.evaluation.consistency_score}/100
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-[#101010] border border-[#292929] text-center">
                                <span className="text-[10px] uppercase font-mono text-[#737373] block">
                                  Supporting
                                </span>
                                <span className="text-xs font-mono font-bold text-[#F5F5F5] mt-0.5">
                                  {m.evaluation.supporting_details_score}/100
                                </span>
                              </div>
                            </div>

                            {/* Explicit User Confirmation for Debrief XP */}
                            <div className="pt-1 flex items-center justify-end">
                              <Button
                                size="sm"
                                variant={isDebriefConfirmed ? 'secondary' : 'primary'}
                                disabled={isDebriefConfirmed}
                                leftIcon={<FileCheck className="w-3.5 h-3.5" />}
                                onClick={() => handleConfirmActivityRecord(m.evaluation!)}
                                className="text-xs"
                              >
                                {isDebriefConfirmed
                                  ? 'Record Confirmed ✓'
                                  : `Confirm Activity Record (+${m.evaluation.xp_awarded} XP)`}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {/* Surface Gemini Evaluation Errors with Retry Button */}
              {lastError && (
                <div className="p-3 rounded-xl bg-[#f85149]/10 border border-[#f85149]/30 text-xs text-[#f85149] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{lastError.message}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<RefreshCw className="w-3 h-3" />}
                    onClick={() =>
                      handleSendMessage(undefined, {
                        text: lastError.failedInput,
                        mode: lastError.mode,
                        questionContext: lastError.questionContext,
                      })
                    }
                    className="text-xs shrink-0"
                  >
                    Retry Evaluation
                  </Button>
                </div>
              )}

              {isProcessing && (
                <div className="flex gap-3 justify-start items-center text-xs text-[#A1A1A1]">
                  <div className="w-7 h-7 rounded-lg bg-[#181818] border border-[#292929] flex items-center justify-center text-[#238636]">
                    <Bot className="w-4 h-4 animate-spin" />
                  </div>
                  <span className="animate-pulse">
                    {interactionMode === 'evaluate_answer'
                      ? 'Analyzing technical domain correctness...'
                      : interactionMode === 'daily_debrief'
                      ? 'Evaluating daily execution commitments...'
                      : 'Formulating coaching response...'}
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Action Suggestion Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setManualMode(null);
                  setInputValue("Test my learning on today's tasks");
                }}
                className="px-2.5 py-1 rounded-lg bg-[#141414] hover:bg-[#181818] border border-[#292929] hover:border-[#484848] text-[#A1A1A1] hover:text-[#F5F5F5] flex items-center gap-1.5 transition-all shrink-0"
              >
                <Sparkles className="w-3 h-3 text-[#238636]" />
                <span>Test my learning</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualMode('daily_debrief');
                  setInputValue("Ready to debrief my completed tasks for today");
                }}
                className="px-2.5 py-1 rounded-lg bg-[#141414] hover:bg-[#181818] border border-[#292929] hover:border-[#484848] text-[#A1A1A1] hover:text-[#F5F5F5] flex items-center gap-1.5 transition-all shrink-0"
              >
                <FileCheck className="w-3 h-3 text-[#3fb950]" />
                <span>Debrief today's tasks</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualMode('chat');
                  setInputValue("What should I prioritize next based on my open commitments?");
                }}
                className="px-2.5 py-1 rounded-lg bg-[#141414] hover:bg-[#181818] border border-[#292929] hover:border-[#484848] text-[#A1A1A1] hover:text-[#F5F5F5] flex items-center gap-1.5 transition-all shrink-0"
              >
                <HelpCircle className="w-3 h-3 text-[#A1A1A1]" />
                <span>Priorities advice</span>
              </button>
            </div>

            {/* Mode Selector Tabs & Active Context */}
            <div className="mt-2 pt-2 border-t border-[#292929] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase text-[#737373]">Mode:</span>
                <button
                  type="button"
                  onClick={() => setManualMode('chat')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 text-xs font-medium',
                    interactionMode === 'chat'
                      ? 'bg-[#181818] border border-[#292929] text-[#F5F5F5]'
                      : 'text-[#737373] hover:text-[#A1A1A1] hover:bg-[#141414]'
                  )}
                >
                  <MessageSquare className="w-3 h-3 text-[#238636]" />
                  <span>Chat & Socratic</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManualMode('evaluate_answer')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 text-xs font-medium',
                    interactionMode === 'evaluate_answer'
                      ? 'bg-[#181818] border border-[#238636]/40 text-[#3fb950]'
                      : 'text-[#737373] hover:text-[#A1A1A1] hover:bg-[#141414]'
                  )}
                >
                  <Sparkles className="w-3 h-3 text-[#3fb950]" />
                  <span>Evaluate Technical Answer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManualMode('daily_debrief')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 text-xs font-medium',
                    interactionMode === 'daily_debrief'
                      ? 'bg-[#181818] border border-[#292929] text-[#F5F5F5]'
                      : 'text-[#737373] hover:text-[#A1A1A1] hover:bg-[#141414]'
                  )}
                >
                  <FileCheck className="w-3 h-3 text-[#A1A1A1]" />
                  <span>Daily Debrief</span>
                </button>
              </div>

              {/* Show context badge if answering question */}
              {interactionMode === 'evaluate_answer' && questionContext && (
                <div className="text-[11px] text-[#A1A1A1] truncate max-w-xs font-mono">
                  Target: <span className="text-[#3fb950]">{questionContext.slice(0, 45)}...</span>
                </div>
              )}
            </div>

            {/* Input Bar & Actions */}
            <form onSubmit={(e) => handleSendMessage(e)} className="mt-2 space-y-2">
              <div className="relative flex items-end gap-2">
                <textarea
                  rows={2}
                  placeholder={
                    interactionMode === 'evaluate_answer'
                      ? "Enter your technical answer to the coach's question (correctness, depth and nuance will be graded)..."
                      : interactionMode === 'daily_debrief'
                      ? "Describe your accomplishments, time invested, or paste commit hashes/PR links for daily debrief..."
                      : "Ask questions, explore concepts, or discuss your priorities (e.g. 'How does indexing work in Postgres?')..."
                  }
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  className="w-full bg-[#141414] hover:bg-[#181818] focus:bg-[#181818] text-[#F5F5F5] placeholder-[#737373] text-xs sm:text-sm p-3 rounded-xl border border-[#292929] outline-none focus:border-[#484848] transition-all resize-none"
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!inputValue.trim() || isProcessing}
                  isLoading={isProcessing}
                  rightIcon={<Send className="w-3.5 h-3.5" />}
                  className="px-4 py-3 h-[52px]"
                >
                  Send
                </Button>
              </div>

              <div className="flex items-center justify-between text-xs text-[#737373]">
                <span>Press Enter to send · Shift+Enter for new line</span>
                {interactionMode === 'daily_debrief' && (
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    disabled={isProcessing}
                    className="text-[#A1A1A1] hover:text-[#F5F5F5] underline transition-colors"
                  >
                    Skip Question / Log as Self-Reported
                  </button>
                )}
              </div>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
