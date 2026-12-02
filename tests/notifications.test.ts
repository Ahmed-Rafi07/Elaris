import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from '@/lib/storage';

describe('LifeSync Notifications & Reminder System', () => {
  const testUserId = 'test-user-notifications-001';

  beforeEach(() => {
    localStorage.clear();
  });

  it('manages user notification preferences and defaults', () => {
    const prefs = localStore.getNotificationPreferences(testUserId);
    expect(prefs.user_id).toBe(testUserId);
    expect(prefs.daily_planning_reminder).toBe(true);
    expect(prefs.daily_planning_time).toBe('07:00:00');
    expect(prefs.evening_review_reminder).toBe(true);
    expect(prefs.evening_review_time).toBe('21:00:00');

    // Update preferences
    const updated = localStore.updateNotificationPreferences(testUserId, {
      daily_planning_time: '08:30:00',
      quiet_hours_enabled: true,
      quiet_hours_start: '23:00:00',
      quiet_hours_end: '06:00:00',
    });

    expect(updated.daily_planning_time).toBe('08:30:00');
    expect(updated.quiet_hours_enabled).toBe(true);
    expect(updated.quiet_hours_start).toBe('23:00:00');
  });

  it('delivers, reads, and batch-marks in-app notifications', () => {
    // Initial notifications empty
    let list = localStore.getNotifications(testUserId);
    expect(list.length).toBe(0);

    // Simulate notification creation via storage
    const all = [
      {
        id: 'notif-t1',
        user_id: testUserId,
        title: 'Your day is still open',
        message: 'Plan deliberately. Choose what you want to accomplish today.',
        type: 'planning_reminder' as const,
        action_url: '/app/today',
        is_read: false,
        created_at: new Date().toISOString(),
      },
      {
        id: 'notif-t2',
        user_id: testUserId,
        title: 'Project Milestone Reached',
        message: 'Completed HNSW algorithm benchmark.',
        type: 'project' as const,
        action_url: '/app/projects',
        is_read: false,
        created_at: new Date(Date.now() - 1000).toISOString(),
      },
    ];
    localStorage.setItem('lifesync_notifications', JSON.stringify(all));

    list = localStore.getNotifications(testUserId);
    expect(list.length).toBe(2);
    expect(list.filter((n) => !n.is_read).length).toBe(2);

    // Mark single notification read
    localStore.markNotificationRead('notif-t1');
    list = localStore.getNotifications(testUserId);
    const n1 = list.find((n) => n.id === 'notif-t1');
    expect(n1?.is_read).toBe(true);
    expect(n1?.read_at).toBeDefined();

    // Mark all read
    localStore.markAllNotificationsRead(testUserId);
    list = localStore.getNotifications(testUserId);
    expect(list.every((n) => n.is_read)).toBe(true);
  });

  describe('Timezone & Scheduled Reminder Calculations', () => {
    it('generates consistent and idempotent notification keys per user and date', () => {
      const generateKey = (userId: string, date: string, type: string) => `${type}_${userId}_${date}`;

      const key1 = generateKey(testUserId, '2026-10-26', 'daily_plan');
      const key2 = generateKey(testUserId, '2026-10-26', 'daily_plan');
      const differentDateKey = generateKey(testUserId, '2026-10-27', 'daily_plan');
      const differentTypeKey = generateKey(testUserId, '2026-10-26', 'evening_review');

      expect(key1).toBe('daily_plan_test-user-notifications-001_2026-10-26');
      expect(key1).toBe(key2); // Identical calls generate exact same key
      expect(key1).not.toBe(differentDateKey);
      expect(key1).not.toBe(differentTypeKey);
    });

    it('correctly calculates local time and date across diverse timezones', () => {
      // 2026-10-26 01:30:00 UTC
      const fixedUtcDate = new Date(Date.UTC(2026, 9, 26, 1, 30, 0));

      const getLocalTimeParts = (date: Date, timeZone: string) => {
        const formatter = new Intl.DateTimeFormat('en-CA', {
          timeZone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        const parts = formatter.formatToParts(date);
        const y = parts.find((p) => p.type === 'year')?.value;
        const m = parts.find((p) => p.type === 'month')?.value;
        const d = parts.find((p) => p.type === 'day')?.value;
        const h = parts.find((p) => p.type === 'hour')?.value;
        const min = parts.find((p) => p.type === 'minute')?.value;
        return {
          dateStr: `${y}-${m}-${d}`,
          timeStr: `${h}:${min}:00`,
          hour: Number(h),
          minute: Number(min),
        };
      };

      // In Asia/Kolkata (+05:30), 01:30 UTC is 07:00:00 local time
      const kolkata = getLocalTimeParts(fixedUtcDate, 'Asia/Kolkata');
      expect(kolkata.dateStr).toBe('2026-10-26');
      expect(kolkata.hour).toBe(7);
      expect(kolkata.minute).toBe(0);

      // In America/New_York (EDT -04:00), 01:30 UTC on Oct 26 is 21:30 on Oct 25
      const newYork = getLocalTimeParts(fixedUtcDate, 'America/New_York');
      expect(newYork.dateStr).toBe('2026-10-25');
      expect(newYork.hour).toBe(21);
      expect(newYork.minute).toBe(30);

      // In Asia/Tokyo (+09:00), 01:30 UTC is 10:30 on Oct 26
      const tokyo = getLocalTimeParts(fixedUtcDate, 'Asia/Tokyo');
      expect(tokyo.dateStr).toBe('2026-10-26');
      expect(tokyo.hour).toBe(10);
      expect(tokyo.minute).toBe(30);
    });

    it('evaluates whether a reminder is within the 30-minute delivery window', () => {
      const isWithinDeliveryWindow = (currentTimeStr: string, scheduledTimeStr: string, windowMinutes = 30) => {
        const [currH, currM] = currentTimeStr.split(':').map(Number);
        const [schedH, schedM] = scheduledTimeStr.split(':').map(Number);
        const diffMinutes = Math.abs((currH * 60 + currM) - (schedH * 60 + schedM));
        return diffMinutes <= windowMinutes;
      };

      // Exactly at scheduled time (07:00 vs 07:00)
      expect(isWithinDeliveryWindow('07:00:00', '07:00:00')).toBe(true);

      // 15 minutes after (07:15 vs 07:00) -> inside 30m window
      expect(isWithinDeliveryWindow('07:15:00', '07:00:00')).toBe(true);

      // 30 minutes after (07:30 vs 07:00) -> inside window
      expect(isWithinDeliveryWindow('07:30:00', '07:00:00')).toBe(true);

      // 31 minutes after (07:31 vs 07:00) -> outside window (prevents sending stale reminder)
      expect(isWithinDeliveryWindow('07:31:00', '07:00:00')).toBe(false);

      // 3 hours later (10:00 vs 07:00) -> outside window
      expect(isWithinDeliveryWindow('10:00:00', '07:00:00')).toBe(false);
    });

    it('skips planning reminder when the daily plan has already been finalized', () => {
      const testDate = '2026-10-26';

      // 1. Plan not finalized yet
      let plan = localStore.getDailyPlan(testUserId, testDate);
      expect(plan).toBeNull(); // No plan yet, reminder is due

      // Helper function simulating reminder evaluation logic
      const shouldDispatchReminder = (userId: string, date: string) => {
        const p = localStore.getDailyPlan(userId, date);
        return !p || !p.is_finalized;
      };

      expect(shouldDispatchReminder(testUserId, testDate)).toBe(true);

      // 2. Finalize the daily plan
      localStore.finalizeDailyPlan(testUserId, testDate, 'Focusing on distributed vector databases');
      plan = localStore.getDailyPlan(testUserId, testDate);
      expect(plan?.is_finalized).toBe(true);

      // Now reminder evaluator should skip
      expect(shouldDispatchReminder(testUserId, testDate)).toBe(false);
    });
  });
});
