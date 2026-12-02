// ==============================================================================
// ELARIS — AUTHENTICATION CONTEXT & MULTI-USER ISOLATION
// ==============================================================================

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { localStore, initializeStarterWorkspace, getStoredUserId, setStoredUserId } from '@/lib/storage';
import { queryClient } from '@/lib/queryClient';
import { api } from '@/services/api';
import { UserProfile } from '@/types';

interface AuthContextType {
  user: { id: string; email: string } | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isOfflineMode: boolean;
  login: (email: string, pass: string) => Promise<{ error?: string }>;
  register: (email: string, pass: string, displayName?: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (data: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const isOfflineMode = !isSupabaseConfigured;
  const activeUserIdRef = useRef<string | null>(null);

  const setStableUser = useCallback((next: { id: string; email: string } | null) => {
    setUser((prev) => {
      if (!prev && !next) return prev;
      if (prev && next && prev.id === next.id && prev.email === next.email) {
        return prev;
      }
      return next;
    });
  }, []);

  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      const p = await api.getProfile(userId);
      setProfile((prev) => {
        // Never overwrite an already-loaded profile for the same user with null during transient failure
        if (!p && prev && prev.id === userId) {
          return prev;
        }
        return p;
      });
      return p;
    } catch (err) {
      console.error('Failed to load profile:', err);
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await loadProfile(user.id);
    }
  }, [user?.id, loadProfile]);

  useEffect(() => {
    let mounted = true;
    let initSettled = false;

    async function initAuth() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const sessionUser = sessionData.session?.user;
          if (sessionUser && mounted) {
            activeUserIdRef.current = sessionUser.id;
            const p = await api.getProfile(sessionUser.id).catch(() => null);
            if (mounted) {
              setStableUser({ id: sessionUser.id, email: sessionUser.email || '' });
              if (p) {
                setProfile(p);
              }
            }
          }
        } catch (err) {
          console.error('Supabase session load error:', err);
        }
      } else {
        // Local Workspace Mode initialization
        const localId = getStoredUserId();
        initializeStarterWorkspace(localId);
        const p = localStore.getProfile(localId);
        if (mounted) {
          activeUserIdRef.current = localId;
          setStableUser({ id: localId, email: p?.email || `${localId}@lifesync.app` });
          setProfile(p);
        }
      }
      initSettled = true;
      if (mounted) setIsLoading(false);
    }

    initAuth();

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;

        // Ignore redundant initial event while initAuth is handling first boot
        if (event === 'INITIAL_SESSION' && !initSettled) {
          return;
        }

        if (session?.user) {
          const nextId = session.user.id;
          const nextEmail = session.user.email || '';
          const userChanged = activeUserIdRef.current !== null && activeUserIdRef.current !== nextId;

          if (userChanged) {
            queryClient.clear();
            setProfile(null);
          }

          activeUserIdRef.current = nextId;
          setStableUser({ id: nextId, email: nextEmail });

          // Avoid redundant profile refetch on background token refresh if profile is already loaded
          if (event !== 'TOKEN_REFRESHED' || userChanged) {
            await loadProfile(nextId);
          }
        } else if (event === 'SIGNED_OUT' || !session) {
          activeUserIdRef.current = null;
          queryClient.clear();
          setStableUser(null);
          setProfile(null);
        }

        if (initSettled && mounted) {
          setIsLoading(false);
        }
      });

      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, [loadProfile, setStableUser]);

  const login = async (email: string, pass: string): Promise<{ error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) return { error: error.message };
      if (data.user) {
        if (activeUserIdRef.current && activeUserIdRef.current !== data.user.id) {
          queryClient.clear();
        }
        activeUserIdRef.current = data.user.id;
        const p = await api.getProfile(data.user.id).catch(() => null);
        setStableUser({ id: data.user.id, email: data.user.email || email });
        if (p) setProfile(p);
      }
      return {};
    }

    // Local mode login: sanitize email to create isolated deterministic user ID
    const sanitizedEmail = email.toLowerCase().trim();
    const id = `user-${sanitizedEmail.replace(/[^a-z0-9]/g, '-') || 'guest'}`;
    if (activeUserIdRef.current && activeUserIdRef.current !== id) {
      queryClient.clear();
    }
    activeUserIdRef.current = id;
    setStoredUserId(id);
    initializeStarterWorkspace(id, sanitizedEmail, sanitizedEmail.split('@')[0]);
    const existing = localStore.getProfile(id) || localStore.updateProfile(id, { email: sanitizedEmail });
    setStableUser({ id, email: sanitizedEmail });
    setProfile(existing);
    return {};
  };

  const register = async (email: string, pass: string, displayName?: string): Promise<{ error?: string }> => {
    const sanitizedEmail = email.toLowerCase().trim();
    const name = displayName?.trim() || sanitizedEmail.split('@')[0];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: sanitizedEmail,
        password: pass,
        options: {
          data: {
            display_name: name,
          },
        },
      });
      if (error) return { error: error.message };
      if (data.user) {
        if (activeUserIdRef.current && activeUserIdRef.current !== data.user.id) {
          queryClient.clear();
        }
        activeUserIdRef.current = data.user.id;
        const p = await api.getProfile(data.user.id).catch(() => null);
        setStableUser({ id: data.user.id, email: data.user.email || sanitizedEmail });
        if (p) setProfile(p);
      }
      return {};
    }

    // Local mode register
    const id = `user-${sanitizedEmail.replace(/[^a-z0-9]/g, '-')}`;
    if (activeUserIdRef.current && activeUserIdRef.current !== id) {
      queryClient.clear();
    }
    activeUserIdRef.current = id;
    setStoredUserId(id);
    initializeStarterWorkspace(id, sanitizedEmail, name);
    const newProfile = localStore.updateProfile(id, {
      email: sanitizedEmail,
      display_name: name,
      onboarding_completed: true,
    });
    setStableUser({ id, email: sanitizedEmail });
    setProfile(newProfile);
    return {};
  };

  const logout = async (): Promise<void> => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    activeUserIdRef.current = null;
    queryClient.clear();
    setStableUser(null);
    setProfile(null);
  };

  const updateProfile = async (data: Partial<UserProfile>): Promise<void> => {
    if (!user) return;
    const updated = await api.updateProfile(user.id, {
      ...data,
      email: data.email || user.email,
    });
    setProfile(updated);
  };

  const completeOnboarding = async (data: Partial<UserProfile>): Promise<void> => {
    if (!user) return;
    const updated = await api.updateProfile(user.id, {
      ...data,
      email: data.email || user.email,
      onboarding_completed: true,
    });
    setProfile(updated);

    // Sync notification preferences table if reminder times were chosen
    if (data.daily_planning_reminder_time || data.evening_review_reminder_time) {
      try {
        await api.updateNotificationPreferences(user.id, {
          daily_planning_time: data.daily_planning_reminder_time,
          evening_review_time: data.evening_review_reminder_time,
        });
      } catch (err) {
        console.warn('Failed to sync notification preferences during onboarding:', err);
      }
    }
  };

  const deleteAccount = async (): Promise<void> => {
    if (!user) return;
    await api.deleteAccount(user.id);
    await logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        isOfflineMode,
        login,
        register,
        logout,
        updateProfile,
        completeOnboarding,
        refreshProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
