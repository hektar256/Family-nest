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
import { DownloadZipButton } from '../ui/DownloadZipButton';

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
      description: 'See where family members are',
      icon: MapPin,
      tintBg: 'bg-[#199eb8]/16 dark:bg-[#40cbe0]/24',
      tintFg: 'text-[#0d6f82] dark:text-[#7ae0f0]',
    },
    {
      id: 'tasks',
      title: 'To-Do List',
      description: 'Shared chores and shopping list',
      icon: CheckSquare,
      tintBg: 'bg-[#30b35a]/16 dark:bg-[#30d158]/24',
      tintFg: 'text-[#1b7a3a] dark:text-[#6ee88a]',
      meta: `${tasks.filter((t) => !t.completed).length} to do`,
    },
    {
      id: 'events',
      title: 'Calendar & Birthdays',
      description: 'Upcoming family dates and parties',
      icon: Calendar,
      tintBg: 'bg-[#e85d4a]/16 dark:bg-[#ff6961]/24',
      tintFg: 'text-[#bf3928] dark:text-[#ff9992]',
      meta: events.length > 0 ? `${events.length}` : undefined,
    },
    {
      id: 'household',
      title: 'Home Care',
      description: 'House upkeep and warranties',
      icon: Wrench,
      tintBg: 'bg-[#e58c19]/16 dark:bg-[#ff9f0a]/24',
      tintFg: 'text-[#a85e05] dark:text-[#ffc266]',
      meta: maintenance.filter((m) => !m.completed).length > 0
        ? `${maintenance.filter((m) => !m.completed).length} due`
        : undefined,
    },
  ];

  const privateModules: ModuleTile[] = [
    {
      id: 'diary',
      title: 'Private Diary',
      description: 'Your personal notes, locked with a PIN',
      icon: BookLock,
      tintBg: 'bg-[#635bff]/16 dark:bg-[#7d7aff]/24',
      tintFg: 'text-[#463ec7] dark:text-[#b0acff]',
      meta: diaryEntries.length > 0 ? `${diaryEntries.length}` : undefined,
    },
    {
      id: 'weight-loss',
      title: 'Weight & Water',
      description: 'Personal health goals and meals',
      icon: Scale,
      tintBg: 'bg-[#d9468f]/15 dark:bg-[#ff64a6]/24',
      tintFg: 'text-[#a32463] dark:text-[#ff99c6]',
      meta: 'Private',
    },
  ];

  const systemModules: ModuleTile[] = [
    {
      id: 'notifications',
      title: 'Alerts',
      description: 'Recent updates from your family',
      icon: Bell,
      tintBg: 'bg-[#0a84ff]/16 dark:bg-[#0a84ff]/24',
      tintFg: 'text-[#0a64c2] dark:text-[#7ac0ff]',
      meta: unreadNotificationsCount > 0 ? `${unreadNotificationsCount} new` : undefined,
    },
    {
      id: 'settings',
      title: 'Settings & Colors',
      description: 'Change app colors, lock, or sign out',
      icon: Settings,
      tintBg: 'bg-slate-500/15 dark:bg-slate-300/18',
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
              className="w-full px-4 py-4 md:px-5 flex items-center gap-4 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors min-h-[76px]"
            >
              <div className={`w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0 ${item.tintBg} ${item.tintFg}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[17px] font-bold text-[var(--fn-text)] truncate">
                  {item.title}
                </div>
                <p className="text-sm text-[var(--fn-text-muted)] mt-0.5 leading-snug">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {item.meta && (
                  <span className="text-sm font-medium text-[var(--fn-text-muted)] tabular-nums">
                    {item.meta}
                  </span>
                )}
                <ChevronRight className="w-5 h-5 text-[var(--fn-text-muted)]" />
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
          <p className="text-[15px] text-[var(--fn-text-muted)] mt-1">
            Tap any item below to open it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DownloadZipButton />
          <PWAInstallButton />
        </div>
      </div>

      {renderGroup('For the Family', sharedModules)}
      {renderGroup('Just for You', privateModules)}
      {renderGroup('App', systemModules)}
    </div>
  );
};
