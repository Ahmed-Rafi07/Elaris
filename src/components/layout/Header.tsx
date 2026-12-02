import React, { useState, useEffect, useRef } from 'react';
import { Menu, Search, Plus, Bell, HelpCircle, Settings, LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useNotificationsQuery } from '@/hooks/useWorkspaceData';
import { getTodayDateString, formatFriendlyDate } from '@/lib/utils';
import { Button } from '@/ui/Button';
import { SearchModal } from './SearchModal';
import { ShortcutsHelpModal } from './ShortcutsHelpModal';
import { TaskFormModal } from '@/components/planner/TaskFormModal';
import { ElarisMark } from '@/components/ui/ElarisLogo';

export const Header: React.FC<{ onMenuToggle: () => void }> = ({ onMenuToggle }) => {
  const { user, profile, isOfflineMode, logout } = useAuth();
  const navigate = useNavigate();
  const { data: notifications = [] } = useNotificationsQuery(user?.id);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isQuickTaskOpen, setIsQuickTaskOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const todayStr = getTodayDateString(profile?.timezone);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    let lastKey = '';
    let lastKeyTime = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(activeTag)) return;

      const now = Date.now();

      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === '?' || (e.shiftKey && e.key === '?')) {
        e.preventDefault();
        setIsShortcutsOpen(true);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsQuickTaskOpen(true);
      } else if (e.key.toLowerCase() === 'g') {
        lastKey = 'g';
        lastKeyTime = now;
      } else if (lastKey === 'g' && now - lastKeyTime < 1000) {
        if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          navigate('/app/dashboard');
        } else if (e.key.toLowerCase() === 't') {
          e.preventDefault();
          navigate('/app/today');
        } else if (e.key.toLowerCase() === 'p') {
          e.preventDefault();
          navigate('/app/planner');
        } else if (e.key.toLowerCase() === 'c') {
          e.preventDefault();
          navigate('/app/coding');
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault();
          navigate('/app/study');
        } else if (e.key.toLowerCase() === 'a') {
          e.preventDefault();
          navigate('/app/analytics');
        }
        lastKey = '';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const handleLogout = async () => {
    setIsProfileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const userInitial = (profile?.display_name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <>
      <header className="h-16 px-4 lg:px-6 border-b border-[#292929] bg-[#080808]/95 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-4">
        {/* Left Section: Mobile Menu + Brand / Date */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 text-[#A1A1A1] hover:text-[#F5F5F5] rounded-lg hover:bg-[#141414] transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Compact brand mark on mobile or header context */}
          <div className="flex items-center gap-2.5">
            <div className="lg:hidden">
              <ElarisMark size={28} />
            </div>
            <div className="hidden lg:block">
              <span className="text-xs font-mono uppercase tracking-wider text-[#737373]">
                {formatFriendlyDate(todayStr)}
              </span>
            </div>
          </div>
        </div>

        {/* Center Section: Workspace Command Search Bar */}
        <div className="flex-1 max-w-md hidden md:flex items-center justify-center">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#101010] hover:bg-[#141414] border border-[#292929] hover:border-[#3A3A3A] text-[#737373] hover:text-[#A1A1A1] transition-all text-xs shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#737373]" />
              <span>Search workspace or commands...</span>
            </div>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-[#181818] border border-[#292929] rounded text-[#A1A1A1]">
              /
            </kbd>
          </button>
        </div>

        {/* Right Section: Actions + Status + Notifications + Avatar */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Quick Task Add Button */}
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsQuickTaskOpen(true)}
            className="hidden sm:inline-flex"
          >
            New Task
          </Button>

          {/* Connection Status: Discreet minimal indicator */}
          <div
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-[#101010] border border-[#292929] text-[#A1A1A1]"
            title={
              isOfflineMode
                ? 'Local Workspace (Offline storage)'
                : 'Connected to live Supabase PostgreSQL'
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isOfflineMode ? 'bg-[#737373]' : 'bg-[#238636] shadow-[0_0_6px_#238636]'
              }`}
            />
            <span className="text-xs text-[#737373]">
              {isOfflineMode ? 'Local' : 'Live'}
            </span>
          </div>

          {/* Shortcuts Help */}
          <button
            onClick={() => setIsShortcutsOpen(true)}
            className="p-2 text-[#A1A1A1] hover:text-[#F5F5F5] rounded-lg hover:bg-[#141414] transition-colors"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Notifications Bell */}
          <NavLink
            to="/app/notifications"
            className="relative p-2 text-[#A1A1A1] hover:text-[#F5F5F5] rounded-lg hover:bg-[#141414] transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#238636] shadow-[0_0_8px_#238636]" />
            )}
          </NavLink>

          {/* User Profile / Avatar Menu */}
          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-[#141414] transition-colors focus:outline-none"
              aria-label="User profile menu"
            >
              <div className="w-8 h-8 rounded-lg bg-[#181818] border border-[#292929] text-xs font-semibold text-[#F5F5F5] flex items-center justify-center hover:border-[#3A3A3A] transition-all">
                {userInitial}
              </div>
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 top-11 z-50 w-56 rounded-xl bg-[#181818] border border-[#292929] shadow-2xl p-1.5 text-xs text-[#F5F5F5] animate-scale-in">
                {/* User Info Header */}
                <div className="px-3 py-2 border-b border-[#292929] mb-1">
                  <p className="font-medium text-[#F5F5F5] truncate">
                    {profile?.display_name || 'My Workspace'}
                  </p>
                  <p className="text-[11px] text-[#737373] truncate font-mono mt-0.5">
                    {user?.email || 'authenticated'}
                  </p>
                </div>

                {/* Menu items */}
                <button
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    navigate('/app/settings');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#202020] text-[#A1A1A1] hover:text-[#F5F5F5] text-left transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Workspace Settings</span>
                </button>

                <button
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    setIsShortcutsOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#202020] text-[#A1A1A1] hover:text-[#F5F5F5] text-left transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Keyboard Shortcuts</span>
                </button>

                <div className="my-1 border-t border-[#292929]" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-500/10 text-red-400 text-left transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Modals */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <ShortcutsHelpModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
      {user && (
        <TaskFormModal
          isOpen={isQuickTaskOpen}
          onClose={() => setIsQuickTaskOpen(false)}
          defaultDate={todayStr}
          onTaskSaved={() => {
            setIsQuickTaskOpen(false);
            window.dispatchEvent(new Event('lifesync-data-changed'));
          }}
        />
      )}
    </>
  );
};
