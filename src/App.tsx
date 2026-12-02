import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { BookLoadingExperience } from '@/components/ui/BookLoadingExperience';
import { preloadEssentialWorkspace } from '@/hooks/useWorkspaceData';
import { getTodayDateString } from '@/lib/utils';

// Public pages
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ForgotPasswordPage } from '@/pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/public/ResetPasswordPage';
import { OnboardingPage } from '@/pages/public/OnboardingPage';

// Authenticated pages
import { DashboardPage } from '@/pages/app/DashboardPage';
import { TodayPage } from '@/pages/app/TodayPage';
import { PlannerPage } from '@/pages/app/PlannerPage';
import { TasksPage } from '@/pages/app/TasksPage';
import { CodingPage } from '@/pages/app/CodingPage';
import { StudyPage } from '@/pages/app/StudyPage';
import { ProjectsPage } from '@/pages/app/ProjectsPage';
import { GoalsPage } from '@/pages/app/GoalsPage';
import { HabitsPage } from '@/pages/app/HabitsPage';
import { AnalyticsPage } from '@/pages/app/AnalyticsPage';
import { JournalPage } from '@/pages/app/JournalPage';
import { NotificationsPage } from '@/pages/app/NotificationsPage';
import { SettingsPage } from '@/pages/app/SettingsPage';
import { AICoachPage } from '@/pages/app/AICoachPage';
import { FocusPage } from '@/pages/app/FocusPage';
import { WeeklyReviewPage } from '@/pages/app/WeeklyReviewPage';
import { InsightsPage } from '@/pages/app/InsightsPage';

// Protected Route Guard — preserves shell & state without competing full-screen loaders
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Force onboarding if user has not completed it yet
  if (profile && !profile.onboarding_completed && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  // Redirect to dashboard if user has already completed onboarding and visits /onboarding
  if (profile?.onboarding_completed && location.pathname === '/onboarding') {
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
};

// Public Route Guard (Redirects to dashboard if already logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (user) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  const { user, profile, isLoading: authLoading } = useAuth();

  // Single document-level initial loading experience (runs ONLY on initial open / refresh)
  const [hasCompletedInitialIntro, setHasCompletedInitialIntro] = useState(false);
  const [isWorkspaceBootReady, setIsWorkspaceBootReady] = useState(false);
  const preloadedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (hasCompletedInitialIntro || authLoading) return;

    let cancelled = false;

    async function hydrateInitialSession() {
      if (!user?.id) {
        if (!cancelled) setIsWorkspaceBootReady(true);
        return;
      }

      if (preloadedUserRef.current !== user.id) {
        preloadedUserRef.current = user.id;
        const todayStr = getTodayDateString(profile?.timezone);
        try {
          await preloadEssentialWorkspace(user.id, todayStr);
        } catch (err) {
          console.warn('Initial workspace preload warning:', err);
        }
      }

      if (!cancelled) {
        setIsWorkspaceBootReady(true);
      }
    }

    hydrateInitialSession();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user?.id, profile?.timezone, hasCompletedInitialIntro]);

  const bootReady = !authLoading && isWorkspaceBootReady;

  const handleIntroComplete = useCallback(() => {
    setHasCompletedInitialIntro(true);
  }, []);

  const statusMessage = authLoading
    ? 'Restoring session...'
    : user
    ? 'Opening today’s workspace...'
    : 'Preparing ELARIS...';

  return (
    <>
      {!hasCompletedInitialIntro && (
        <BookLoadingExperience
          isReady={bootReady}
          onComplete={handleIntroComplete}
          statusMessage={statusMessage}
        />
      )}

      {bootReady && (
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <RegisterPage />
                </PublicRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicRoute>
                  <ForgotPasswordPage />
                </PublicRoute>
              }
            />
            <Route
              path="/reset-password"
              element={
                <PublicRoute>
                  <ResetPasswordPage />
                </PublicRoute>
              }
            />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />

            {/* Authenticated Workspace Routes */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="today" element={<TodayPage />} />
              <Route path="planner" element={<PlannerPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="ai-coach" element={<AICoachPage />} />
              <Route path="focus" element={<FocusPage />} />
              <Route path="weekly-review" element={<WeeklyReviewPage />} />
              <Route path="insights" element={<InsightsPage />} />
              <Route path="coding" element={<CodingPage />} />
              <Route path="study" element={<StudyPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="habits" element={<HabitsPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="journal" element={<JournalPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      )}
    </>
  );
};
