import { describe, it, expect } from 'vitest';
import { aiCoachService } from '@/services/aiCoachService';
import { Task } from '@/types';

describe('AI Accountability Coach Service', () => {
  it('handles casual greetings naturally without starting an algorithmic interview or generating evaluation scores', async () => {
    const mockTasks: Task[] = [
      {
        id: 'task-1',
        user_id: 'user-1',
        title: 'Solve LeetCode problems',
        plan_date: '2026-11-18',
        priority: 'high',
        is_completed: false,
        estimated_duration_minutes: 60,
        sort_order: 1,
        created_at: '2026-11-18T00:00:00Z',
        updated_at: '2026-11-18T00:00:00Z',
      },
    ];

    // Simple greeting "hi"
    const responseHi = await aiCoachService.chat('hi', [], mockTasks);
    expect(responseHi.message).toBeDefined();
    expect(responseHi.message.toLowerCase()).toContain('hello');
    // Must NOT start algorithmic interview questions on simple hello
    expect(responseHi.message.toLowerCase()).not.toContain('time and space complexity');
    expect(responseHi.message.toLowerCase()).not.toContain('which specific problems or algorithms');
    // Must NOT generate structured evaluation on a simple greeting
    expect(responseHi.evaluation).toBeUndefined();

    // Greeting "hello there"
    const responseHello = await aiCoachService.chat('hello there', [], mockTasks);
    expect(responseHello.message).toBeDefined();
    expect(responseHello.evaluation).toBeUndefined();
  });

  it('answers identity questions clearly without triggering structured evaluations', async () => {
    const response = await aiCoachService.chat('Who are you and what can you do?', []);
    expect(response.message).toBeDefined();
    expect(response.message).toContain('Accountability Coach');
    expect(response.evaluation).toBeUndefined();
  });

  it('detects brief/ambiguous input and asks an adaptive follow-up question', async () => {
    // Very brief input with little context
    const briefMessage = 'I did some coding today.';
    const response = await aiCoachService.chat(briefMessage, []);

    expect(response.message).toBeDefined();
    expect(response.message.length).toBeGreaterThan(20);
    // Should prompt for specifics
    expect(response.evaluation).toBeUndefined(); // Still in probing / clarifying phase
  });

  it('produces a structured multi-criteria evaluation for detailed activity reports', async () => {
    const detailedMessage =
      'Today I completed 3 LeetCode problems (two mediums and one hard on dynamic programming). I spent 90 minutes debugging and wrote unit tests for each solution.';
    const response = await aiCoachService.chat(detailedMessage, []);

    expect(response.evaluation).toBeDefined();
    const evalData = response.evaluation!;

    // Verification level check
    expect(['self_reported', 'ai_reviewed', 'externally_verified']).toContain(evalData.verificationLevel);

    // Multi-criteria scores
    expect(evalData.criteriaScores).toBeDefined();
    expect(evalData.criteriaScores.effort).toBeGreaterThanOrEqual(0);
    expect(evalData.criteriaScores.effort).toBeLessThanOrEqual(100);
    expect(evalData.criteriaScores.quality).toBeGreaterThanOrEqual(0);
    expect(evalData.criteriaScores.quality).toBeLessThanOrEqual(100);
    expect(evalData.criteriaScores.consistency).toBeGreaterThanOrEqual(0);
    expect(evalData.criteriaScores.consistency).toBeLessThanOrEqual(100);
    expect(evalData.criteriaScores.depth).toBeGreaterThanOrEqual(0);
    expect(evalData.criteriaScores.depth).toBeLessThanOrEqual(100);

    // Composite score
    expect(evalData.score).toBeGreaterThanOrEqual(0);
    expect(evalData.score).toBeLessThanOrEqual(100);

    // Strengths, growth areas, actionable advice
    expect(evalData.strengths.length).toBeGreaterThan(0);
    expect(evalData.actionableAdvice.length).toBeGreaterThan(0);
  });

  it('classifies self-reported activities strictly as self_reported unless external proof is provided', async () => {
    // Unverified claim
    const claim = 'I studied quantum mechanics for 4 hours from my textbook.';
    const response = await aiCoachService.chat(claim, []);

    expect(response.evaluation).toBeDefined();
    // Must NOT be classified as externally_verified
    expect(response.evaluation?.verificationLevel).not.toBe('externally_verified');
    expect(['self_reported', 'ai_reviewed']).toContain(response.evaluation?.verificationLevel);
  });

  it('detects PR or commit hash links as externally verified', async () => {
    const gitVerifiedMessage =
      'Merged PR #342 in github.com/enterprise/backend with commit hash e5f6a7b. Verified through automated CI test suite passing.';
    const response = await aiCoachService.chat(gitVerifiedMessage, []);

    expect(response.evaluation).toBeDefined();
    expect(response.evaluation?.verificationLevel).toBe('externally_verified');
    expect(response.evaluation?.xp_awarded).toBeGreaterThanOrEqual(50);
  });

  it('triggers adaptive Socratic technical questioning when asked to test learning', async () => {
    const mockTasks: Task[] = [
      {
        id: 'task-algo',
        user_id: 'user-1',
        title: 'Implement Paxos Consensus Algorithm in Rust',
        plan_date: '2026-11-18',
        priority: 'high',
        is_completed: false,
        estimated_duration_minutes: 120,
        sort_order: 1,
        created_at: '2026-11-18T00:00:00Z',
        updated_at: '2026-11-18T00:00:00Z',
      },
    ];

    const response = await aiCoachService.chat('Test my learning on today\'s tasks', [], mockTasks);
    expect(response.message).toBeDefined();
    // Must contain deep questions, not an immediate score
    expect(response.message.toLowerCase()).toContain('complexity');
    expect(response.evaluation).toBeUndefined(); // Must probe understanding first
  });

  it('computes dynamic, non-arbitrary scores without hardcoded 35/70/45 constants', async () => {
    const reportA = 'Today I completed 1 problem with a basic hash map during my 30 minute study session.';
    const reportB =
      'Implemented distributed two-phase commit with failure recovery, write-ahead logging, and unit tests verifying edge cases with o(n log n) throughput across 90 minutes.';

    const resA = await aiCoachService.chat(reportA, []);
    const resB = await aiCoachService.chat(reportB, []);

    // Both should produce evaluations
    expect(resA.evaluation).toBeDefined();
    expect(resB.evaluation).toBeDefined();

    // Scores must be distinct and reflect substantive depth (not identical static constants)
    expect(resB.evaluation!.score).toBeGreaterThan(resA.evaluation!.score);
    expect(resB.evaluation!.criteriaScores.quality).toBeGreaterThan(resA.evaluation!.criteriaScores.quality);
  });

  it('configures gemini-3.8-flash as the default model and adheres to Gemini 3.8 generation constraints', async () => {
    // Read Edge Function source directly to verify default model and generationConfig constraints
    const fs = await import('fs');
    const path = await import('path');
    const edgeFunctionPath = path.resolve(__dirname, '../supabase/functions/ai-coach/index.ts');
    const edgeCode = fs.readFileSync(edgeFunctionPath, 'utf-8');

    // Default model must be gemini-3.8-flash
    expect(edgeCode).toContain("'gemini-3.8-flash'");
    expect(edgeCode).not.toContain("'gemini-2.0-flash'");

    // Must NOT include obsolete sampling parameters that cause 400 Bad Request on Gemini 3.8
    expect(edgeCode).not.toMatch(/generationConfig:\s*\{[^}]*temperature:/);
    expect(edgeCode).not.toMatch(/generationConfig:\s*\{[^}]*topP:/);
    expect(edgeCode).not.toMatch(/generationConfig:\s*\{[^}]*topK:/);

    // Must include supported thinkingConfig
    expect(edgeCode).toContain('thinkingConfig');
    expect(edgeCode).toContain('thinkingLevel');

    // Must use official x-goog-api-key header and standard endpoint
    expect(edgeCode).toContain('x-goog-api-key');
    expect(edgeCode).toContain(':generateContent');
    expect(edgeCode).toContain('system_instruction');

    // Must filter out internal thought blocks
    expect(edgeCode).toContain('!p.thought');
  });
});
