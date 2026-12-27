import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookLock,
  Cake,
  Calendar,
  Check,
  CheckSquare,
  ChevronRight,
  ImagePlus,
  Images,
  MapPin,
  SlidersHorizontal,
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
  SectionHeading,
  ToggleSwitch,
} from '../ui/Primitives';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const QUICK_ACTIONS_STYLE = [
  { key: 'memory', bg: 'bg-[#0a84ff]/15 dark:bg-[#0a84ff]/22', fg: 'text-[#0a6fd6] dark:text-[#66b2ff]' },
  { key: 'task', bg: 'bg-[#30b35a]/15 dark:bg-[#30d158]/22', fg: 'text-[#1e8a42] dark:text-[#5fe07d]' },
  { key: 'event', bg: 'bg-[#e85d4a]/15 dark:bg-[#ff6961]/22', fg: 'text-[#c94130] dark:text-[#ff8f87]' },
  { key: 'map', bg: 'bg-[#199eb8]/15 dark:bg-[#40cbe0]/22', fg: 'text-[#0f7e94] dark:text-[#6cd9eb]' },
  { key: 'activity', bg: 'bg-[#e58c19]/15 dark:bg-[#ff9f0a]/22', fg: 'text-[#b86a07] dark:text-[#ffb84d]' },
  { key: 'diary', bg: 'bg-[#635bff]/15 dark:bg-[#7d7aff]/22', fg: 'text-[#4c45d4] dark:text-[#a29eff]' },
] as const;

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
  const openTodayTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate <= todayISO),
    [tasks, todayISO]
  );
  const upcomingEvents = useMemo(
    () => [...events].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3),
    [events]
  );
  const upcomingBirthday = useMemo(
    () => events.find((e) => e.isBirthday && e.date >= todayISO),
    [events, todayISO]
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

  const steps = currentUser.activitySummary?.steps ?? 0;
  const stepsGoal = currentUser.activitySummary?.stepsGoal ?? 10000;
  const stepRatio = Math.min(1, Math.max(0, stepsGoal > 0 ? steps / stepsGoal : 0));
  const ringCircumference = 2 * Math.PI * 19;
  const ringOffset = ringCircumference * (1 - stepRatio);

  const quickActions = [
    { label: 'Memory', icon: ImagePlus, style: QUICK_ACTIONS_STYLE[0], onClick: () => navigate('memories') },
    { label: 'Task', icon: CheckSquare, style: QUICK_ACTIONS_STYLE[1], onClick: () => navigate('tasks') },
    { label: 'Event', icon: Calendar, style: QUICK_ACTIONS_STYLE[2], onClick: () => navigate('events') },
    { label: 'Map', icon: MapPin, style: QUICK_ACTIONS_STYLE[3], onClick: () => navigate('map') },
    { label: 'Activity', icon: Activity, style: QUICK_ACTIONS_STYLE[4], onClick: () => navigate('activity') },
    { label: 'Diary', icon: BookLock, style: QUICK_ACTIONS_STYLE[5], onClick: () => navigate('diary') },
  ];

  const hasScheduleItems = upcomingEvents.length > 0 || openTodayTasks.length > 0;

  return (
    <div className="space-y-6 md:space-y-7">
      {/* Clean iOS Large Title Header */}
      <div className="flex items-end justify-between gap-4 px-0.5">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--fn-text-muted)]">
            {formattedDate}
          </div>
          <h1 className="font-display text-[30px] md:text-[38px] font-bold tracking-tight text-[var(--fn-text)] leading-[1.1] mt-0.5">
            {getGreeting()}, {currentUser.firstName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setConfigOpen(true)}
          aria-label="Customize Home"
          className="min-h-[42px] min-w-[42px] rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)] fn-tap shrink-0"
        >
          <SlidersHorizontal className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Immersive Family Hero Card with floating Glass Bar */}
      <section className="relative rounded-[30px] overflow-hidden shadow-[0_16px_42px_-16px_rgba(15,23,42,0.28)] border border-white/40 dark:border-white/15 aspect-[16/10] sm:aspect-[21/9] min-h-[215px] max-h-[340px] w-full">
        <SafeImage
          src={familyMeta?.coverImage || MEDIA_ASSETS.terrace}
          alt={familyName}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/68 via-black/18 to-black/10" />

        <div className="relative z-10 h-full p-4 md:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium text-white/90 drop-shadow-sm">
              {familyMeta?.motto || 'Private family space'}
            </span>
          </div>

          {/* Floating Liquid Glass bottom strip inside hero */}
          <div className="rounded-[22px] bg-white/18 dark:bg-black/28 backdrop-blur-2xl border border-white/28 px-4 py-3.5 flex items-center justify-between gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
            <div className="min-w-0">
              <h2 className="font-display text-xl md:text-2xl font-bold text-white tracking-tight truncate">
                {familyName}
              </h2>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {members.slice(0, 5).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => navigate('family')}
                      className="focus-visible:outline-2 focus-visible:outline-white rounded-full transition-transform hover:-translate-y-0.5"
                    >
                      <Avatar member={m} size="xs" className="ring-white/85" />
                    </button>
                  ))}
                </div>
                <span className="text-xs text-white/88 tabular-nums truncate">
                  {members.length} {members.length === 1 ? 'member' : 'members'} · {memories.length} memories
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('family')}
              className="min-h-[40px] px-4 rounded-full bg-white/92 text-[#0f172a] text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-white shadow-sm fn-tap shrink-0 whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Invite</span>
            </button>
          </div>
        </div>
      </section>

      {/* Tactile Quick Actions Dock */}
      {homeConfig.showQuickActions && (
        <section className="flex items-center gap-2.5 md:gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 lg:grid lg:grid-cols-6">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.label}
                type="button"
                onClick={qa.onClick}
                className="fn-card fn-tap rounded-[24px] px-3 py-3.5 flex flex-col items-center justify-center gap-2 text-center shrink-0 w-[82px] lg:w-auto"
              >
                <div className={`w-11 h-11 rounded-[16px] flex items-center justify-center ${qa.style.bg} ${qa.style.fg}`}>
                  <Icon className="w-[20px] h-[20px]" />
                </div>
                <span className="text-xs font-medium text-[var(--fn-text)] whitespace-nowrap">
                  {qa.label}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {/* iOS Widget Strip with Real SVG Step Ring */}
      {homeConfig.showDailyOverview && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <button
            type="button"
            onClick={() => navigate('activity')}
            className="fn-card fn-tap rounded-[26px] p-4 flex items-center gap-3.5 text-left"
          >
            <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-[var(--fn-accent)]/15"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="text-[#ff9f0a] transition-all duration-500"
                />
              </svg>
              <Activity className="w-4 h-4 text-[#e58c19] dark:text-[#ffb84d] absolute" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--fn-text-muted)]">Steps</div>
              <div className="font-display text-xl md:text-2xl font-bold text-[var(--fn-text)] tabular-nums leading-tight mt-0.5">
                {steps.toLocaleString()}
              </div>
              <div className="text-[11px] text-[var(--fn-text-secondary)] tabular-nums">
                {Math.round(stepRatio * 100)}% of goal
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('tasks')}
            className="fn-card fn-tap rounded-[26px] p-4 flex items-center gap-3.5 text-left"
          >
            <div className="w-12 h-12 rounded-[18px] bg-[#30b35a]/15 dark:bg-[#30d158]/22 text-[#1e8a42] dark:text-[#5fe07d] flex items-center justify-center shrink-0">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--fn-text-muted)]">Tasks</div>
              <div className="font-display text-xl md:text-2xl font-bold text-[var(--fn-text)] tabular-nums leading-tight mt-0.5">
                {openTodayTasks.length}
              </div>
              <div className="text-[11px] text-[var(--fn-text-secondary)] truncate">
                {openTodayTasks.length === 0 ? 'All done' : 'Due today'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('memories')}
            className="fn-card fn-tap rounded-[26px] p-4 flex items-center gap-3.5 text-left"
          >
            <div className="w-12 h-12 rounded-[18px] bg-[#0a84ff]/15 dark:bg-[#0a84ff]/22 text-[#0a6fd6] dark:text-[#66b2ff] flex items-center justify-center shrink-0">
              <Images className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--fn-text-muted)]">Memories</div>
              <div className="font-display text-xl md:text-2xl font-bold text-[var(--fn-text)] tabular-nums leading-tight mt-0.5">
                {memories.length}
              </div>
              <div className="text-[11px] text-[var(--fn-text-secondary)] truncate">
                Shared gallery
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('events')}
            className="fn-card fn-tap rounded-[26px] p-4 flex items-center gap-3.5 text-left"
          >
            <div className="w-12 h-12 rounded-[18px] bg-[#e85d4a]/15 dark:bg-[#ff6961]/22 text-[#c94130] dark:text-[#ff8f87] flex items-center justify-center shrink-0">
              <Cake className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--fn-text-muted)]">Birthday</div>
              <div className="font-display text-base md:text-lg font-bold text-[var(--fn-text)] leading-tight mt-0.5 truncate">
                {upcomingBirthday ? upcomingBirthday.title.replace('’s Birthday', '') : 'None soon'}
              </div>
              <div className="text-[11px] text-[var(--fn-text-secondary)] tabular-nums truncate">
                {upcomingBirthday ? upcomingBirthday.date : 'Clear ahead'}
              </div>
            </div>
          </button>
        </section>
      )}

      {/* Main Split: Memories + Today List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {homeConfig.showRecentMemories && (
          <section className={`${homeConfig.showSchedule ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3.5`}>
            <SectionHeading
              title="Memories"
              action={
                <button
                  type="button"
                  onClick={() => navigate('memories')}
                  className="text-xs md:text-sm font-semibold text-[var(--fn-accent)] inline-flex items-center gap-0.5 whitespace-nowrap fn-tap"
                >
                  See all <ChevronRight className="w-4 h-4" />
                </button>
              }
            />

            {recentMemories.length === 0 ? (
              <button
                type="button"
                onClick={() => navigate('memories')}
                className="w-full fn-card fn-tap rounded-[28px] p-8 flex flex-col items-center justify-center text-center gap-3"
              >
                <div className="w-14 h-14 rounded-[20px] bg-[#0a84ff]/15 text-[#0a6fd6] dark:text-[#66b2ff] flex items-center justify-center">
                  <ImagePlus className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-[var(--fn-text)]">
                    Share your first memory
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] mt-1">
                    Add a photo or video to start your family gallery.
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
                      <SafeImage
                        src={mem.src}
                        alt={mem.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                      <div className="absolute inset-x-3 bottom-3 rounded-[18px] bg-black/26 backdrop-blur-xl border border-white/18 px-3.5 py-2">
                        <div className="text-sm font-semibold text-white truncate">{mem.title}</div>
                        <div className="text-[11px] text-white/82 truncate tabular-nums">
                          {uploader?.firstName ?? 'Family'} · {mem.viewers.length} viewed
                          {mem.type === 'video' ? ' · Video' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {homeConfig.showSchedule && (
          <section className={`${homeConfig.showRecentMemories ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-6`}>
            <div className="space-y-3.5">
              <SectionHeading
                title="Today"
                action={
                  <button
                    type="button"
                    onClick={() => navigate('events')}
                    className="text-xs md:text-sm font-semibold text-[var(--fn-accent)] inline-flex items-center gap-0.5 whitespace-nowrap fn-tap"
                  >
                    Calendar <ChevronRight className="w-4 h-4" />
                  </button>
                }
              />

              <div className="fn-card rounded-[26px] divide-y divide-[var(--fn-border)] overflow-hidden">
                {!hasScheduleItems ? (
                  <div className="p-6 text-center space-y-1">
                    <div className="font-display text-sm font-semibold text-[var(--fn-text)]">
                      Nothing scheduled today
                    </div>
                    <p className="text-xs text-[var(--fn-text-muted)]">
                      Tap Task or Event above to plan something together.
                    </p>
                  </div>
                ) : (
                  <>
                    {upcomingEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => navigate('events')}
                        className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors min-h-[60px]"
                      >
                        <div className="w-10 h-10 rounded-[14px] bg-[#e85d4a]/14 dark:bg-[#ff6961]/20 text-[#c94130] dark:text-[#ff8f87] flex items-center justify-center shrink-0">
                          <Calendar className="w-[18px] h-[18px]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[var(--fn-text)] truncate">{ev.title}</div>
                          <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums truncate">
                            {ev.date === todayISO ? 'Today' : ev.date} · {ev.isBirthday ? 'All day' : ev.startTime}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--fn-text-muted)] shrink-0" />
                      </button>
                    ))}

                    {openTodayTasks.slice(0, 3).map((task) => {
                      const assignee = memberById(task.assignedTo);
                      return (
                        <div key={task.id} className="px-4 py-3.5 flex items-center gap-3.5 min-h-[60px]">
                          <button
                            type="button"
                            onClick={() => toggleTaskCompleted(task.id)}
                            aria-label={`Mark ${task.title} complete`}
                            className="w-7 h-7 rounded-full border-2 border-[var(--fn-accent)]/45 flex items-center justify-center shrink-0 hover:bg-[var(--fn-accent-soft)] fn-tap"
                          >
                            {task.completed && <Check className="w-3.5 h-3.5 text-[var(--fn-accent)]" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('tasks')}
                            className="flex-1 min-w-0 text-left"
                          >
                            <div className="text-sm font-semibold text-[var(--fn-text)] truncate">{task.title}</div>
                            <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                              {task.dueTime ? `Due ${task.dueTime}` : task.dueDate} · {assignee?.firstName ?? 'Family'}
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>

            {homeConfig.showHouseholdReminders && pendingMaintenance.length > 0 && (
              <div className="space-y-3">
                <SectionHeading
                  title="Home Care"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate('household')}
                      className="text-xs md:text-sm font-semibold text-[var(--fn-accent)] whitespace-nowrap fn-tap"
                    >
                      Manage
                    </button>
                  }
                />
                <div className="fn-card rounded-[26px] divide-y divide-[var(--fn-border)] overflow-hidden">
                  {pendingMaintenance.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate('household')}
                      className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors min-h-[60px]"
                    >
                      <div className="w-10 h-10 rounded-[14px] bg-[#199eb8]/14 dark:bg-[#40cbe0]/20 text-[#0f7e94] dark:text-[#6cd9eb] flex items-center justify-center shrink-0">
                        <Wrench className="w-[18px] h-[18px]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[var(--fn-text)] truncate">{item.item}</div>
                        <div className="text-xs text-[var(--fn-text-muted)] tabular-nums mt-0.5">
                          {item.category} · Due {item.nextDue}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--fn-text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Customize Home Sheet */}
      <BottomSheet
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="Customize Home"
        subtitle="Show only what matters most to your family."
      >
        <div className="divide-y divide-[var(--fn-border)]">
          <ToggleSwitch
            label="Quick Actions"
            description="One-tap shortcuts below your family card."
            checked={homeConfig.showQuickActions}
            onChange={(v) => setHomeConfig({ showQuickActions: v })}
          />
          <ToggleSwitch
            label="Daily Widgets"
            description="Steps ring, tasks, memories, and birthday."
            checked={homeConfig.showDailyOverview}
            onChange={(v) => setHomeConfig({ showDailyOverview: v })}
          />
          <ToggleSwitch
            label="Recent Memories"
            description="Latest photos and videos from your family."
            checked={homeConfig.showRecentMemories}
            onChange={(v) => setHomeConfig({ showRecentMemories: v })}
          />
          <ToggleSwitch
            label="Today’s Schedule"
            description="Upcoming events and open tasks."
            checked={homeConfig.showSchedule}
            onChange={(v) => setHomeConfig({ showSchedule: v })}
          />
          <ToggleSwitch
            label="Home Care"
            description="Upcoming household maintenance reminders."
            checked={homeConfig.showHouseholdReminders}
            onChange={(v) => setHomeConfig({ showHouseholdReminders: v })}
          />
        </div>
        <div className="mt-5 flex justify-end">
          <PrimaryButton onClick={() => setConfigOpen(false)}>Done</PrimaryButton>
        </div>
      </BottomSheet>
    </div>
  );
};
