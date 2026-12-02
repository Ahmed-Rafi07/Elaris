import { describe, it, expect, beforeEach, vi } from 'vitest';
import { localStore } from '@/lib/storage';
import { api } from '@/services/api';
import { UserProfile } from '@/types';

// Mock supabase client to test persistence logic deterministically without network DNS timeouts
vi.mock('@/lib/supabase', () => ({
  supabase: null,
  isSupabaseConfigured: false,
}));

describe('Onboarding Persistence & Route Guard Lifecycle', () => {
  const testUserId = 'user-onboard-test-101';
  const secondUserId = 'user-onboard-test-102';

  beforeEach(() => {
    localStorage.clear();
  });

  it('new user profile has onboarding_completed = false by default', () => {
    // Simulate newly registered profile (as created by database trigger or starter profile)
    const newProfile: UserProfile = {
      id: testUserId,
      email: 'alex@example.com',
      display_name: 'Alex Vance',
      timezone: 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    localStore.saveProfile(newProfile);

    const fetched = localStore.getProfile(testUserId);
    expect(fetched).not.toBeNull();
    expect(fetched?.onboarding_completed).toBe(false);
    expect(fetched?.timezone).toBe('UTC');
  });

  it('completing onboarding updates and persists onboarding_completed, timezone, and reminder times', async () => {
    // 1. Initial uncompleted profile
    localStore.saveProfile({
      id: testUserId,
      email: 'alex@example.com',
      display_name: 'Alex',
      timezone: 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // 2. User completes onboarding with customized preferences
    const onboardingPayload: Partial<UserProfile> = {
      display_name: 'Alexander V.',
      timezone: 'America/New_York',
      daily_planning_reminder_time: '06:30:00',
      evening_review_reminder_time: '22:00:00',
      week_start_day: 0, // Sunday
      onboarding_completed: true,
    };

    const updated = await api.updateProfile(testUserId, onboardingPayload);

    expect(updated.onboarding_completed).toBe(true);
    expect(updated.timezone).toBe('America/New_York');
    expect(updated.display_name).toBe('Alexander V.');
    expect(updated.daily_planning_reminder_time).toBe('06:30:00');
    expect(updated.evening_review_reminder_time).toBe('22:00:00');
    expect(updated.week_start_day).toBe(0);

    // 3. Simulate browser refresh: re-fetch profile from storage
    const refreshed = await api.getProfile(testUserId);
    expect(refreshed).not.toBeNull();
    expect(refreshed?.onboarding_completed).toBe(true);
    expect(refreshed?.timezone).toBe('America/New_York');
    expect(refreshed?.display_name).toBe('Alexander V.');
    expect(refreshed?.week_start_day).toBe(0);
  });

  it('normalizes time strings safely and prevents invalid PostgreSQL time formats', async () => {
    // Test case where an existing "07:00:00" might previously have had ":00" appended to create "07:00:00:00"
    const profile = await api.updateProfile(testUserId, {
      display_name: 'Time Tester',
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:30', // HH:mm should be normalized to HH:mm:ss
      onboarding_completed: true,
    });

    expect(profile.daily_planning_reminder_time).toBe('07:00:00');
    expect(profile.evening_review_reminder_time).toBe('21:30:00');
  });

  it('maintains strict multi-tenant isolation during onboarding', async () => {
    // User A completes onboarding
    await api.updateProfile(testUserId, {
      display_name: 'Tenant Alpha',
      timezone: 'Europe/London',
      onboarding_completed: true,
    });

    // User B registers but has not completed onboarding
    localStore.saveProfile({
      id: secondUserId,
      email: 'beta@example.com',
      display_name: 'Tenant Beta',
      timezone: 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const profileA = await api.getProfile(testUserId);
    const profileB = await api.getProfile(secondUserId);

    expect(profileA?.onboarding_completed).toBe(true);
    expect(profileA?.timezone).toBe('Europe/London');

    // User B remains un-onboarded
    expect(profileB?.onboarding_completed).toBe(false);
    expect(profileB?.timezone).toBe('UTC');
  });

  it('correctly evaluates protected route navigation for new vs completed users', () => {
    // Pure route guard decision logic matching ProtectedRoute in App.tsx
    const evaluateRoute = (
      user: { id: string } | null,
      profile: UserProfile | null,
      pathname: string
    ): { action: 'render' | 'redirect'; to?: string } => {
      if (!user) return { action: 'redirect', to: '/login' };
      if (profile && !profile.onboarding_completed && pathname !== '/onboarding') {
        return { action: 'redirect', to: '/onboarding' };
      }
      if (profile?.onboarding_completed && pathname === '/onboarding') {
        return { action: 'redirect', to: '/app/dashboard' };
      }
      return { action: 'render' };
    };

    const newUserProfile: UserProfile = {
      id: 'newbie-01',
      email: 'newbie@example.com',
      display_name: 'New User',
      timezone: 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const onboardedUserProfile: UserProfile = {
      ...newUserProfile,
      id: 'veteran-02',
      onboarding_completed: true,
      timezone: 'Asia/Kolkata',
    };

    // 1. Unauthenticated visitor to dashboard
    expect(evaluateRoute(null, null, '/app/dashboard')).toEqual({ action: 'redirect', to: '/login' });

    // 2. New user trying to access dashboard -> redirected to onboarding
    expect(evaluateRoute({ id: 'newbie-01' }, newUserProfile, '/app/dashboard')).toEqual({
      action: 'redirect',
      to: '/onboarding',
    });

    // 3. New user on onboarding page -> rendered
    expect(evaluateRoute({ id: 'newbie-01' }, newUserProfile, '/onboarding')).toEqual({
      action: 'render',
    });

    // 4. Completed user on dashboard -> rendered
    expect(evaluateRoute({ id: 'veteran-02' }, onboardedUserProfile, '/app/dashboard')).toEqual({
      action: 'render',
    });

    // 5. Completed user on /onboarding -> redirected to dashboard
    expect(evaluateRoute({ id: 'veteran-02' }, onboardedUserProfile, '/onboarding')).toEqual({
      action: 'redirect',
      to: '/app/dashboard',
    });
  });

  it('regression: updateProfile preserves existing email and never sets email to null', async () => {
    // 1. Existing profile created with valid email (as by signup trigger)
    const originalEmail = 'developer@lifesync.app';
    localStore.saveProfile({
      id: testUserId,
      email: originalEmail,
      display_name: 'Dev Lead',
      timezone: 'UTC',
      week_start_day: 1,
      daily_planning_reminder_time: '07:00:00',
      evening_review_reminder_time: '21:00:00',
      onboarding_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // 2. Onboarding update payload does NOT include email
    const onboardingPayload: Partial<UserProfile> = {
      display_name: 'Lead Architect',
      timezone: 'America/Los_Angeles',
      onboarding_completed: true,
      daily_planning_reminder_time: '08:00:00',
      evening_review_reminder_time: '22:30:00',
      week_start_day: 1,
    };

    const updated = await api.updateProfile(testUserId, onboardingPayload);

    // 3. Email must remain the original authenticated email and NEVER be null/empty
    expect(updated.email).toBe(originalEmail);
    expect(updated.email).not.toBeNull();
    expect(updated.email).not.toBeUndefined();
    expect(updated.display_name).toBe('Lead Architect');
    expect(updated.timezone).toBe('America/Los_Angeles');
    expect(updated.onboarding_completed).toBe(true);

    // 4. Verify persisted state also has non-null email
    const fetched = await api.getProfile(testUserId);
    expect(fetched?.email).toBe(originalEmail);
    expect(fetched?.onboarding_completed).toBe(true);
  });
});
