import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck2,
  CalendarDays,
  ListTodo,
  Bot,
  Timer,
  CalendarRange,
  Lightbulb,
  Code2,
  GraduationCap,
  FolderGit2,
  Target,
  Flame,
  BarChart3,
  BookOpen,
  Bell,
  Settings,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotificationsQuery } from '@/hooks/useWorkspaceData';
import { cn } from '@/lib/utils';
import { ElarisLogo } from '@/components/ui/ElarisLogo';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  highlight?: boolean;
}

interface NavSection {
  id: string;
  title: string;
  collapsible?: boolean;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    id: 'core',
    title: 'CORE',
    collapsible: false,
    items: [
      { label: 'Dashboard', href: '/app/dashboard', icon: LayoutDashboard },
      { label: 'My Day', href: '/app/today', icon: CalendarCheck2 },
      { label: 'Planner', href: '/app/planner', icon: CalendarDays },
      { label: 'All Tasks', href: '/app/tasks', icon: ListTodo },
    ],
  },
  {
    id: 'productivity',
    title: 'PRODUCTIVITY',
    collapsible: true,
    items: [
      { label: 'AI Coach', href: '/app/ai-coach', icon: Bot, badge: 'AI', highlight: true },
      { label: 'Focus Mode', href: '/app/focus', icon: Timer },
      { label: 'Habits', href: '/app/habits', icon: Flame },
      { label: 'Projects', href: '/app/projects', icon: FolderGit2 },
      { label: 'Goals', href: '/app/goals', icon: Target },
    ],
  },
  {
    id: 'learning',
    title: 'LEARNING & GROWTH',
    collapsible: true,
    items: [
      { label: 'Study Room', href: '/app/study', icon: GraduationCap },
      { label: 'Coding', href: '/app/coding', icon: Code2 },
    ],
  },
  {
    id: 'review',
    title: 'REVIEW & INSIGHTS',
    collapsible: true,
    items: [
      { label: 'Analytics', href: '/app/analytics', icon: BarChart3 },
      { label: 'Insights', href: '/app/insights', icon: Lightbulb },
      { label: 'Weekly Review', href: '/app/weekly-review', icon: CalendarRange },
      { label: 'Journal', href: '/app/journal', icon: BookOpen },
    ],
  },
];

export const Sidebar: React.FC<{ isOpen?: boolean; onClose?: () => void }> = ({
  isOpen = true,
  onClose,
}) => {
  const { profile, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: notifications = [] } = useNotificationsQuery(user?.id);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('elaris_sidebar_collapsed');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleSection = (sectionId: string) => {
    setCollapsedSections((prev) => {
      const next = { ...prev, [sectionId]: !prev[sectionId] };
      try {
        localStorage.setItem('elaris_sidebar_collapsed', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-40 lg:hidden transition-opacity',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-40 w-64 bg-[#080808] border-r border-[#292929] flex flex-col transition-transform duration-300 ease-in-out select-none',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#292929]">
          <NavLink to="/app/dashboard" className="flex items-center group">
            <ElarisLogo size="sm" showTagline={true} />
          </NavLink>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 scrollbar-thin">
          {navSections.map((section) => {
            const isCollapsed = Boolean(collapsedSections[section.id]);
            const hasActiveChild = section.items.some((item) =>
              location.pathname.startsWith(item.href)
            );

            return (
              <div key={section.id} className="space-y-1">
                {/* Section Header */}
                <div
                  onClick={() => section.collapsible && toggleSection(section.id)}
                  className={cn(
                    'flex items-center justify-between px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider rounded-md transition-colors',
                    section.collapsible
                      ? 'cursor-pointer text-[#737373] hover:text-[#A1A1A1] hover:bg-[#101010]/50'
                      : 'text-[#737373]'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{section.title}</span>
                    {hasActiveChild && isCollapsed && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#238636]" />
                    )}
                  </div>
                  {section.collapsible && (
                    <ChevronDown
                      className={cn(
                        'w-3 h-3 text-[#737373] transition-transform duration-150',
                        isCollapsed && '-rotate-90'
                      )}
                    />
                  )}
                </div>

                {/* Section Items */}
                {(!isCollapsed || !section.collapsible) && (
                  <div className="space-y-0.5 animate-fadeIn">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.href}
                          to={item.href}
                          onClick={onClose}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-150 group relative',
                              isActive
                                ? 'bg-[#101010] text-[#F5F5F5] border border-[#292929] shadow-sm'
                                : 'text-[#A1A1A1] hover:text-[#F5F5F5] hover:bg-[#101010]/60'
                            )
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <Icon
                                className={cn(
                                  'w-4 h-4 transition-colors flex-shrink-0',
                                  isActive
                                    ? 'text-[#F5F5F5]'
                                    : item.highlight
                                    ? 'text-[#238636]'
                                    : 'text-[#737373] group-hover:text-[#F5F5F5]'
                                )}
                              />
                              <span className="flex-1 truncate">{item.label}</span>

                              {item.badge && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#238636]/15 text-[#3fb950] border border-[#238636]/30">
                                  {item.badge}
                                </span>
                              )}

                              {isActive && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#238636] shadow-[0_0_8px_#238636]" />
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Utility Shortcuts: Notifications & Settings */}
        <div className="px-3 py-2 border-t border-[#292929] bg-[#080808] space-y-0.5">
          <NavLink
            to="/app/notifications"
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors',
                isActive
                  ? 'bg-[#101010] text-[#F5F5F5] border border-[#292929]'
                  : 'text-[#A1A1A1] hover:text-[#F5F5F5] hover:bg-[#101010]/60'
              )
            }
          >
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#737373]" />
              <span>Notifications</span>
            </div>
            {unreadCount > 0 && (
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-[#238636] text-white">
                {unreadCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/app/settings"
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors',
                isActive
                  ? 'bg-[#101010] text-[#F5F5F5] border border-[#292929]'
                  : 'text-[#A1A1A1] hover:text-[#F5F5F5] hover:bg-[#101010]/60'
              )
            }
          >
            <Settings className="w-4 h-4 text-[#737373]" />
            <span>Settings</span>
          </NavLink>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-[#292929] bg-[#080808]">
          <div className="flex items-center justify-between p-2 rounded-xl bg-[#101010] border border-[#292929]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#181818] border border-[#292929] flex items-center justify-center font-semibold text-xs text-[#F5F5F5] uppercase flex-shrink-0">
                {(profile?.display_name || user?.email || 'U').charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F5F5F5] truncate">
                  {profile?.display_name || 'My Workspace'}
                </p>
                <p className="text-[11px] text-[#737373] truncate font-mono">
                  {user?.email || 'authenticated'}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-[#737373] hover:text-red-400 p-1.5 rounded-lg hover:bg-[#181818] transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
