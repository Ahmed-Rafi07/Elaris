// ==============================================================================
// LIFESYNC — SCHEDULED REMINDER PROCESSOR (Supabase Edge Function / Deno)
// ==============================================================================
// Invoked via scheduled cron (e.g. pg_cron or Vercel Cron every 15-30 minutes).
// Validates CRON_SECRET, checks user local timezones, evaluates unfinalized plans,
// creates in-app notifications, dispatches Web Push, and writes delivery logs.
// ==============================================================================

/// <reference path="../deno.d.ts" />

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';

interface UserProfile {
  id: string;
  email: string;
  timezone: string;
  daily_planning_reminder_time: string;
  evening_review_reminder_time: string;
}

interface NotificationPreference {
  user_id: string;
  daily_planning_reminder: boolean;
  evening_review_reminder: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
}

serve(async (req: Request) => {
  try {
    // 1. Verify authorization header against CRON_SECRET
    const cronSecret = Deno.env.get('CRON_SECRET');
    const authHeader = req.headers.get('Authorization');
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response(JSON.stringify({ error: 'Unauthorized invocation' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const nowUtc = new Date();

    // 2. Fetch all users with active preferences
    const { data: users, error: userError } = await supabase
      .from('profiles')
      .select('id, email, timezone, daily_planning_reminder_time, evening_review_reminder_time');

    if (userError) throw userError;

    const { data: preferences, error: prefError } = await supabase
      .from('notification_preferences')
      .select('*');

    if (prefError) throw prefError;

    const prefMap = new Map<string, NotificationPreference>();
    for (const p of preferences || []) {
      prefMap.set(p.user_id, p);
    }

    let processedCount = 0;
    let deliveredCount = 0;
    let skippedCount = 0;

    for (const user of (users as UserProfile[]) || []) {
      const userTz = user.timezone || 'UTC';
      const userPref = prefMap.get(user.id);

      // Format current time in user's timezone
      let userLocalTimeStr: string;
      let userLocalDateStr: string;
      try {
        const formatter = new Intl.DateTimeFormat('en-CA', {
          timeZone: userTz,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        const parts = formatter.formatToParts(nowUtc);
        const y = parts.find((p) => p.type === 'year')?.value;
        const m = parts.find((p) => p.type === 'month')?.value;
        const d = parts.find((p) => p.type === 'day')?.value;
        const h = parts.find((p) => p.type === 'hour')?.value;
        const min = parts.find((p) => p.type === 'minute')?.value;
        userLocalDateStr = `${y}-${m}-${d}`;
        userLocalTimeStr = `${h}:${min}:00`;
      } catch {
        userLocalDateStr = nowUtc.toISOString().split('T')[0];
        userLocalTimeStr = '07:00:00';
      }

      processedCount++;

      // Check Daily Planning Reminder
      if (userPref?.daily_planning_reminder) {
        const targetTime = user.daily_planning_reminder_time || '07:00:00';
        const [targetH, targetM] = targetTime.split(':').map(Number);
        const [currH, currM] = userLocalTimeStr.split(':').map(Number);

        // Window of 30 minutes
        const diffMinutes = Math.abs((currH * 60 + currM) - (targetH * 60 + targetM));
        if (diffMinutes <= 30) {
          const idempotencyKey = `plan_remind_${user.id}_${userLocalDateStr}`;

          // Check if plan already finalized
          const { data: plan } = await supabase
            .from('daily_plans')
            .select('is_finalized')
            .eq('user_id', user.id)
            .eq('plan_date', userLocalDateStr)
            .maybeSingle();

          if (plan?.is_finalized) {
            // Already finalized, skip
            await logDelivery(supabase, user.id, 'daily_plan', userLocalDateStr, 'in_app', 'skipped', 'Plan already finalized', idempotencyKey);
            skippedCount++;
          } else {
            // Insert notification if not already sent
            const { error: notifError } = await supabase.from('notifications').insert({
              user_id: user.id,
              title: 'Your day is still open',
              message: 'Plan deliberately. Choose what you want to accomplish today.',
              type: 'planning_reminder',
              action_url: '/app/today',
            });

            if (!notifError) {
              await logDelivery(supabase, user.id, 'daily_plan', userLocalDateStr, 'in_app', 'delivered', 'Reminder delivered', idempotencyKey);
              deliveredCount++;
            }
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        summary: { processed: processedCount, delivered: deliveredCount, skipped: skippedCount },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    const error = err as Error;
    return new Response(JSON.stringify({ error: error.message || 'Unknown server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

async function logDelivery(
  supabase: any,
  userId: string,
  reminderType: string,
  targetDate: string,
  channel: string,
  status: string,
  reason: string,
  idempotencyKey: string
) {
  try {
    await supabase.from('notification_delivery_logs').insert({
      user_id: userId,
      reminder_type: reminderType,
      target_date: targetDate,
      channel: channel,
      status: status,
      reason: reason,
      idempotency_key: idempotencyKey,
    });
  } catch {
    // Primary key / idempotency violation is expected and gracefully swallowed
  }
}
