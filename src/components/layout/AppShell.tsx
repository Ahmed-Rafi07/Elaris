import React, { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { LayoutDashboard, CalendarCheck2, Bot, Timer, BarChart3 } from 'lucide-react';
import { cn, getTodayDateString } from '@/lib/utils';
import { Task, UserStreak } from '@/types';
import { api } from '@/services/api';
import { invalidateWorkspaceData, clearRecurringCache } from '@/hooks/useWorkspaceData';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { TaskCompletionCelebrationModal } from '@/components/planner/TaskCompletionCelebrationModal';

export const AppShell: React.FC = () => {
  const { user, profile } = useAuth();
  const { success } = useToast();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Global Task Completion Celebration State
  const [celebrationTask, setCelebrationTask] = useState<Task | null>(null);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [taskStreak, setTaskStreak] = useState<UserStreak | undefined>();

  useEffect(() => {
    const handleTaskCompleted = async (e: Event) => {
      const customEvent = e as CustomEvent<{ task: Task }>;
      if (!customEvent.detail?.task || !user?.id) return;

      const completedTask = customEvent.detail.task;
      const todayStr = completedTask.plan_date || getTodayDateString(profile?.timezone);

      try {
        const [dayTasks, streaks] = await Promise.all([
          api.getTasksForDate(user.id, todayStr),
          api.getStreaks(user.id),
        ]);

        const comp = dayTasks.filter((t) => t.is_completed).length;
        setCompletedCount(comp);
        setTotalCount(dayTasks.length);
        setTaskStreak(streaks.task);
        setCelebrationTask(completedTask);
      } catch (err) {
        console.error('Failed to prepare celebration:', err);
      }
    };

    window.addEventListener('lifesync-task-completed', handleTaskCompleted);
    return () => window.removeEventListener('lifesync-task-completed', handleTaskCompleted);
  }, [user?.id, profile?.timezone]);

  // Global React Query cache synchronization bridge across all workspace routes
  useEffect(() => {
    if (!user?.id) return;
    const handleGlobalDataChanged = () => {
      clearRecurringCache(user.id);
      invalidateWorkspaceData(user.id);
    };
    window.addEventListener('lifesync-data-changed', handleGlobalDataChanged);
    return () => window.removeEventListener('lifesync-data-changed', handleGlobalDataChanged);
  }, [user?.id]);

  const handleUndoCompletion = async (task: Task) => {
    try {
      await api.updateTask(task.id, { is_completed: false });
      setCelebrationTask(null);
      success('Task completion undone');
      window.dispatchEvent(new Event('lifesync-data-changed'));
    } catch (err) {
      console.error('Failed to undo task completion:', err);
    }
  };

  const mobileNavItems = [
    { label: 'Dashboard', href: '/app/dashboard', icon: LayoutDashboard },
    { label: 'My Day', href: '/app/today', icon: CalendarCheck2 },
    { label: 'AI Coach', href: '/app/ai-coach', icon: Bot },
    { label: 'Focus', href: '/app/focus', icon: Timer },
    { label: 'Stats', href: '/app/analytics', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] flex">
      {/* Sidebar for Desktop & Drawer for Mobile */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Content Workspace */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-16 lg:pb-0">
        <Header onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>

        {/* Global Task Completion Popup Toast */}
        <TaskCompletionCelebrationModal
          isOpen={!!celebrationTask}
          task={celebrationTask}
          onClose={() => setCelebrationTask(null)}
          onUndo={handleUndoCompletion}
          completedTasksCount={completedCount}
          totalTasksCount={totalCount}
          streak={taskStreak}
          xpEarned={20}
        />

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-[#080808]/95 border-t border-[#292929] backdrop-blur-2xl flex items-center justify-around py-2 px-3 safe-area-bottom"
          aria-label="Mobile Navigation"
        >
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 p-1 text-[10px] font-medium transition-colors select-none',
                    isActive ? 'text-[#F5F5F5]' : 'text-[#737373] hover:text-[#A1A1A1]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="w-1 h-1 rounded-full bg-[#238636] shadow-[0_0_6px_#238636]" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
