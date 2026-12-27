import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookLock,
  Calendar,
  Check,
  CheckSquare,
  ChevronRight,
  ImagePlus,
  MapPin,
  Settings,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { MEDIA_ASSETS } from '../../data/seedData';
import {
  Avatar,
  BottomSheet,
  PrimaryButton,
  SafeImage,
  SafeVideoThumb,
  SectionHeading,
  ToggleSwitch,
} from '../ui/Primitives';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeView: React.FC = () => {
  const {
    currentUser,
    familyName,
    familyMeta,
    members,
    memories,
    tasks,
    events,
    maintenance,
    homeConfig,
    setHomeConfig,
    navigate,
    openMemoryViewer,
    toggleTaskCompleted,
  } = useFamilyNest();

  const [configOpen, setConfigOpen] = useState(false);

  const todayISO = new Date().toISOString().slice(0, 10);
  const openTasks = useMemo(
    () => tasks.filter((t) => !t.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks]
  );
  const upcomingEvents = useMemo(
    () => [...events].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3),
    [events]
  );
  const pendingMaintenance = useMemo(
    () => maintenance.filter((m) => !m.completed).slice(0, 2),
    [maintenance]
  );

  const recentMemories = memories.slice(0, 4);
  const memberById = (id: string) => members.find((m) => m.id === id);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const mainButtons = [
    {
      label: 'Photos',
      hint: memories.length === 0 ? 'Add family photos' : `${memories.length} saved`,
      icon: ImagePlus,
      bg: 'bg-[#0a84ff]/15 dark:bg-[#0a84ff]/24',
      fg: 'text-[#0a64c2] dark:text-[#7ac0ff]',
      onClick: () => navigate('memories'),
    },
    {
      label: 'To-Do List',
      hint: openTasks.length === 0 ? 'All done' : `${openTasks.length} to do`,
      icon: CheckSquare,
      bg: 'bg-[#30b35a]/15 dark:bg-[#30d158]/24',
      fg: 'text-[#1b7a3a] dark:text-[#6ee88a]',
      onClick: () => navigate('tasks'),
    },
    {
      label: 'Calendar',
      hint: upcomingEvents.length === 0 ? 'Events & birthdays' : `${events.length} upcoming`,
      icon: Calendar,
      bg: 'bg-[#e85d4a]/15 dark:bg-[#ff6961]/24',
      fg: 'text-[#bf3928] dark:text-[#ff9992]',
      onClick: () => navigate('events'),
    },
    {
      label: 'Private Diary',
      hint: 'Locked for you',
      icon: BookLock,
      bg: 'bg-[#635bff]/15 dark:bg-[#7d7aff]/24',
      fg: 'text-[#463ec7] dark:text-[#b0acff]',
      onClick: () => navigate('diary'),
    },
    {
      label: 'Family Map',
      hint: 'See locations',
      icon: MapPin,
      bg: 'bg-[#199eb8]/15 dark:bg-[#40cbe0]/24',
      fg: 'text-[#0d6f82] dark:text-[#7ae0f0]',
      onClick: () => navigate('map'),
    },
    {
      label: 'Activity',
      hint: 'Steps & walks',
      icon: Activity,
      bg: 'bg-[#e58c19]/15 dark:bg-[#ff9f0a]/24',
      fg: 'text-[#a85e05] dark:text-[#ffc266]',
      onClick: () => navigate('activity'),
    },
  ];

  const hasScheduleItems = upcomingEvents.length > 0 || openTasks.length > 0;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Simple, Warm Greeting */}
      <div className="px-0.5">
        <div className="text-sm font-medium text-[var(--fn-text-muted)]">
          {formattedDate}
        </div>
        <h1 className="font-display text-[30px] md:text-[38px] font-bold tracking-tight text-[var(--fn-text)] leading-[1.15] mt-0.5">
          {getGreeting()}, {currentUser.firstName}
        </h1>
      </div>

      {/* One Clear Family Card */}
      <section className="relative rounded-[30px] overflow-hidden shadow-[0_14px_38px_-14px_rgba(15,23,42,0.28)] border border-white/45 dark:border-white/15 min-h-[210px] sm:min-h-[240px] flex items-end w-full">
        <SafeImage
          src={familyMeta?.coverImage || MEDIA_ASSETS.terrace}
          alt={familyName}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />

        <div className="relative z-10 w-full p-4 md:p-6">
          <div className="rounded-[24px] bg-black/38 backdrop-blur-xl border border-white/25 px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex -space-x-2 shrink-0">
                {members.slice(0, 3).map((m) => (
                  <Avatar key={m.id} member={m} size="sm" className="ring-white/90" />
                ))}
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl md:text-2xl font-bold text-white tracking-tight truncate">
                  {familyName}
                </h2>
                <div className="text-sm text-white/90 tabular-nums">
                  {members.length} {members.length === 1 ? 'person' : 'people'} in your family
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('family')}
              className="min-h-[48px] px-5 rounded-full bg-white text-[#0f172a] text-[15px] font-semibold inline-flex items-center gap-2 hover:bg-white/95 shadow-md fn-tap shrink-0"
            >
              <UserPlus className="w-5 h-5" />
              <span>Invite Family</span>
            </button>
          </div>
        </div>
      </section>

      {/* Big, Clear 2-Column Buttons (No Sideways Scrolling, Nothing Cut Off) */}
      {homeConfig.showQuickActions && (
        <section className="space-y-3">
          <SectionHeading title="What would you like to open?" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {mainButtons.map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.onClick}
                  className="fn-card fn-tap rounded-[26px] p-4 md:p-5 flex flex-col items-start gap-3 text-left min-h-[118px]"
                >
                  <div className={`w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0 ${btn.bg} ${btn.fg}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 w-full">
                    <div className="font-display text-[17px] font-bold text-[var(--fn-text)] leading-tight">
                      {btn.label}
                    </div>
                    <div className="text-sm text-[var(--fn-text-muted)] mt-1 leading-snug">
                      {btn.hint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Coming Up Today */}
      {homeConfig.showSchedule && (
        <section className="space-y-3">
          <SectionHeading
            title="Coming Up"
            action={
              <button
                type="button"
                onClick={() => navigate('events')}
                className="min-h-[40px] px-2 text-[15px] font-semibold text-[var(--fn-accent)] inline-flex items-center gap-0.5 fn-tap"
              >
                See all <ChevronRight className="w-5 h-5" />
              </button>
            }
          />

          <div className="fn-card rounded-[28px] divide-y divide-[var(--fn-border)] overflow-hidden">
            {!hasScheduleItems ? (
              <div className="p-6 text-center space-y-4">
                <div>
                  <div className="font-display text-lg font-semibold text-[var(--fn-text)]">
                    Nothing planned yet
                  </div>
                  <p className="text-[15px] text-[var(--fn-text-muted)] mt-1">
                    Add a simple reminder or an upcoming family event.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <PrimaryButton onClick={() => navigate('tasks')}>
                    <CheckSquare className="w-5 h-5" />
                    Add a Task
                  </PrimaryButton>
                  <PrimaryButton variant="secondary" onClick={() => navigate('events')}>
                    <Calendar className="w-5 h-5" />
                    Add an Event
                  </PrimaryButton>
                </div>
              </div>
            ) : (
              <>
                {upcomingEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => navigate('events')}
                    className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors min-h-[72px]"
                  >
                    <div className="w-12 h-12 rounded-[16px] bg-[#e85d4a]/15 dark:bg-[#ff6961]/24 text-[#bf3928] dark:text-[#ff9992] flex items-center justify-center shrink-0">
                      <Calendar className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-base font-semibold text-[var(--fn-text)] truncate">{ev.title}</div>
                      <div className="text-sm text-[var(--fn-text-muted)] mt-0.5 tabular-nums truncate">
                        {ev.date === todayISO ? 'Today' : ev.date} · {ev.isBirthday ? 'All day' : ev.startTime}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[var(--fn-text-muted)] shrink-0" />
                  </button>
                ))}

                {openTasks.slice(0, 3).map((task) => {
                  const assignee = memberById(task.assignedTo);
                  return (
                    <div key={task.id} className="px-5 py-4 flex items-center gap-4 min-h-[72px]">
                      <button
                        type="button"
                        onClick={() => toggleTaskCompleted(task.id)}
                        aria-label={`Mark ${task.title} done`}
                        className="w-9 h-9 rounded-full border-2 border-[var(--fn-accent)]/55 flex items-center justify-center shrink-0 hover:bg-[var(--fn-accent-soft)] fn-tap"
                      >
                        {task.completed && <Check className="w-5 h-5 text-[var(--fn-accent)]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('tasks')}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="text-base font-semibold text-[var(--fn-text)] truncate">{task.title}</div>
                        <div className="text-sm text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                          {task.dueTime ? `Due ${task.dueTime}` : task.dueDate} · {assignee?.firstName ?? 'Family'}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </section>
      )}

      {/* Latest Photos */}
      {homeConfig.showRecentMemories && (
        <section className="space-y-3">
          <SectionHeading
            title="Recent Photos"
            action={
              <button
                type="button"
                onClick={() => navigate('memories')}
                className="min-h-[40px] px-2 text-[15px] font-semibold text-[var(--fn-accent)] inline-flex items-center gap-0.5 fn-tap"
              >
                See all <ChevronRight className="w-5 h-5" />
              </button>
            }
          />

          {recentMemories.length === 0 ? (
            <button
              type="button"
              onClick={() => navigate('memories')}
              className="w-full fn-card fn-tap rounded-[28px] p-7 flex flex-col items-center justify-center text-center gap-3"
            >
              <div className="w-16 h-16 rounded-[22px] bg-[#0a84ff]/15 text-[#0a64c2] dark:text-[#7ac0ff] flex items-center justify-center">
                <ImagePlus className="w-8 h-8" />
              </div>
              <div>
                <div className="font-display text-lg font-bold text-[var(--fn-text)]">
                  Add Your First Photo
                </div>
                <div className="text-[15px] text-[var(--fn-text-muted)] mt-1">
                  Tap here to share a photo with your family.
                </div>
              </div>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {recentMemories.map((mem, idx) => {
                const uploader = memberById(mem.uploadedBy);
                return (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => openMemoryViewer(mem.id)}
                    className={`group relative rounded-[26px] overflow-hidden text-left shadow-[0_12px_28px_-14px_rgba(15,23,42,0.28)] border border-white/35 dark:border-white/12 fn-tap ${
                      idx === 0 ? 'col-span-2 aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    {mem.type === 'video' ? (
                      <SafeVideoThumb src={mem.src} alt={mem.title} className="w-full h-full" />
                    ) : (
                      <SafeImage
                        src={mem.src}
                        alt={mem.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute inset-x-3 bottom-3 rounded-[18px] bg-black/35 backdrop-blur-xl border border-white/20 px-4 py-2.5">
                      <div className="text-base font-semibold text-white truncate">{mem.title}</div>
                      <div className="text-xs text-white/90 truncate">
                        Added by {uploader?.firstName ?? 'Family'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Home Care (only shown when there are reminders) */}
      {homeConfig.showHouseholdReminders && pendingMaintenance.length > 0 && (
        <section className="space-y-3">
          <SectionHeading
            title="Home Care"
            action={
              <button
                type="button"
                onClick={() => navigate('household')}
                className="min-h-[40px] px-2 text-[15px] font-semibold text-[var(--fn-accent)] fn-tap"
              >
                Open
              </button>
            }
          />
          <div className="fn-card rounded-[28px] divide-y divide-[var(--fn-border)] overflow-hidden">
            {pendingMaintenance.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate('household')}
                className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors min-h-[70px]"
              >
                <div className="w-12 h-12 rounded-[16px] bg-[#199eb8]/15 dark:bg-[#40cbe0]/24 text-[#0d6f82] dark:text-[#7ae0f0] flex items-center justify-center shrink-0">
                  <Wrench className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-semibold text-[var(--fn-text)] truncate">{item.item}</div>
                  <div className="text-sm text-[var(--fn-text-muted)] tabular-nums mt-0.5">
                    Due {item.nextDue}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[var(--fn-text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Clearly labeled Customize button at bottom instead of mystery header icon */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={() => setConfigOpen(true)}
          className="min-h-[48px] px-5 rounded-full fn-glass-control text-[15px] font-medium text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)] inline-flex items-center gap-2 fn-tap"
        >
          <Settings className="w-4 h-4" />
          Choose What Shows on Home
        </button>
      </div>

      {/* Customize Home Sheet */}
      <BottomSheet
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="Home Screen Choices"
        subtitle="Turn off anything you don’t need."
      >
        <div className="divide-y divide-[var(--fn-border)]">
          <ToggleSwitch
            label="Main Buttons"
            description="Big buttons for Photos, To-Do List, Calendar, Diary, and Map."
            checked={homeConfig.showQuickActions}
            onChange={(v) => setHomeConfig({ showQuickActions: v })}
          />
          <ToggleSwitch
            label="Coming Up"
            description="Upcoming events and tasks to do."
            checked={homeConfig.showSchedule}
            onChange={(v) => setHomeConfig({ showSchedule: v })}
          />
          <ToggleSwitch
            label="Recent Photos"
            description="Latest photos shared by your family."
            checked={homeConfig.showRecentMemories}
            onChange={(v) => setHomeConfig({ showRecentMemories: v })}
          />
          <ToggleSwitch
            label="Home Care"
            description="Reminders for house chores and upkeep."
            checked={homeConfig.showHouseholdReminders}
            onChange={(v) => setHomeConfig({ showHouseholdReminders: v })}
          />
        </div>
        <div className="mt-6 flex justify-end">
          <PrimaryButton onClick={() => setConfigOpen(false)}>Done</PrimaryButton>
        </div>
      </BottomSheet>
    </div>
  );
};
