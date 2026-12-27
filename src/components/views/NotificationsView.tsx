import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { NotificationItem } from '../../types/familyNest';
import {
  BottomSheet,
  EmptyState,
  PrimaryButton,
  SectionHeading,
  ToggleSwitch,
} from '../ui/Primitives';

export const NotificationsView: React.FC = () => {
  const {
    notifications,
    notificationPrefs,
    setNotificationPrefs,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    navigate,
  } = useFamilyNest();

  const [prefsOpen, setPrefsOpen] = useState(false);

  const grouped = useMemo(() => {
    const order: NotificationItem['group'][] = ['Today', 'Yesterday', 'Earlier'];
    return order
      .map((g) => ({ group: g, items: notifications.filter((n) => n.group === g) }))
      .filter((entry) => entry.items.length > 0);
  }, [notifications]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Notifications
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Meaningful family updates grouped by date.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <PrimaryButton variant="secondary" onClick={() => setPrefsOpen(true)}>
            <SlidersHorizontal className="w-4 h-4" />
            Preferences
          </PrimaryButton>
          {notifications.length > 0 && (
            <>
              <PrimaryButton variant="secondary" onClick={markAllNotificationsRead}>
                <CheckCheck className="w-4 h-4" />
                Mark All Read
              </PrimaryButton>
              <PrimaryButton variant="ghost" onClick={clearNotifications}>
                <Trash2 className="w-4 h-4" />
                Clear
              </PrimaryButton>
            </>
          )}
        </div>
      </div>

      {grouped.length === 0 ? (
        <EmptyState
          icon={<BellOff className="w-6 h-6" />}
          title="All quiet here"
          description="You have cleared all notifications. Meaningful family updates will appear here."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(({ group, items }) => (
            <section key={group} className="space-y-3">
              <SectionHeading title={group} />
              <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
                {items.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      navigate(n.targetRoute, n.targetId);
                    }}
                    className={`w-full p-4 flex items-start gap-3.5 text-left transition-colors hover:bg-[var(--fn-surface-2)]/60 ${
                      !n.read ? 'bg-[var(--fn-accent-soft)]/50' : ''
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      !n.read ? 'bg-[var(--fn-accent)] text-[var(--fn-accent-fg)]' : 'bg-[var(--fn-surface-2)] text-[var(--fn-text-muted)]'
                    }`}>
                      <Bell className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-medium text-[var(--fn-text)]">{n.title}</div>
                        {!n.read && <span className="text-[11px] font-medium text-[var(--fn-accent)] shrink-0">Unread</span>}
                      </div>
                      <p className="text-xs text-[var(--fn-text-secondary)] mt-0.5">{n.body}</p>
                      <div className="text-[11px] text-[var(--fn-text-muted)] mt-1 tabular-nums">
                        Tap to open {n.targetRoute}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <BottomSheet
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        title="Notification Preferences"
        subtitle="Only receive updates that matter to you."
      >
        <div className="divide-y divide-[var(--fn-border)]">
          <ToggleSwitch label="New Family Memories" checked={notificationPrefs.memories} onChange={(v) => setNotificationPrefs({ memories: v })} />
          <ToggleSwitch label="Comments & Reactions" checked={notificationPrefs.comments} onChange={(v) => setNotificationPrefs({ comments: v })} />
          <ToggleSwitch label="Assigned Tasks" checked={notificationPrefs.tasks} onChange={(v) => setNotificationPrefs({ tasks: v })} />
          <ToggleSwitch label="Family Events" checked={notificationPrefs.events} onChange={(v) => setNotificationPrefs({ events: v })} />
          <ToggleSwitch label="Upcoming Birthdays" checked={notificationPrefs.birthdays} onChange={(v) => setNotificationPrefs({ birthdays: v })} />
          <ToggleSwitch label="Maintenance Reminders" checked={notificationPrefs.maintenance} onChange={(v) => setNotificationPrefs({ maintenance: v })} />
          <ToggleSwitch label="Activity Milestones" checked={notificationPrefs.activity} onChange={(v) => setNotificationPrefs({ activity: v })} />
        </div>
      </BottomSheet>
    </div>
  );
};
