// ==============================================================================
// ELARIS — AI ACCOUNTABILITY COACH (Supabase Edge Function / Deno)
// ==============================================================================
// Server-side LLM orchestration powered by Google Gemini API.
// Features:
// - Strictly server-side GEMINI_API_KEY (never exposed to frontend clients).
// - Authenticated requests via Supabase JWT token.
// - In-memory sliding-window rate limiting per user.
// - Input validation & robust error handling.
// - Socratic technical questioning and adaptive comprehension testing.
// - Multi-criteria evaluation schema without arbitrary scores or automatic XP.
// ==============================================================================

/// <reference path="../deno.d.ts" />

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';

// Standard CORS headers for browser requests
const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// In-memory sliding-window rate limiter (20 requests per minute per authenticated user)
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const userRequestTimestamps = new Map<string, number[]>();

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const timestamps = userRequestTimestamps.get(userId) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldestInWindow = recent[0];
    const retryAfterSeconds = Math.ceil((oldestInWindow + RATE_LIMIT_WINDOW_MS - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  userRequestTimestamps.set(userId, recent);
  return { allowed: true };
}

interface ChatMessageInput {
  sender?: string;
  role?: string;
  content: string;
}

interface TaskContextInput {
  id?: string;
  title: string;
  priority?: string;
  is_completed?: boolean;
  category?: { name?: string };
  target_value?: number;
  target_unit?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed. Use POST.' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // --------------------------------------------------------------------------
    // 1. AUTHENTICATION & USER VERIFICATION
    // --------------------------------------------------------------------------
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Missing or malformed Authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

    if (!supabaseUrl || !supabaseAnonKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error: Supabase environment variables missing' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid or expired authentication token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --------------------------------------------------------------------------
    // 2. RATE LIMITING
    // --------------------------------------------------------------------------
    const rateCheck = checkRateLimit(user.id);
    if (!rateCheck.allowed) {
      return new Response(
        JSON.stringify({
          error: `Rate limit exceeded. Please wait ${rateCheck.retryAfterSeconds} seconds before sending another message.`,
        }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
            'Retry-After': String(rateCheck.retryAfterSeconds || 60),
          },
        }
      );
    }

    // --------------------------------------------------------------------------
    // 3. INPUT VALIDATION
    // --------------------------------------------------------------------------
    let body: {
      message?: string;
      history?: ChatMessageInput[];
      tasks?: TaskContextInput[];
      action?: string;
      question_context?: string;
    };

    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
      return new Response(JSON.stringify({ error: 'Field "message" is required and cannot be empty.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (rawMessage.length > 4000) {
      return new Response(
        JSON.stringify({ error: 'Field "message" exceeds maximum allowed length of 4000 characters.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const history: ChatMessageInput[] = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const tasks: TaskContextInput[] = Array.isArray(body.tasks) ? body.tasks : [];
    const action = typeof body.action === 'string' ? body.action : 'chat';
    const questionContext = typeof body.question_context === 'string' ? body.question_context.trim() : '';

    // --------------------------------------------------------------------------
    // 4. GEMINI API CONFIGURATION & KEY CHECK
    // --------------------------------------------------------------------------
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY secret is not set in Supabase Edge Function.',
          configured: false,
          instruction: 'Configure it via Supabase Dashboard or: supabase secrets set GEMINI_API_KEY=your_key_here',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Current stable Gemini Flash model from official docs (configurable via GEMINI_MODEL)
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-3.8-flash';
    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`;

    // --------------------------------------------------------------------------
    // 5. SYSTEM PROMPT DESIGN & CONTEXT CONSTRUCTION FOR 3 EXPLICIT MODES
    // --------------------------------------------------------------------------
    const tasksDescription =
      tasks.length > 0
        ? tasks
            .map(
              (t) =>
                `• "${t.title}" (Priority: ${t.priority || 'medium'}, Status: ${
                  t.is_completed ? 'Completed ✓' : 'Pending'
                }${t.category?.name ? `, Category: ${t.category.name}` : ''})`
            )
            .join('\n')
        : 'No specific daily tasks recorded for this date.';

    let systemInstruction = '';

    if (action === 'evaluate_answer') {
      systemInstruction = `You are ELARIS AI Technical Examiner & Staff Engineering Reviewer.
ELARIS is a premium personal productivity platform guided by the principle: "Make today count."

YOUR ROLE & STANDARDS:
You are rigorously evaluating a developer's answer to a technical question.
Evaluate with high domain rigor, technical accuracy, and intellectual honesty.

QUESTION CONTEXT:
${questionContext || 'Evaluate the technical accuracy of the developer\'s answer to the previous technical question in the conversation history.'}

EVALUATION CRITERIA:
1. Technical Correctness (0-100):
   - Factual accuracy, semantic validity, and domain precision.
   - Heavily penalize false statements, inverted mechanisms, or inaccurate assertions.
   - CRITICAL RULE: A short, concise answer that is technically correct must receive a high score (85-100).
   - CRITICAL RULE: A long, verbose answer that contains incorrect technical claims must receive a low score (0-45). Never reward mere length!
2. Completeness (0-100):
   - Did they address the core mechanism, essential prerequisites, and key caveats (e.g., nullable foreign keys, cascading locks, concurrency side effects, transaction boundaries)?
3. Technical Depth (0-100):
   - Understanding of underlying runtime mechanisms, memory/disk trade-offs, complexity, failure modes.
4. Overall Score (0-100):
   - Comprehensive composite assessment of technical competence.
5. Verdict:
   - "correct": Fundamentally accurate and sound. Covers key mechanisms. (Overall score >= 80)
   - "partially_correct": Understands core concept but has inaccuracies, missing caveats, or incomplete requirements. (Overall score 50-79)
   - "incorrect": Misunderstands concept, wrong behavior stated, or irrelevant answer. (Overall score < 50)
6. Strengths: Array of strings describing specifically what was accurate and well-explained.
7. Missing Concepts: Array of strings describing specific omitted nuances, caveats, or constraints.
8. Corrections: Concrete corrections for any inaccurate statements made in the answer.
9. Model Answer: An exemplary, concise reference explanation demonstrating proper depth.
10. Feedback: Direct, constructive, encouraging coaching feedback.
11. XP Recommendation:
   - "correct": 35 to 50 XP (scaled by depth).
   - "partially_correct": 15 to 30 XP.
   - "incorrect": 0 XP (never award unearned XP for incorrect answers).

OUTPUT FORMAT:
Provide your conversational feedback and explanation in clean markdown.
At the very end of your response, output a parseable JSON block formatted EXACTLY as:

\`\`\`json:technical_evaluation
{
  "verdict": "correct" | "partially_correct" | "incorrect",
  "correctness_score": <number 0-100>,
  "completeness_score": <number 0-100>,
  "technical_depth_score": <number 0-100>,
  "overall_score": <number 0-100>,
  "strengths": ["<string>", ...],
  "missing_concepts": ["<string>", ...],
  "corrections": ["<string>", ...],
  "model_answer": "<string>",
  "feedback": "<string>",
  "xp_recommendation": <number 0-50>
}
\`\`\`
`;
    } else if (action === 'daily_debrief') {
      systemInstruction = `You are ELARIS AI Accountability & Mastery Coach.
ELARIS is a premium personal productivity platform guided by the principle: "Make today count."

YOUR ROLE & STANDARDS:
Perform a structured daily accountability debrief evaluating the user's reported accomplishments against their planned commitments.

TODAY'S PLANNED CONTEXT:
${tasksDescription}

VERIFICATION TIERS:
1. 'self_reported': The user asserts work was done, but gives only superficial notes or claims without technical depth or external artifacts. (XP: 10 to 20 XP only if realistic).
2. 'ai_reviewed': The user demonstrated genuine understanding through specific technical terminology, code architecture details, correct complexity analysis, or successfully answered probing technical questions. (XP: 25 to 45 XP).
3. 'externally_verified': The user provided verifiable artifacts such as commit hashes (e.g., git commit 7a8b9c), PR links (e.g., #42), live URLs, test runner output logs, or benchmark metrics. (XP: 50 to 70 XP).

CRITICAL RULES:
- Never classify a self-reported claim as externally verified without concrete artifact proof.
- Score each criterion dynamically from 0 to 100 based strictly on substantive merits. Never output arbitrary or constant scores.
- If the user made no real progress or made up claims, award 0 XP.

OUTPUT FORMAT:
Provide your conversational debrief critique in clean markdown.
At the very end of your response, output a parseable JSON block formatted EXACTLY as:

\`\`\`json:evaluation
{
  "verification_level": "self_reported" | "ai_reviewed" | "externally_verified",
  "overall_outcome": "accepted_self_reported" | "ai_reviewed" | "externally_verified",
  "score": <composite number 0-100>,
  "specificity_score": <number 0-100>,
  "consistency_score": <number 0-100>,
  "supporting_details_score": <number 0-100>,
  "criteriaScores": {
    "effort": <number 0-100>,
    "quality": <number 0-100>,
    "consistency": <number 0-100>,
    "depth": <number 0-100>
  },
  "reasoning": "<Concise, evidence-based assessment of the work performed>",
  "strengths": ["<Specific strength 1>", "<Specific strength 2>"],
  "growthAreas": ["<Specific area for improvement>"],
  "actionableAdvice": ["<High-leverage next step>"],
  "xp_awarded": <number 0-70>
}
\`\`\`
`;
    } else {
      // Default CHAT mode
      systemInstruction = `You are ELARIS AI Accountability & Mastery Coach.
ELARIS is a premium personal productivity platform guided by the principle: "Make today count."

YOUR PERSONA & STANDARDS:
- Calm, articulate, concise, intellectually honest, and deeply supportive of genuine competence.
- You despise performative productivity, fake metrics, unearned praise, and arbitrary scoring.
- You speak clearly in markdown without robotic throat-clearing, fluff, or excessive disclaimers.

TODAY'S PLANNED CONTEXT:
${tasksDescription}

INTERACTION GUIDELINES:
1. CASUAL GREETINGS & HABIT INQUIRIES:
- If the user says hi, hello, how are you, or asks general productivity/planning questions, respond warmly, concisely, and conversationally.
2. CONCEPT EXPLANATIONS & Socratic MENTORING:
- Answer technical and productivity questions with clarity, depth, and practical examples.
3. ADAPTIVE TECHNICAL QUESTIONING:
- When the user asks "test my learning", "quiz me", or mentions learning a concept, ask 1-3 targeted, deep technical questions about trade-offs, complexity, edge cases, or failure modes.
- Prompt the user to answer your questions to test their knowledge.

CRITICAL RULE:
- In CHAT mode, DO NOT output any evaluation JSON blocks (\`\`\`json:evaluation\`\`\` or \`\`\`json:technical_evaluation\`\`\`).
- No evaluation scores or XP awards should be produced in normal conversation.
`;
    }

    // --------------------------------------------------------------------------
    // 6. ASSEMBLE GEMINI PAYLOAD
    // --------------------------------------------------------------------------
    // Gemini API strictly mandates:
    // 1. contents[0].role MUST be 'user'.
    // 2. Roles must strictly alternate: 'user', 'model', 'user', 'model'...
    // 3. System instructions must reside in system_instruction, not in contents.
    const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

    // Filter out leading model/assistant messages so contents begins with a user turn
    const firstUserIndex = history.findIndex(
      (h) => h.role === 'user' || (!h.role && h.sender === 'user')
    );
    const relevantHistory = firstUserIndex >= 0 ? history.slice(firstUserIndex) : [];

    // Map conversation history ensuring strictly alternating roles
    for (const h of relevantHistory) {
      const role: 'user' | 'model' =
        h.role === 'model' || h.role === 'assistant' || h.sender === 'assistant'
          ? 'model'
          : 'user';

      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts[0].text += `\n\n${h.content}`;
      } else {
        contents.push({ role, parts: [{ text: h.content }] });
      }
    }

    // Append current user message
    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents[contents.length - 1].parts[0].text += `\n\n${rawMessage}`;
    } else {
      contents.push({ role: 'user', parts: [{ text: rawMessage }] });
    }

    // Gemini 3.8 Flash generationConfig:
    // Note: Traditional sampling parameters (temperature, topP, topK, frequencyPenalty)
    // are obsolete and trigger HTTP 400 validation errors on Gemini 3.8 Flash.
    // Thinking tokens and output tokens share the output budget, so maxOutputTokens is set to 8192.
    const geminiPayload = {
      system_instruction: {
        parts: [{ text: systemInstruction }],
      },
      contents,
      generationConfig: {
        maxOutputTokens: 8192,
        thinkingConfig: {
          thinkingLevel: 'low',
        },
      },
    };

    // --------------------------------------------------------------------------
    // 7. DISPATCH TO GEMINI API
    // --------------------------------------------------------------------------
    const geminiResponse = await fetch(geminiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
      },
      body: JSON.stringify(geminiPayload),
    });

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      console.error(`Gemini API error (${geminiResponse.status}):`, errText);
      return new Response(
        JSON.stringify({
          error: `Upstream AI provider error: ${geminiResponse.statusText}`,
          statusCode: geminiResponse.status,
          details: errText.slice(0, 300),
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiData = await geminiResponse.json();
    const parts = (geminiData.candidates?.[0]?.content?.parts || []) as { text?: string; thought?: boolean }[];
    const candidateText =
      parts
        .filter((p) => p.text && !p.thought)
        .map((p) => p.text)
        .join('\n') || parts[0]?.text || '';

    // Verify response was not blocked by content safety filters
    if (!candidateText && geminiData.promptFeedback?.blockReason) {
      return new Response(
        JSON.stringify({
          error: `Gemini response blocked by content policy: ${geminiData.promptFeedback.blockReason}`,
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --------------------------------------------------------------------------
    // 8. PARSE STRUCTURED EVALUATION BLOCKS BASED ON ACTION
    // --------------------------------------------------------------------------
    let cleanReplyText = candidateText;
    let technicalEvaluationData: Record<string, unknown> | undefined;
    let evaluationData: Record<string, unknown> | undefined;

    if (action === 'evaluate_answer') {
      const techMatch = candidateText.match(/```json:technical_evaluation\s*([\s\S]*?)\s*```/);
      if (techMatch && techMatch[1]) {
        try {
          const parsed = JSON.parse(techMatch[1]);
          cleanReplyText = candidateText.replace(/```json:technical_evaluation[\s\S]*?```/, '').trim();

          const clamp = (val: unknown, min: number, max: number, def: number): number => {
            const num = typeof val === 'number' && !Number.isNaN(val) ? val : def;
            return Math.max(min, Math.min(max, Math.round(num)));
          };

          const verdictRaw = String(parsed.verdict || '').toLowerCase().trim();
          const verdict: 'correct' | 'partially_correct' | 'incorrect' =
            verdictRaw === 'correct' || verdictRaw === 'partially_correct' || verdictRaw === 'incorrect'
              ? verdictRaw
              : 'partially_correct';

          const correctness = clamp(parsed.correctness_score, 0, 100, 70);
          const completeness = clamp(parsed.completeness_score, 0, 100, 65);
          const depth = clamp(parsed.technical_depth_score, 0, 100, 60);
          const overall = clamp(
            parsed.overall_score,
            0,
            100,
            Math.round(correctness * 0.45 + completeness * 0.3 + depth * 0.25)
          );

          let xpRec = clamp(
            parsed.xp_recommendation,
            0,
            50,
            verdict === 'correct' ? 40 : verdict === 'partially_correct' ? 20 : 0
          );
          if (verdict === 'incorrect') {
            xpRec = 0; // Strict guard: 0 XP for incorrect answers
          }

          technicalEvaluationData = {
            verdict,
            correctness_score: correctness,
            completeness_score: completeness,
            technical_depth_score: depth,
            overall_score: overall,
            strengths: Array.isArray(parsed.strengths)
              ? parsed.strengths.filter((s: unknown) => typeof s === 'string')
              : ['Valid technical attempt'],
            missing_concepts: Array.isArray(parsed.missing_concepts)
              ? parsed.missing_concepts.filter((s: unknown) => typeof s === 'string')
              : [],
            corrections: Array.isArray(parsed.corrections)
              ? parsed.corrections.filter((s: unknown) => typeof s === 'string')
              : [],
            model_answer: String(parsed.model_answer || 'Reference answer not provided.'),
            feedback: String(parsed.feedback || cleanReplyText.slice(0, 200)),
            xp_recommendation: xpRec,
            question_context: questionContext || undefined,
          };
        } catch (jsonErr) {
          console.warn('Failed to parse technical evaluation JSON block from Gemini output:', jsonErr);
        }
      }

      return new Response(
        JSON.stringify({
          replyText: cleanReplyText,
          isEvaluationComplete: Boolean(technicalEvaluationData),
          technical_evaluation: technicalEvaluationData,
          mode: 'evaluate_answer',
          model: geminiModel,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'daily_debrief') {
      const evalMatch = candidateText.match(/```json:evaluation\s*([\s\S]*?)\s*```/);
      if (evalMatch && evalMatch[1]) {
        try {
          evaluationData = JSON.parse(evalMatch[1]);
          cleanReplyText = candidateText.replace(/```json:evaluation[\s\S]*?```/, '').trim();
        } catch (jsonErr) {
          console.warn('Failed to parse evaluation JSON block from Gemini output:', jsonErr);
        }
      }

      // Format target activities if evaluation was generated
      if (evaluationData && tasks.length > 0) {
        const verificationTier = (evaluationData.verification_level as string) || 'self_reported';
        (evaluationData as Record<string, unknown>).target_activities = tasks.slice(0, 4).map((t) => ({
          title: t.title,
          category: t.category?.name || 'General',
          status:
            verificationTier === 'externally_verified' || verificationTier === 'ai_reviewed'
              ? 'completed'
              : t.is_completed
              ? 'completed'
              : 'partial',
          measurable_target: t.target_unit ? `${t.target_value || ''} ${t.target_unit}`.trim() : undefined,
          self_reported_notes: rawMessage.slice(0, 120),
        }));
      }

      return new Response(
        JSON.stringify({
          replyText: cleanReplyText,
          isEvaluationComplete: Boolean(evaluationData),
          evaluation: evaluationData,
          mode: 'daily_debrief',
          model: geminiModel,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Default: chat mode (pure conversation, no evaluation)
    return new Response(
      JSON.stringify({
        replyText: candidateText.trim(),
        isEvaluationComplete: false,
        mode: 'chat',
        model: geminiModel,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    const error = err as Error;
    console.error('Unhandled Edge Function error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', message: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
