import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { AppNotification, NotificationPreference } from '@/types';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Bell, CheckCheck, Clock, Sparkles } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useToast } from '@/context/ToastContext';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreference | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [notifs, p] = await Promise.all([
        api.getNotifications(user.id),
        api.getNotificationPreferences(user.id),
      ]);
      setNotifications(notifs);
      setPrefs(p);
    } catch (err) {
      console.error(err);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkAsRead = async (id: string) => {
    await api.markNotificationRead(id);
    loadData();
  };

  const handleMarkAllRead = async () => {
    if (!user?.id) return;
    await api.markAllNotificationsRead(user.id);
    success('All notifications marked as read');
    loadData();
  };

  const handleUpdatePreference = async (key: keyof NotificationPreference, value: any) => {
    if (!user?.id || !prefs) return;
    try {
      const updated = await api.updateNotificationPreferences(user.id, { [key]: value });
      setPrefs(updated);
      success('Notification preferences updated');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update preferences', e.message);
    }
  };

  const filteredNotifs =
    filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
            Notification Center
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            System prompts, daily planning reminders, and review checkpoints.
          </p>
        </div>

        {notifications.some((n) => !n.is_read) && (
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<CheckCheck className="w-4 h-4" />}
            onClick={handleMarkAllRead}
          >
            Mark all read
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notification Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-all ${
                filter === 'all'
                  ? 'bg-white/20 border-white/20 text-white font-semibold'
                  : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-all ${
                filter === 'unread'
                  ? 'bg-white/20 border-white/20 text-white font-semibold'
                  : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
              }`}
            >
              Unread ({notifications.filter((n) => !n.is_read).length})
            </button>
          </div>

          <div className="space-y-3">
            {filteredNotifs.length === 0 ? (
              <GlassCard className="p-12 text-center text-neutral-500">
                <Bell className="w-8 h-8 stroke-1 text-neutral-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-white">No notifications</p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  You are all caught up on system reminders and planning alerts.
                </p>
              </GlassCard>
            ) : (
              filteredNotifs.map((n) => (
                <GlassCard
                  key={n.id}
                  className={`p-4 flex items-start justify-between gap-4 transition-all ${
                    !n.is_read ? 'border-[#A3E635]/30 bg-[#A3E635]/[0.02]' : 'opacity-80'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#A3E635] flex-shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-white tracking-tight">{n.title}</h4>
                      <p className="text-xs text-neutral-300 mt-0.5 leading-relaxed">{n.message}</p>
                      <span className="text-[10px] font-mono text-neutral-500 block mt-2">
                        {new Date(n.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {n.action_url && (
                      <NavLink to={n.action_url}>
                        <Button size="sm" variant="ghost" className="text-xs">
                          Open
                        </Button>
                      </NavLink>
                    )}
                    {!n.is_read && (
                      <button
                        onClick={() => handleMarkAsRead(n.id)}
                        className="text-xs text-neutral-400 hover:text-[#A3E635] p-1"
                        title="Mark read"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </GlassCard>
              ))
            )}
          </div>
        </div>

        {/* Reminder Settings Panel */}
        {prefs && (
          <GlassCard className="p-6 space-y-5 h-fit">
            <div className="flex items-center gap-2 pb-3 border-b border-white/[0.06]">
              <Clock className="w-4 h-4 text-[#A3E635]" />
              <h3 className="text-base font-semibold text-white tracking-tight">
                Reminder Schedules
              </h3>
            </div>

            <div className="space-y-4">
              {/* Daily Planning Reminder */}
              <div className="space-y-2">
                <label className="flex items-center justify-between text-xs font-medium text-neutral-300">
                  <span>Daily Planning Prompt</span>
                  <input
                    type="checkbox"
                    checked={prefs.daily_planning_reminder}
                    onChange={(e) =>
                      handleUpdatePreference('daily_planning_reminder', e.target.checked)
                    }
                    className="accent-[#A3E635] w-4 h-4"
                  />
                </label>
                <Input
                  type="time"
                  value={prefs.daily_planning_time}
                  onChange={(e) => handleUpdatePreference('daily_planning_time', e.target.value)}
                  disabled={!prefs.daily_planning_reminder}
                  helperText="Evaluated daily. Skipped if plan is already finalized."
                />
              </div>

              {/* Evening Review Reminder */}
              <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                <label className="flex items-center justify-between text-xs font-medium text-neutral-300">
                  <span>Evening Review Prompt</span>
                  <input
                    type="checkbox"
                    checked={prefs.evening_review_reminder}
                    onChange={(e) =>
                      handleUpdatePreference('evening_review_reminder', e.target.checked)
                    }
                    className="accent-[#A3E635] w-4 h-4"
                  />
                </label>
                <Input
                  type="time"
                  value={prefs.evening_review_time}
                  onChange={(e) => handleUpdatePreference('evening_review_time', e.target.value)}
                  disabled={!prefs.evening_review_reminder}
                  helperText="Reflection and rescheduling prompt."
                />
              </div>

              {/* Deadline Reminders */}
              <div className="pt-3 border-t border-white/[0.06]">
                <label className="flex items-center justify-between text-xs font-medium text-neutral-300">
                  <span>Upcoming Deadline Alerts</span>
                  <input
                    type="checkbox"
                    checked={prefs.deadline_reminders}
                    onChange={(e) => handleUpdatePreference('deadline_reminders', e.target.checked)}
                    className="accent-[#A3E635] w-4 h-4"
                  />
                </label>
              </div>

              {/* Browser Push Registration */}
              <div className="pt-3 border-t border-white/[0.06] space-y-2">
                <span className="text-xs font-medium text-neutral-300 block">
                  Web Push Notification
                </span>
                <p className="text-xs text-neutral-400">
                  Native browser notification dispatch via service worker.
                </p>
                <Button
                  size="sm"
                  variant={prefs.browser_push_enabled ? 'outline' : 'secondary'}
                  className="w-full text-xs"
                  onClick={() => {
                    if ('Notification' in window) {
                      Notification.requestPermission().then((permission) => {
                        if (permission === 'granted') {
                          handleUpdatePreference('browser_push_enabled', true);
                          success('Browser push permission granted');
                        } else {
                          error('Notification permission denied by browser');
                        }
                      });
                    } else {
                      error('Web notifications not supported in this browser');
                    }
                  }}
                >
                  {prefs.browser_push_enabled
                    ? 'Browser Notifications Active'
                    : 'Enable Browser Push'}
                </Button>
              </div>
            </div>
          </GlassCard>
        )}
      </div>
    </div>
  );
};
