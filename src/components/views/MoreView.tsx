import React from 'react';
import {
  Bell,
  BookLock,
  Calendar,
  CheckSquare,
  ChevronRight,
  MapPin,
  Scale,
  Settings,
  Wrench,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { RouteId } from '../../types/familyNest';
import { SectionHeading } from '../ui/Primitives';
import { PWAInstallButton } from '../ui/PWAControls';

interface ModuleTile {
  id: RouteId;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tintBg: string;
  tintFg: string;
  meta?: string;
}

export const MoreView: React.FC = () => {
  const { navigate, tasks, events, unreadNotificationsCount, maintenance, diaryEntries } = useFamilyNest();

  const sharedModules: ModuleTile[] = [
    {
      id: 'map',
      title: 'Family Map',
      description: 'Live opt-in locations',
      icon: MapPin,
      tintBg: 'bg-[#199eb8]/16 dark:bg-[#40cbe0]/22',
      tintFg: 'text-[#0f7e94] dark:text-[#6cd9eb]',
      meta: 'Live GPS',
    },
    {
      id: 'tasks',
      title: 'Tasks & Reminders',
      description: 'Shared chores and shopping',
      icon: CheckSquare,
      tintBg: 'bg-[#30b35a]/16 dark:bg-[#30d158]/22',
      tintFg: 'text-[#1e8a42] dark:text-[#5fe07d]',
      meta: `${tasks.filter((t) => !t.completed).length} open`,
    },
    {
      id: 'events',
      title: 'Events & Birthdays',
      description: 'Calendar, gatherings, and RSVP',
      icon: Calendar,
      tintBg: 'bg-[#e85d4a]/16 dark:bg-[#ff6961]/22',
      tintFg: 'text-[#c94130] dark:text-[#ff8f87]',
      meta: `${events.length}`,
    },
    {
      id: 'household',
      title: 'Home Management',
      description: 'Maintenance and warranties',
      icon: Wrench,
      tintBg: 'bg-[#e58c19]/16 dark:bg-[#ff9f0a]/22',
      tintFg: 'text-[#b86a07] dark:text-[#ffb84d]',
      meta: `${maintenance.filter((m) => !m.completed).length} due`,
    },
  ];

  const privateModules: ModuleTile[] = [
    {
      id: 'diary',
      title: 'Private Diary',
      description: 'Personal notes, only for you',
      icon: BookLock,
      tintBg: 'bg-[#635bff]/16 dark:bg-[#7d7aff]/22',
      tintFg: 'text-[#4c45d4] dark:text-[#a29eff]',
      meta: `${diaryEntries.length}`,
    },
    {
      id: 'weight-loss',
      title: 'Weight Loss',
      description: 'Goals, meals, and hydration',
      icon: Scale,
      tintBg: 'bg-[#d9468f]/15 dark:bg-[#ff64a6]/22',
      tintFg: 'text-[#b52c70] dark:text-[#ff92c0]',
      meta: 'Private',
    },
  ];

  const systemModules: ModuleTile[] = [
    {
      id: 'notifications',
      title: 'Notifications',
      description: 'Activity alerts and reminders',
      icon: Bell,
      tintBg: 'bg-[#0a84ff]/16 dark:bg-[#0a84ff]/22',
      tintFg: 'text-[#0a6fd6] dark:text-[#66b2ff]',
      meta: unreadNotificationsCount > 0 ? `${unreadNotificationsCount}` : 'All read',
    },
    {
      id: 'settings',
      title: 'Themes & Settings',
      description: '10 themes, appearance, and account',
      icon: Settings,
      tintBg: 'bg-slate-500/15 dark:bg-slate-300/16',
      tintFg: 'text-slate-700 dark:text-slate-200',
    },
  ];

  const renderGroup = (title: string, items: ModuleTile[]) => (
    <section className="space-y-2.5">
      <SectionHeading title={title} />
      <div className="fn-card rounded-[28px] divide-y divide-[var(--fn-border)] overflow-hidden">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className="w-full px-4 py-3.5 md:px-5 md:py-4 flex items-center gap-4 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors min-h-[66px]"
            >
              <div className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${item.tintBg} ${item.tintFg}`}>
                <Icon className="w-[20px] h-[20px]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[15px] font-semibold text-[var(--fn-text)] truncate">
                  {item.title}
                </div>
                <p className="text-xs text-[var(--fn-text-muted)] mt-0.5 truncate">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {item.meta && (
                  <span className="text-xs text-[var(--fn-text-muted)] tabular-nums">
                    {item.meta}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[var(--fn-text-muted)]" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="space-y-6 md:space-y-7">
      <div className="px-0.5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] md:text-[36px] font-bold tracking-tight text-[var(--fn-text)] leading-[1.1]">
            More
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Tools, private spaces, and themes.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {renderGroup('Family', sharedModules)}
      {renderGroup('Private', privateModules)}
      {renderGroup('App', systemModules)}
    </div>
  );
};
