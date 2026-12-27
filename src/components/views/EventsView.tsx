import React, { useMemo, useState } from 'react';
import {
  Cake,
  Calendar,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { CalendarEvent, RsvpStatus } from '../../types/familyNest';
import {
  Avatar,
  BottomSheet,
  ConfirmDialog,
  EmptyState,
  PrimaryButton,
  SegmentedControl,
} from '../ui/Primitives';

type CalendarTab = 'upcoming' | 'month' | 'week' | 'birthdays';

export const EventsView: React.FC = () => {
  const {
    events,
    members,
    currentUser,
    addEvent,
    deleteEvent,
    setEventRsvp,
    showToast,
  } = useFamilyNest();

  const [tab, setTab] = useState<CalendarTab>('upcoming');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('20:00');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [repeat, setRepeat] = useState<'none' | 'weekly' | 'monthly' | 'yearly'>('none');

  const sortedEvents = useMemo(() => [...events].sort((a, b) => a.date.localeCompare(b.date)), [events]);
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;

  // Current month calendar cells
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = new Date(year, month, 1).getDay();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(now);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return {
        iso: d.toISOString().slice(0, 10),
        dayName: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d),
        dayNum: d.getDate(),
      };
    });
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Enter an event name', 'error');
      return;
    }
    addEvent({
      title: title.trim(),
      date,
      startTime,
      endTime,
      location: location.trim() || 'Family Home',
      description: description.trim(),
      participants: members.map((m) => m.id),
      reminder: '1 hour before',
      repeat,
    });
    setTitle('');
    setLocation('');
    setDescription('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Events & Birthdays
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Shared family calendar, gatherings, and upcoming birthdays.
          </p>
        </div>
        <PrimaryButton onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Event
        </PrimaryButton>
      </div>

      <SegmentedControl<CalendarTab>
        value={tab}
        onChange={setTab}
        options={[
          { id: 'upcoming', label: 'Upcoming', count: sortedEvents.length },
          { id: 'month', label: 'Month' },
          { id: 'week', label: 'Week' },
          { id: 'birthdays', label: 'Birthdays', count: members.length },
        ]}
      />

      {tab === 'month' ? (
        <div className="fn-card rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="font-display text-base font-semibold text-[var(--fn-text)]">{monthLabel}</div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--fn-text-muted)] font-medium">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: startWeekday }).map((_, i) => <div key={`empty-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, idx) => {
              const day = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEvents = events.filter((e) => e.date === iso);
              const isToday = iso === new Date().toISOString().slice(0, 10);
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    if (dayEvents[0]) setSelectedEventId(dayEvents[0].id);
                  }}
                  className={`min-h-[58px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                    isToday
                      ? 'border-[var(--fn-accent)] bg-[var(--fn-accent-soft)]'
                      : 'border-[var(--fn-border)] hover:bg-[var(--fn-surface-2)]/60'
                  }`}
                >
                  <span className={`text-xs font-medium tabular-nums ${isToday ? 'text-[var(--fn-accent)]' : 'text-[var(--fn-text)]'}`}>
                    {day}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="text-[9px] text-[var(--fn-accent)] font-medium truncate">
                      {dayEvents[0].title}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : tab === 'week' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((wd) => {
            const list = events.filter((e) => e.date === wd.iso);
            return (
              <div key={wd.iso} className="fn-card rounded-2xl p-4 space-y-2.5 min-h-[140px]">
                <div className="flex items-baseline justify-between border-b border-[var(--fn-border)] pb-2">
                  <span className="text-xs text-[var(--fn-text-muted)]">{wd.dayName}</span>
                  <span className="font-display text-base font-semibold tabular-nums">{wd.dayNum}</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-[var(--fn-text-muted)]">Open</p>
                ) : (
                  list.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className="w-full text-left p-2 rounded-xl bg-[var(--fn-accent-soft)] text-[var(--fn-text)] text-xs font-medium"
                    >
                      <div className="truncate">{ev.title}</div>
                      <div className="text-[10px] text-[var(--fn-text-muted)] tabular-nums mt-0.5">{ev.startTime}</div>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : tab === 'birthdays' ? (
        <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
          {members.map((m) => {
            const birthYear = Number(m.birthday.slice(0, 4));
            const age = new Date().getFullYear() - birthYear;
            return (
              <div key={m.id} className="p-4 flex items-center gap-4">
                <Avatar member={m} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[var(--fn-text)] truncate">{m.name}</div>
                  <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                    {m.birthday} · Turning {age} · {m.relationship}
                  </div>
                </div>
                <Cake className="w-4 h-4 text-[var(--fn-accent)] shrink-0" />
              </div>
            );
          })}
        </div>
      ) : sortedEvents.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title="No upcoming events"
          description="Add dinners, trips, school dates, or celebrations to the shared calendar."
          action={<PrimaryButton onClick={() => setCreateOpen(true)}>Add Event</PrimaryButton>}
        />
      ) : (
        <div className="space-y-3">
          {sortedEvents.map((ev) => {
            const myRsvp = ev.rsvpByMember[currentUser.id] ?? 'pending';
            const goingCount = Object.values(ev.rsvpByMember).filter((s) => s === 'going').length;
            return (
              <div key={ev.id} className="fn-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button type="button" onClick={() => setSelectedEventId(ev.id)} className="text-left min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    {ev.isBirthday && <Cake className="w-4 h-4 text-[var(--fn-accent)] shrink-0" />}
                    <span className="font-display text-base font-semibold text-[var(--fn-text)] truncate">{ev.title}</span>
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] tabular-nums">
                    {ev.date} · {ev.isBirthday ? 'All day' : `${ev.startTime}–${ev.endTime}`} · {ev.location} · {goingCount} going
                  </div>
                  {ev.description && (
                    <p className="text-xs text-[var(--fn-text-secondary)] pt-0.5 line-clamp-1">{ev.description}</p>
                  )}
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(['going', 'maybe', 'declined'] as RsvpStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setEventRsvp(ev.id, status)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize transition-colors ${
                        myRsvp === status
                          ? 'bg-[var(--fn-accent)] text-[var(--fn-accent-fg)]'
                          : 'bg-[var(--fn-surface-2)] text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event Details Sheet */}
      <BottomSheet
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEventId(null)}
        title={selectedEvent?.title ?? ''}
        subtitle={selectedEvent ? `${selectedEvent.date} · ${selectedEvent.isBirthday ? 'All day' : `${selectedEvent.startTime}–${selectedEvent.endTime}`}` : undefined}
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-[var(--fn-text-secondary)]">
              <MapPin className="w-4 h-4 text-[var(--fn-accent)]" />
              {selectedEvent.location}
            </div>
            {selectedEvent.description && (
              <p className="text-sm text-[var(--fn-text-secondary)] leading-relaxed">{selectedEvent.description}</p>
            )}
            <div className="text-xs text-[var(--fn-text-muted)] tabular-nums">
              Reminder: {selectedEvent.reminder} · Repeat: {selectedEvent.repeat}
            </div>
            <div className="pt-3 border-t border-[var(--fn-border)] space-y-2">
              <div className="text-xs font-medium text-[var(--fn-text-muted)]">Responses</div>
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <Avatar member={m} size="xs" />
                    <span>{m.name}</span>
                  </div>
                  <span className="text-xs text-[var(--fn-text-muted)] capitalize">
                    {selectedEvent.rsvpByMember[m.id] ?? 'pending'}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between pt-3 border-t border-[var(--fn-border)]">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedEvent)}
                className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#b33a2b] hover:bg-[#b33a2b]/10 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Delete Event
              </button>
              <PrimaryButton onClick={() => setSelectedEventId(null)}>Done</PrimaryButton>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Create Event Sheet */}
      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Create Family Event">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Event Name</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunday Brunch"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full min-h-[44px] px-2.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Start</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full min-h-[44px] px-2.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">End</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full min-h-[44px] px-2.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-xs tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Location</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Home Terrace" className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Repeat</label>
              <select value={repeat} onChange={(e) => setRepeat(e.target.value as 'none' | 'weekly' | 'monthly' | 'yearly')} className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm">
                <option value="none">None</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Add Event</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        description="This removes the event from the shared family calendar."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteEvent(deleteTarget.id);
            setSelectedEventId(null);
          }
        }}
      />
    </div>
  );
};
