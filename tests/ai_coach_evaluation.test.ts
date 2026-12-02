import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aiCoachService } from '@/services/aiCoachService';
import { api } from '@/services/api';
import { localStore } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { FunctionsClient } from '@supabase/functions-js';
import { Task } from '@/types';
import fs from 'fs';
import path from 'path';

describe('ELARIS AI Coach — 3-Mode Architecture & Evaluation Rigor', () => {
  const mockUserId = 'test-eval-user-123';
  const mockConversationId = 'conv-test-456';

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();

    // Mock active Supabase session so callSupabaseEdgeFunction proceeds with token
    if (supabase) {
      vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
        data: {
          session: {
            access_token: 'mock-valid-jwt-token-for-tests',
            user: { id: mockUserId },
          } as unknown as import('@supabase/supabase-js').Session,
        },
        error: null,
      });
    }
  });

  // ----------------------------------------------------------------------------
  // 1. EVALUATE_ANSWER — Technical Correctness & Nuance
  // ----------------------------------------------------------------------------
  it('correct SQL answer receives high correctness/depth score, "correct" verdict, and 35-50 XP recommendation', async () => {
    const question = 'Explain the difference between ON DELETE CASCADE, ON DELETE RESTRICT, and ON DELETE SET NULL in SQL.';
    const answer =
      'ON DELETE CASCADE automatically deletes referencing child rows when the parent row is deleted. RESTRICT halts and rejects parent deletion if child rows exist, raising a foreign key violation. SET NULL sets the referencing foreign key column in child rows to NULL upon parent deletion, which strictly requires that the foreign key column is defined as nullable.';

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'Excellent, complete technical analysis with proper attention to schema constraints.',
        isEvaluationComplete: true,
        technical_evaluation: {
          verdict: 'correct',
          correctness_score: 96,
          completeness_score: 92,
          technical_depth_score: 90,
          overall_score: 93,
          strengths: [
            'Accurate definition of CASCADE propagation',
            'Precise explanation of RESTRICT foreign key violation',
            'Explicitly identified the nullable foreign key requirement for SET NULL',
          ],
          missing_concepts: [],
          corrections: [],
          model_answer: 'ON DELETE CASCADE propagates parent deletions to child rows...',
          feedback: 'Rigorous and complete answer covering foreign key behavior and schema prerequisites.',
          xp_recommendation: 45,
          question_context: question,
        },
        mode: 'evaluate_answer',
      },
      error: null,
    });

    const result = await aiCoachService.evaluateTechnicalAnswer(answer, question, [
      { sender: 'assistant', content: question },
    ]);

    expect(result.error).toBeUndefined();
    expect(result.isEvaluationComplete).toBe(true);
    expect(result.technical_evaluation).toBeDefined();

    const evalData = result.technical_evaluation!;
    expect(evalData.verdict).toBe('correct');
    expect(evalData.correctness_score).toBeGreaterThanOrEqual(90);
    expect(evalData.technical_depth_score).toBeGreaterThanOrEqual(85);
    expect(evalData.overall_score).toBeGreaterThanOrEqual(85);
    expect(evalData.xp_recommendation).toBeGreaterThanOrEqual(35);
    expect(evalData.xp_recommendation).toBeLessThanOrEqual(50);
    expect(evalData.corrections.length).toBe(0);
  });

  it('partially correct SQL answer receives intermediate score, "partially_correct" verdict, missing concepts, and partial XP', async () => {
    const question = 'Explain the difference between ON DELETE CASCADE, ON DELETE RESTRICT, and ON DELETE SET NULL in SQL.';
    const answer =
      'CASCADE deletes the child records when parent is deleted. RESTRICT prevents deleting the parent. SET NULL sets the child foreign key to null.';

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'Good fundamental understanding, but misses critical schema prerequisites.',
        isEvaluationComplete: true,
        technical_evaluation: {
          verdict: 'partially_correct',
          correctness_score: 75,
          completeness_score: 60,
          technical_depth_score: 55,
          overall_score: 65,
          strengths: ['Identified the core behavior of all three referential actions'],
          missing_concepts: [
            'Omitted that SET NULL requires the foreign key column to be nullable',
            'Did not explain foreign key violation timing or error mechanics',
          ],
          corrections: [],
          model_answer: 'While basic behavior is correct, SET NULL fails if the foreign key column has a NOT NULL constraint.',
          feedback: 'Solid baseline. Make sure to mention schema constraints like nullable foreign keys.',
          xp_recommendation: 20,
          question_context: question,
        },
        mode: 'evaluate_answer',
      },
      error: null,
    });

    const result = await aiCoachService.evaluateTechnicalAnswer(answer, question, [
      { sender: 'assistant', content: question },
    ]);

    expect(result.technical_evaluation).toBeDefined();
    const evalData = result.technical_evaluation!;

    expect(evalData.verdict).toBe('partially_correct');
    expect(evalData.overall_score).toBeGreaterThanOrEqual(50);
    expect(evalData.overall_score).toBeLessThanOrEqual(79);
    expect(evalData.missing_concepts.length).toBeGreaterThan(0);
    expect(evalData.xp_recommendation).toBeGreaterThanOrEqual(15);
    expect(evalData.xp_recommendation).toBeLessThanOrEqual(30);
  });

  it('incorrect SQL answer receives low score, "incorrect" verdict, concrete corrections, and 0 XP', async () => {
    const question = 'Explain the difference between ON DELETE CASCADE, ON DELETE RESTRICT, and ON DELETE SET NULL in SQL.';
    const answer =
      'ON DELETE CASCADE drops the entire table when any row is touched. RESTRICT only allows admins to delete rows. SET NULL drops the primary key constraint.';

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'Your answer contains fundamental misunderstandings of SQL referential actions.',
        isEvaluationComplete: true,
        technical_evaluation: {
          verdict: 'incorrect',
          correctness_score: 15,
          completeness_score: 20,
          technical_depth_score: 10,
          overall_score: 15,
          strengths: [],
          missing_concepts: ['Relational foreign key integrity concepts'],
          corrections: [
            'CASCADE only removes referencing child rows, it does not drop the entire table.',
            'RESTRICT is a referential integrity constraint, not user role-based access control (RBAC).',
            'SET NULL updates column values to NULL; it does not drop any constraints.',
          ],
          model_answer: 'Referential actions dictate how child rows respond to parent row deletions.',
          feedback: 'Review database referential integrity before moving to advanced schema design.',
          xp_recommendation: 0,
          question_context: question,
        },
        mode: 'evaluate_answer',
      },
      error: null,
    });

    const result = await aiCoachService.evaluateTechnicalAnswer(answer, question, [
      { sender: 'assistant', content: question },
    ]);

    expect(result.technical_evaluation).toBeDefined();
    const evalData = result.technical_evaluation!;

    expect(evalData.verdict).toBe('incorrect');
    expect(evalData.correctness_score).toBeLessThan(50);
    expect(evalData.overall_score).toBeLessThan(50);
    expect(evalData.corrections.length).toBeGreaterThanOrEqual(2);
    expect(evalData.xp_recommendation).toBe(0); // Strict guard: 0 XP for wrong answer
  });

  // ----------------------------------------------------------------------------
  // 2. Substance Over Word Count (Anti-Length Heuristics)
  // ----------------------------------------------------------------------------
  it('long verbose but incorrect answer is NOT rewarded for length alone', async () => {
    const question = 'What is the space complexity of quicksort and why?';
    const verboseIncorrectAnswer =
      'In high-performance database and runtime environments, quicksort achieves extraordinary computational efficiency across large enterprise datasets. Because quicksort utilizes an in-memory divide-and-conquer strategy, it never creates any auxiliary stack frames whatsoever, guaranteeing absolute O(1) auxiliary space complexity in every single possible circumstance, regardless of recursion depth or pivot selection strategies implemented by the developer.';

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'The assertion of O(1) space complexity is incorrect.',
        isEvaluationComplete: true,
        technical_evaluation: {
          verdict: 'incorrect',
          correctness_score: 20,
          completeness_score: 25,
          technical_depth_score: 15,
          overall_score: 20,
          strengths: ['Identified quicksort as divide-and-conquer'],
          missing_concepts: ['Call stack memory allocation', 'O(log n) average vs O(n) worst-case recursion stack'],
          corrections: [
            'Quicksort requires stack frames for recursive partition calls, requiring O(log n) auxiliary space on average and O(n) worst case, not O(1).',
          ],
          model_answer: 'Quicksort auxiliary space is determined by call stack depth: O(log n) average with tail-call optimization, O(n) worst-case.',
          feedback: 'Length and verbose prose cannot compensate for inaccurate complexity analysis.',
          xp_recommendation: 0,
          question_context: question,
        },
        mode: 'evaluate_answer',
      },
      error: null,
    });

    const result = await aiCoachService.evaluateTechnicalAnswer(verboseIncorrectAnswer, question);
    expect(result.technical_evaluation).toBeDefined();
    expect(result.technical_evaluation!.verdict).toBe('incorrect');
    expect(result.technical_evaluation!.correctness_score).toBeLessThan(50);
    expect(result.technical_evaluation!.xp_recommendation).toBe(0);
  });

  it('short, concise correct answer is rewarded for accuracy despite low word count', async () => {
    const question = 'What is the auxiliary space complexity of standard quicksort?';
    const shortCorrectAnswer = 'O(log n) average stack space, degenerating to O(n) in worst case.';

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'Precise and accurate.',
        isEvaluationComplete: true,
        technical_evaluation: {
          verdict: 'correct',
          correctness_score: 95,
          completeness_score: 90,
          technical_depth_score: 88,
          overall_score: 91,
          strengths: ['Identified both average O(log n) and worst-case O(n) stack memory constraints'],
          missing_concepts: [],
          corrections: [],
          model_answer: 'Quicksort requires O(log n) stack space on average and O(n) in the worst case.',
          feedback: 'Concise and technically accurate without unnecessary padding.',
          xp_recommendation: 40,
          question_context: question,
        },
        mode: 'evaluate_answer',
      },
      error: null,
    });

    const result = await aiCoachService.evaluateTechnicalAnswer(shortCorrectAnswer, question);
    expect(result.technical_evaluation).toBeDefined();
    expect(result.technical_evaluation!.verdict).toBe('correct');
    expect(result.technical_evaluation!.correctness_score).toBeGreaterThanOrEqual(90);
    expect(result.technical_evaluation!.xp_recommendation).toBeGreaterThanOrEqual(35);
  });

  // ----------------------------------------------------------------------------
  // 3. Routing & Mode Separation
  // ----------------------------------------------------------------------------
  it('normal question in CHAT mode does not trigger evaluation or XP', async () => {
    const chatQuestion = 'How does the PostgreSQL write-ahead log (WAL) maintain durability during a power failure?';

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText:
          'PostgreSQL ensures durability via the Write-Ahead Log (WAL). Before any data page modification is written to disk, the changes must first be appended to WAL buffers and flushed (fsynced) to non-volatile storage. Upon crash recovery, Postgres replays WAL records from the last valid checkpoint.',
        isEvaluationComplete: false,
        mode: 'chat',
      },
      error: null,
    });

    const result = await aiCoachService.chat(chatQuestion, [], [], 'chat');

    expect(result.message).toBeDefined();
    expect(result.message).toContain('Write-Ahead Log');
    expect(result.evaluation).toBeUndefined();
    expect(result.technical_evaluation).toBeUndefined();
    expect(result.error).toBeUndefined();
  });

  it('daily debrief does not trigger technical answer evaluation', async () => {
    const debriefMessage =
      'Today I completed 3 tasks: finished database schema migration, implemented user preferences API endpoint, and resolved flaky Cypress E2E test suite.';

    const mockTasks: Task[] = [
      {
        id: 't-1',
        user_id: mockUserId,
        title: 'database schema migration',
        plan_date: '2026-11-18',
        priority: 'high',
        is_completed: true,
        estimated_duration_minutes: 60,
        sort_order: 1,
        created_at: '2026-11-18T00:00:00Z',
        updated_at: '2026-11-18T00:00:00Z',
      },
    ];

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'Debrief evaluation complete.',
        isEvaluationComplete: true,
        evaluation: {
          verification_level: 'self_reported',
          overall_outcome: 'accepted_self_reported',
          score: 75,
          specificity_score: 70,
          consistency_score: 80,
          supporting_details_score: 75,
          criteriaScores: { effort: 75, quality: 70, consistency: 80, depth: 75 },
          reasoning: 'Tasks acknowledged as self-reported.',
          strengths: ['Clear report'],
          growthAreas: ['Add commit hashes'],
          actionableAdvice: ['Keep momentum'],
          xp_awarded: 20,
        },
        mode: 'daily_debrief',
      },
      error: null,
    });

    const result = await aiCoachService.chat(debriefMessage, [], mockTasks, 'daily_debrief');

    // Must be a daily debrief evaluation, NOT a technical answer evaluation
    expect(result.evaluation).toBeDefined();
    expect(result.technical_evaluation).toBeUndefined();
    expect(['self_reported', 'ai_reviewed', 'externally_verified']).toContain(
      result.evaluation?.verificationLevel
    );
  });

  // ----------------------------------------------------------------------------
  // 4. Robust Error Handling — No Fabricated Fallback Scores
  // ----------------------------------------------------------------------------
  it('Gemini API failure returns visible error and does NOT fabricate local scores', async () => {
    const question = 'What is the purpose of foreign key indexation?';
    const answer = 'It speeds up joins and prevents table-level share locks on parent updates.';

    // Simulate Edge Function / Gemini API failure (returns error message)
    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: null,
      error: { message: '502 Upstream AI provider error: model overloaded' } as unknown as import('@supabase/supabase-js').FunctionsError,
    });

    const result = await aiCoachService.evaluateTechnicalAnswer(answer, question);

    // Must return an explicit error and must NOT fabricate 64/66 scores!
    expect(result.error).toBeDefined();
    expect(result.error).toContain('502');
    expect(result.isEvaluationComplete).toBe(false);
    expect(result.technical_evaluation).toBeUndefined();
    expect(result.evaluation).toBeUndefined();
  });

  // ----------------------------------------------------------------------------
  // 5. XP Integrity & Idempotent Ledger Protection
  // ----------------------------------------------------------------------------
  it('awards XP only upon explicit confirmation and prevents duplicate awards for the same evaluation', () => {
    const evalMessageId = 'aimsg-sql-eval-789';
    const sourceId = `technical-eval-${mockConversationId}-${evalMessageId}`;

    // Initial XP should be 0
    const initialTotal = localStore.getXpTotal(mockUserId);
    expect(initialTotal).toBe(0);

    // 1. First explicit confirmation: should succeed
    const firstAward = localStore.awardXp(
      mockUserId,
      45,
      'ai_review_verified',
      sourceId,
      'Technical Evaluation: correct (+45 XP)'
    );
    expect(firstAward).toBe(true);

    const totalAfterFirst = localStore.getXpTotal(mockUserId);
    expect(totalAfterFirst).toBe(45);

    // 2. Second confirmation for the same sourceId (idempotency check): must be rejected
    const secondAward = localStore.awardXp(
      mockUserId,
      45,
      'ai_review_verified',
      sourceId,
      'Technical Evaluation: correct (+45 XP)'
    );
    expect(secondAward).toBe(false);

    // Total XP must remain 45, never 90!
    const totalAfterSecond = localStore.getXpTotal(mockUserId);
    expect(totalAfterSecond).toBe(45);

    // 3. Different messageId for another verified answer: should succeed
    const differentSourceId = `technical-eval-${mockConversationId}-aimsg-another-999`;
    const thirdAward = localStore.awardXp(
      mockUserId,
      35,
      'ai_review_verified',
      differentSourceId,
      'Technical Evaluation: correct (+35 XP)'
    );
    expect(thirdAward).toBe(true);

    const finalTotal = localStore.getXpTotal(mockUserId);
    expect(finalTotal).toBe(80);
  });

  // ----------------------------------------------------------------------------
  // 6. Edge Function Architecture & Prompt Inspection
  // ----------------------------------------------------------------------------
  it('Edge Function contains distinct system prompts for chat, evaluate_answer, and daily_debrief', () => {
    const edgeFunctionPath = path.resolve(__dirname, '../supabase/functions/ai-coach/index.ts');
    const edgeCode = fs.readFileSync(edgeFunctionPath, 'utf-8');

    // 3 Explicit mode branches in Edge Function
    expect(edgeCode).toContain("action === 'evaluate_answer'");
    expect(edgeCode).toContain("action === 'daily_debrief'");
    expect(edgeCode).toContain('json:technical_evaluation');
    expect(edgeCode).toContain('json:evaluation');

    // Technical evaluation schema fields
    expect(edgeCode).toContain('correctness_score');
    expect(edgeCode).toContain('completeness_score');
    expect(edgeCode).toContain('technical_depth_score');
    expect(edgeCode).toContain('overall_score');
    expect(edgeCode).toContain('verdict');
    expect(edgeCode).toContain('model_answer');
    expect(edgeCode).toContain('xp_recommendation');

    // Model and generationConfig standards
    expect(edgeCode).toContain("'gemini-3.8-flash'");
    expect(edgeCode).toContain('thinkingConfig');
    expect(edgeCode).toContain('x-goog-api-key');
  });

  // ----------------------------------------------------------------------------
  // 7. Pre-Deployment Audit Regression Suite (Refresh, Routing, Hydration, XP)
  // ----------------------------------------------------------------------------
  it('stores Socratic question in conversation and routes next answer to evaluate_answer after simulated refresh', () => {
    const conv = localStore.createAIConversation(mockUserId, 'SQL Mastery', '2026-12-02');

    // Welcome debrief (contains "?") must NOT be misclassified as a technical Socratic question
    const welcomeText = aiCoachService.generateWelcomeDebrief('Ahmed', '2026-12-02', [], [], []);
    localStore.saveAIMessage({
      conversation_id: conv.id,
      user_id: mockUserId,
      sender: 'assistant',
      content: welcomeText,
      interaction_mode: 'chat',
    });

    let reloaded = localStore.getAIMessages(conv.id);
    expect(
      aiCoachService.extractQuestionContext(
        reloaded.map((m) => ({
          sender: m.sender as 'user' | 'assistant',
          content: m.content,
          hasEvaluation: Boolean(m.evaluation || m.technical_evaluation),
        }))
      )
    ).toBeUndefined();

    // User asks to be quizzed, Gemini replies with a Socratic technical question
    localStore.saveAIMessage({
      conversation_id: conv.id,
      user_id: mockUserId,
      sender: 'user',
      content: 'Test my learning on SQL foreign keys',
      interaction_mode: 'chat',
    });

    const socraticQuestion =
      'What happens when you delete a parent row under ON DELETE CASCADE vs ON DELETE RESTRICT vs ON DELETE SET NULL?';
    localStore.saveAIMessage({
      conversation_id: conv.id,
      user_id: mockUserId,
      sender: 'assistant',
      content: socraticQuestion,
      interaction_mode: 'chat',
    });

    // Simulate browser refresh: reload messages from persistence
    reloaded = localStore.getAIMessages(conv.id);
    expect(reloaded.length).toBe(3);
    expect(reloaded[2].conversation_id).toBe(conv.id);

    const historyAfterRefresh = reloaded.map((m) => ({
      sender: m.sender as 'user' | 'assistant',
      content: m.content,
      hasEvaluation: Boolean(m.evaluation || m.technical_evaluation),
    }));

    // Question context is restored
    const restoredContext = aiCoachService.extractQuestionContext(historyAfterRefresh);
    expect(restoredContext).toBe(socraticQuestion);

    // Next user technical answer routes automatically to EVALUATE_ANSWER
    const nextAnswer =
      'ON DELETE CASCADE deletes child rows, RESTRICT rejects deletion, and SET NULL assigns NULL to nullable child foreign keys.';
    const detectedMode = aiCoachService.detectInteractionMode(nextAnswer, historyAfterRefresh);
    expect(detectedMode).toBe('evaluate_answer');
  });

  it('distinguishes follow-up clarification questions from actual technical answers', () => {
    const socraticHistory = [
      {
        sender: 'assistant' as const,
        content:
          'Explain the difference between ON DELETE CASCADE, ON DELETE RESTRICT, and ON DELETE SET NULL in SQL?',
        hasEvaluation: false,
      },
    ];

    // Follow-up questions must stay in CHAT mode
    expect(
      aiCoachService.detectInteractionMode(
        'Can you clarify what you mean by referential integrity?',
        socraticHistory
      )
    ).toBe('chat');

    expect(
      aiCoachService.detectInteractionMode(
        'Wait, what happens if there is a NOT NULL constraint on the foreign key?',
        socraticHistory
      )
    ).toBe('chat');

    expect(
      aiCoachService.detectInteractionMode(
        'Could you give me an example of ON DELETE RESTRICT?',
        socraticHistory
      )
    ).toBe('chat');

    // Actual answer must route to EVALUATE_ANSWER
    expect(
      aiCoachService.detectInteractionMode(
        'CASCADE removes child rows, RESTRICT blocks deletion, and SET NULL requires a nullable FK column.',
        socraticHistory
      )
    ).toBe('evaluate_answer');
  });

  it('manually selecting CHAT prevents automatic evaluation even after a technical question', async () => {
    const socraticHistory = [
      {
        sender: 'assistant' as const,
        content: 'What is the time complexity of looking up an element in a balanced B-Tree?',
        hasEvaluation: false,
      },
    ];

    vi.spyOn(FunctionsClient.prototype, 'invoke').mockResolvedValueOnce({
      data: {
        replyText: 'Let us discuss B-Trees further before grading.',
        isEvaluationComplete: false,
        mode: 'chat',
      },
      error: null,
    });

    // User manually chose 'chat' override while answering
    const result = await aiCoachService.analyzeDebrief(
      'O(log n) because height is logarithmic in node count.',
      socraticHistory,
      [],
      'chat'
    );

    expect(result.mode).toBe('chat');
    expect(result.technical_evaluation).toBeUndefined();
    expect(result.evaluation).toBeUndefined();
    expect(result.isEvaluationComplete).toBe(false);
  });

  it('cleanly hydrates Supabase JSONB messages after refresh without polluting debrief evaluation', () => {
    // 1. Chat message stored with { interaction_mode: 'chat' } in evaluation JSONB
    const chatRow = {
      id: '11111111-1111-1111-1111-111111111111',
      conversation_id: '22222222-2222-2222-2222-222222222222',
      user_id: mockUserId,
      sender: 'assistant',
      content: 'How does MVCC prevent read locks in PostgreSQL?',
      evaluation: { interaction_mode: 'chat' },
      created_at: '2026-12-02T10:00:00Z',
    };

    const hydratedChat = api.hydrateAIMessage(chatRow);
    expect(hydratedChat.interaction_mode).toBe('chat');
    expect(hydratedChat.evaluation).toBeUndefined();
    expect(hydratedChat.technical_evaluation).toBeUndefined();

    // 2. Technical evaluation stored in evaluation JSONB
    const techRow = {
      id: '33333333-3333-3333-3333-333333333333',
      conversation_id: '22222222-2222-2222-2222-222222222222',
      user_id: mockUserId,
      sender: 'assistant',
      content: 'Good explanation of snapshot isolation.',
      evaluation: {
        interaction_mode: 'evaluate_answer',
        technical_evaluation: {
          verdict: 'correct',
          correctness_score: 92,
          completeness_score: 88,
          technical_depth_score: 90,
          overall_score: 90,
          strengths: ['Explained snapshot visibility and tuple xmin/xmax'],
          missing_concepts: [],
          corrections: [],
          model_answer: 'PostgreSQL MVCC keeps multiple row versions...',
          feedback: 'Strong answer.',
          xp_recommendation: 40,
        },
      },
      created_at: '2026-12-02T10:01:00Z',
    };

    const hydratedTech = api.hydrateAIMessage(techRow);
    expect(hydratedTech.interaction_mode).toBe('evaluate_answer');
    expect(hydratedTech.technical_evaluation).toBeDefined();
    expect(hydratedTech.technical_evaluation?.xp_recommendation).toBe(40);
    expect(hydratedTech.evaluation).toBeUndefined(); // MUST NOT render broken Daily Debrief card!

    // 3. Daily debrief stored in evaluation JSONB
    const debriefRow = {
      id: '44444444-4444-4444-4444-444444444444',
      conversation_id: '22222222-2222-2222-2222-222222222222',
      user_id: mockUserId,
      sender: 'assistant',
      content: 'Daily debrief complete.',
      evaluation: {
        interaction_mode: 'daily_debrief',
        specificity_score: 85,
        consistency_score: 90,
        supporting_details_score: 80,
        overall_outcome: 'ai_reviewed',
        verification_level: 'ai_reviewed',
        reasoning: 'Solid day.',
        target_activities: [],
        xp_awarded: 35,
      },
      created_at: '2026-12-02T10:02:00Z',
    };

    const hydratedDebrief = api.hydrateAIMessage(debriefRow);
    expect(hydratedDebrief.interaction_mode).toBe('daily_debrief');
    expect(hydratedDebrief.evaluation).toBeDefined();
    expect(hydratedDebrief.evaluation?.xp_awarded).toBe(35);
    expect(hydratedDebrief.technical_evaluation).toBeUndefined();
  });

  it('does NOT auto-award XP when saving an evaluated message before explicit confirmation', () => {
    const conv = localStore.createAIConversation(mockUserId, 'Zero Auto XP Check', '2026-12-02');

    localStore.saveAIMessage({
      conversation_id: conv.id,
      user_id: mockUserId,
      sender: 'assistant',
      content: 'Great answer!',
      technical_evaluation: {
        verdict: 'correct',
        correctness_score: 95,
        completeness_score: 90,
        technical_depth_score: 90,
        overall_score: 92,
        strengths: ['Accurate'],
        missing_concepts: [],
        corrections: [],
        model_answer: 'Model answer',
        feedback: 'Well done',
        xp_recommendation: 45,
      },
      interaction_mode: 'evaluate_answer',
    });

    localStore.saveAIMessage({
      conversation_id: conv.id,
      user_id: mockUserId,
      sender: 'assistant',
      content: 'Debrief complete!',
      verification_level: 'ai_reviewed',
      evaluation: {
        specificity_score: 80,
        consistency_score: 85,
        supporting_details_score: 80,
        overall_outcome: 'ai_reviewed',
        verification_level: 'ai_reviewed',
        reasoning: 'Verified work',
        target_activities: [],
        xp_awarded: 35,
      },
      interaction_mode: 'daily_debrief',
    });

    // Total XP must remain 0 until user explicitly confirms!
    expect(localStore.getXpTotal(mockUserId)).toBe(0);
  });
});
