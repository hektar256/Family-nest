import React from 'react';
import {
  Activity,
  Bell,
  BookLock,
  Calendar,
  CheckSquare,
  ChevronLeft,
  Grid2x2,
  Home,
  Images,
  MapPin,
  Scale,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { PrimaryTab, RouteId } from '../../types/familyNest';
import { getThemeById } from '../../data/themes';
import { Avatar } from '../ui/Primitives';
import { OfflineIndicator } from '../ui/PWAControls';

const ROUTE_TITLES: Record<RouteId, string> = {
  home: 'Family Nest',
  memories: 'Photos',
  family: 'Family',
  activity: 'Activity',
  more: 'More',
  map: 'Family Map',
  'weight-loss': 'Weight Loss',
  tasks: 'To-Do List',
  diary: 'Private Diary',
  events: 'Calendar',
  household: 'Home Care',
  notifications: 'Alerts',
  settings: 'Settings',
};

const TAB_ITEMS: { id: PrimaryTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'memories', label: 'Photos', icon: Images },
  { id: 'family', label: 'Family', icon: Users },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'more', label: 'More', icon: Grid2x2 },
];

const SECONDARY_LINKS: { id: RouteId; label: string; icon: React.ComponentType<{ className?: string }>; private?: boolean }[] = [
  { id: 'map', label: 'Family Map', icon: MapPin },
  { id: 'tasks', label: 'To-Do List', icon: CheckSquare },
  { id: 'events', label: 'Calendar', icon: Calendar },
  { id: 'household', label: 'Home Care', icon: Wrench },
  { id: 'weight-loss', label: 'Weight Loss', icon: Scale, private: true },
  { id: 'diary', label: 'Private Diary', icon: BookLock, private: true },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeRoute,
    activeTab,
    navigate,
    goBack,
    currentUser,
    familyName,
    unreadNotificationsCount,
    themeId,
    toast,
    dismissToast,
  } = useFamilyNest();

  const isSecondary = !TAB_ITEMS.some((t) => t.id === activeRoute);
  const currentTheme = getThemeById(themeId);

  return (
    <div className="min-h-screen flex fn-ambient-bg text-[var(--fn-text)] transition-colors duration-300">
      {/* Floating iPadOS / macOS Liquid Glass Sidebar */}
      <aside className="hidden lg:flex lg:w-[264px] xl:w-[280px] lg:flex-col lg:fixed lg:top-4 lg:bottom-4 lg:left-4 fn-glass-float rounded-[30px] z-30 overflow-hidden">
        <div className="px-5 pt-6 pb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-left group focus-visible:outline-2 focus-visible:outline-[var(--fn-accent)] rounded-xl min-w-0 flex-1"
          >
            <div className="font-display text-[20px] font-bold tracking-tight text-[var(--fn-text)] whitespace-nowrap">
              Family Nest
            </div>
            <div className="text-xs text-[var(--fn-text-muted)] truncate mt-0.5">
              {familyName}
            </div>
          </button>
          <button
            type="button"
            onClick={() => navigate('notifications')}
            aria-label="Alerts"
            className="relative min-h-[42px] min-w-[42px] rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)] fn-tap shrink-0"
          >
            <Bell className="w-[19px] h-[19px]" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--fn-accent)] text-[var(--fn-accent-fg)] text-[11px] font-semibold flex items-center justify-center tabular-nums shadow-sm">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 overflow-y-auto space-y-5" aria-label="Primary navigation">
          <div className="space-y-1">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full min-h-[48px] px-3.5 rounded-2xl flex items-center gap-3 text-[15px] font-medium fn-tap ${
                    active
                      ? 'fn-glass-lens text-[var(--fn-accent)] font-semibold'
                      : 'text-[var(--fn-text-secondary)] hover:bg-white/25 dark:hover:bg-white/6 hover:text-[var(--fn-text)]'
                  }`}
                >
                  <Icon className="w-[20px] h-[20px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <div className="px-3.5 pb-1.5 text-xs font-medium text-[var(--fn-text-muted)]">
              More
            </div>
            <div className="space-y-0.5">
              {SECONDARY_LINKS.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full min-h-[44px] px-3.5 rounded-2xl flex items-center justify-between gap-3 text-[15px] fn-tap ${
                      active
                        ? 'fn-glass-lens text-[var(--fn-accent)] font-semibold'
                        : 'text-[var(--fn-text-secondary)] hover:bg-white/25 dark:hover:bg-white/6 hover:text-[var(--fn-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-[18px] h-[18px] shrink-0 opacity-85" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.private && (
                      <span className="text-xs text-[var(--fn-text-muted)] shrink-0">Private</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="p-3 border-t border-[var(--fn-border)]">
          <button
            type="button"
            onClick={() => navigate('settings')}
            className={`w-full min-h-[52px] px-3 rounded-2xl flex items-center gap-3 text-left fn-tap ${
              activeRoute === 'settings'
                ? 'fn-glass-lens text-[var(--fn-accent)]'
                : 'hover:bg-white/25 dark:hover:bg-white/6'
            }`}
          >
            <Avatar member={currentUser} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-medium text-[var(--fn-text)] truncate">{currentUser.name}</div>
              <div className="text-xs text-[var(--fn-text-muted)] truncate">{currentTheme.name}</div>
            </div>
            <Settings className="w-4 h-4 text-[var(--fn-text-muted)] shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 lg:pl-[288px] xl:pl-[304px] flex flex-col min-h-screen min-w-0">
        {/* Frosted Mobile Top Bar respecting status bar / notch safe area */}
        <header className="lg:hidden sticky top-0 z-30 fn-glass border-b pt-safe">
          <div className="h-[58px] px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {isSecondary ? (
                <button
                  type="button"
                  onClick={goBack}
                  aria-label="Go back"
                  className="min-h-[44px] px-3 rounded-full fn-glass-control flex items-center gap-1 text-[var(--fn-text)] text-sm font-medium fn-tap shrink-0"
                >
                  <ChevronLeft className="w-5 h-5 -ml-1" />
                  <span>Back</span>
                </button>
              ) : null}
              <span className="font-display text-[19px] font-bold tracking-tight text-[var(--fn-text)] truncate whitespace-nowrap">
                {ROUTE_TITLES[activeRoute]}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('notifications')}
                aria-label="Alerts"
                className="relative min-h-[44px] min-w-[44px] rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text)] fn-tap"
              >
                <Bell className="w-[20px] h-[20px]" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--fn-accent)] text-[var(--fn-accent-fg)] text-[11px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('settings')}
                aria-label="Settings and account"
                className="min-h-[44px] min-w-[44px] rounded-full fn-glass-control p-[3px] flex items-center justify-center fn-tap"
              >
                <Avatar member={currentUser} size="sm" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable page body with generous bottom clearance above floating dock */}
        <main
          key={activeRoute}
          className="flex-1 w-full max-w-[1160px] mx-auto px-4 md:px-7 lg:px-10 pt-4 md:pt-7 pb-36 lg:pb-12 animate-fade-in"
        >
          {children}
        </main>
      </div>

      {/* Clear, Easy-to-Tap Floating Bottom Tab Dock above Android/iOS navigation bar */}
      <div className="lg:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] left-3 right-3 z-40 pointer-events-none flex justify-center">
        <nav
          aria-label="Bottom navigation"
          className="pointer-events-auto w-full max-w-[460px] h-[68px] px-1.5 rounded-[34px] fn-glass-float grid grid-cols-5 items-center"
        >
          {TAB_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`relative h-[56px] mx-0.5 rounded-[28px] flex flex-col items-center justify-center gap-1 fn-tap ${
                  active
                    ? 'fn-glass-lens text-[var(--fn-accent)]'
                    : 'text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`w-[22px] h-[22px] transition-transform duration-150 ${active ? 'scale-105 stroke-[2.25]' : 'stroke-[1.85]'}`} />
                <span className={`text-[12px] leading-none tracking-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Non-intrusive offline connectivity pill */}
      <OfflineIndicator />

      {/* Non-intrusive Liquid Glass toast notification */}
      {toast && (
        <div className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 w-full max-w-sm pointer-events-none">
          <button
            type="button"
            onClick={dismissToast}
            className="pointer-events-auto w-full px-5 py-3.5 rounded-full fn-glass-sheet text-[var(--fn-text)] text-[15px] font-medium flex items-center justify-between gap-3 animate-sheet-in"
          >
            <span className="truncate">{toast.message}</span>
            <span className="text-sm text-[var(--fn-accent)] font-bold shrink-0">OK</span>
          </button>
        </div>
      )}
    </div>
  );
};
