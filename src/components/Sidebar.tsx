import React, { useState, useRef, useEffect } from 'react';
import { Home, BarChart2, Settings, Sun, Moon, User, LogOut, LogIn } from 'lucide-react';
import { FlowmoLogo } from './FlowmoLogo';
import type { NavTab, ThemeMode } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  userEmail: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  userEmail,
  onOpenAuth,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopMenuRef.current?.contains(target);
      const inMobile = mobileMenuRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Timer & Tasks', icon: <Home className="w-5 h-5" /> },
    { id: 'statistics', label: 'Statistics', icon: <BarChart2 className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  const userInitial = userEmail ? userEmail.charAt(0).toUpperCase() : null;

  const renderAccountMenu = (positionClass: string) => {
    if (!menuOpen) return null;
    if (userEmail) {
      return (
        <div
          className={`absolute ${positionClass} w-56 rounded-xl p-2 shadow-xl border z-50`}
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="px-3 py-2 border-b mb-1" style={{ borderColor: 'var(--border-subtle)' }}>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Signed in as
            </p>
            <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
              {userEmail}
            </p>
          </div>
          <button
            onClick={() => {
              setMenuOpen(false);
              onSignOut();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      );
    }
    return (
      <div
        className={`absolute ${positionClass} w-44 rounded-xl p-2 shadow-xl border z-50`}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
      >
        <button
          onClick={() => {
            setMenuOpen(false);
            onOpenAuth();
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
          style={{ color: 'var(--text-primary)' }}
        >
          <LogIn className="w-4 h-4" />
          Sign In
        </button>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside
        className="hidden md:flex w-[62px] shrink-0 h-screen sticky top-0 flex-col items-center justify-between py-4 border-r transition-colors"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-col items-center gap-6">
          <button
            onClick={() => onSelectTab('home')}
            className="p-1 rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
            title="Flowmo"
          >
            <FlowmoLogo size={28} />
          </button>

          <nav className="flex flex-col items-center gap-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {item.icon}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3 relative" ref={desktopMenuRef}>
          <button
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            onClick={() => {
              if (!userEmail) {
                onOpenAuth();
              } else {
                setMenuOpen((prev) => !prev);
              }
            }}
            title={userEmail ? userEmail : 'Sign In'}
            aria-label={userEmail ? 'Account menu' : 'Sign In'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all cursor-pointer border-2"
            style={{
              borderColor: userEmail ? 'var(--accent-soft)' : 'var(--border-color)',
              backgroundColor: userEmail ? 'var(--bg-surface)' : 'transparent',
              color: 'var(--text-primary)',
            }}
          >
            {userInitial ? userInitial : <User className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
          </button>

          {renderAccountMenu('left-14 bottom-1')}
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t flex items-center justify-around px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-colors"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              aria-label={item.label}
              className="w-11 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
              style={{
                backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {item.icon}
            </button>
          );
        })}

        <button
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>

        <div className="relative" ref={mobileMenuRef}>
          <button
            onClick={() => {
              if (!userEmail) {
                onOpenAuth();
              } else {
                setMenuOpen((prev) => !prev);
              }
            }}
            aria-label={userEmail ? 'Account menu' : 'Sign In'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all cursor-pointer border-2"
            style={{
              borderColor: userEmail ? 'var(--accent-soft)' : 'var(--border-color)',
              backgroundColor: userEmail ? 'var(--bg-surface)' : 'transparent',
              color: 'var(--text-primary)',
            }}
          >
            {userInitial ? userInitial : <User className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
          </button>

          {renderAccountMenu('right-0 bottom-14')}
        </div>
      </nav>
    </>
  );
};
