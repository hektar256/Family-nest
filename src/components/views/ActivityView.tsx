import React, { useMemo, useState } from 'react';
import {
  Bike,
  Dumbbell,
  Footprints,
  Lock,
  Plus,
  Scale,
  Timer,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { WorkoutType } from '../../types/familyNest';
import {
  Avatar,
  BottomSheet,
  DemoNote,
  EmptyState,
  PrimaryButton,
  SectionHeading,
} from '../ui/Primitives';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WORKOUT_TYPES: WorkoutType[] = ['Walking', 'Running', 'Cycling', 'Gym', 'Swimming', 'Other'];

export const ActivityView: React.FC = () => {
  const { members, currentUser, workouts, addWorkout, navigate, showToast } = useFamilyNest();
  const [selectedMemberId, setSelectedMemberId] = useState(currentUser.id);
  const [logOpen, setLogOpen] = useState(false);

  const [wType, setWType] = useState<WorkoutType>('Walking');
  const [wTitle, setWTitle] = useState('Evening Coastal Walk');
  const [wDuration, setWDuration] = useState('35');
  const [wDistance, setWDistance] = useState('3.2');
  const [wCalories, setWCalories] = useState('210');

  const selectedMember = members.find((m) => m.id === selectedMemberId) ?? currentUser;
  const canView = selectedMember.isCurrentUser || selectedMember.permissions.activitySharing;
  const summary = selectedMember.activitySummary;

  const memberWorkouts = useMemo(
    () => workouts.filter((w) => w.memberId === selectedMember.id),
    [workouts, selectedMember.id]
  );

  const handleLogWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const durationMin = Math.max(1, Number(wDuration) || 30);
    addWorkout({
      type: wType,
      title: wTitle.trim() || `${wType} Session`,
      date: new Date().toISOString().slice(0, 10),
      durationMin,
      distanceKm: wDistance ? Number(wDistance) : undefined,
      calories: wCalories ? Number(wCalories) : undefined,
    });
    setLogOpen(false);
    setWTitle('Evening Coastal Walk');
  };

  const maxStep = Math.max(...(summary?.weeklySteps ?? [10000]), 10000);

  return (
    <div className="space-y-7 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Activity
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Daily movement, workouts, and shared family wellness summaries.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PrimaryButton variant="secondary" onClick={() => navigate('weight-loss')}>
            <Scale className="w-4 h-4" />
            Weight Loss
          </PrimaryButton>
          <PrimaryButton onClick={() => setLogOpen(true)}>
            <Plus className="w-4 h-4" />
            Log Workout
          </PrimaryButton>
        </div>
      </div>

      {/* Member selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {members.map((m) => {
          const active = m.id === selectedMember.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMemberId(m.id)}
              className={`min-h-[44px] pl-1.5 pr-4 py-1.5 rounded-full flex items-center gap-2.5 text-sm font-medium shrink-0 fn-tap ${
                active
                  ? 'fn-glass-lens border border-[var(--fn-accent)]/50 text-[var(--fn-text)] font-semibold'
                  : 'fn-glass-control text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)]'
              }`}
            >
              <Avatar member={m} size="xs" />
              <span className="whitespace-nowrap">{m.firstName}</span>
            </button>
          );
        })}
      </div>

      <DemoNote text="Log workouts below to update your live daily rings and weekly activity summary stored in Firestore." />

      {!canView ? (
        <EmptyState
          icon={<Lock className="w-6 h-6" />}
          title={`${selectedMember.firstName}’s activity is private`}
          description="Activity sharing is currently disabled for this member. Wellness measurements are never displayed without explicit permission."
        />
      ) : !summary ? (
        <EmptyState
          icon={<Footprints className="w-6 h-6" />}
          title="No activity logged yet"
          description="Log your first walk, run, ride, or gym session to start building your live activity rings."
          action={<PrimaryButton onClick={() => setLogOpen(true)}>Log Workout</PrimaryButton>}
        />
      ) : (
        <>
          {/* Rings + Key Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 fn-card rounded-3xl p-6 flex items-center justify-between gap-6">
              <div className="relative w-36 h-36 shrink-0">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <ActivityRing radius={50} progress={summary.steps / summary.stepsGoal} color="var(--fn-accent)" />
                  <ActivityRing radius={38} progress={summary.activeMinutes / summary.activeGoal} color="#4d7a64" />
                  <ActivityRing radius={26} progress={summary.calories / summary.caloriesGoal} color="#9c6c4e" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-sm font-semibold tabular-nums">
                    {Math.round((summary.steps / summary.stepsGoal) * 100)}%
                  </span>
                  <span className="text-[10px] text-[var(--fn-text-muted)]">Goal</span>
                </div>
              </div>

              <div className="flex-1 space-y-3 min-w-0">
                <div>
                  <div className="text-xs text-[var(--fn-text-muted)]">Steps</div>
                  <div className="font-display text-xl font-semibold tabular-nums text-[var(--fn-accent)]">
                    {summary.steps.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--fn-text-muted)]">Active Time</div>
                  <div className="font-display text-xl font-semibold tabular-nums text-[#4d7a64] dark:text-[#86b89e]">
                    {summary.activeMinutes} min
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--fn-text-muted)]">Energy</div>
                  <div className="font-display text-xl font-semibold tabular-nums text-[#9c6c4e] dark:text-[#d49e7c]">
                    {summary.calories} kcal
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 fn-card rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-display text-base font-semibold text-[var(--fn-text)]">
                    Weekly Steps Trend
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                    Distance today: {summary.distanceKm} km · Goal {summary.stepsGoal.toLocaleString()} steps/day
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Device health sync available on native iOS/Android builds', 'default')}
                  className="text-xs font-medium text-[var(--fn-accent)] hover:underline whitespace-nowrap"
                >
                  Sync Health
                </button>
              </div>

              <div className="grid grid-cols-7 gap-2 md:gap-4 items-end h-36 pt-2">
                {summary.weeklySteps.map((val, idx) => {
                  const heightPct = Math.max(12, Math.round((val / maxStep) * 100));
                  const isToday = idx === summary.weeklySteps.length - 1;
                  return (
                    <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[10px] text-[var(--fn-text-muted)] tabular-nums">
                        {(val / 1000).toFixed(1)}k
                      </span>
                      <div className="w-full max-w-[34px] flex-1 bg-[var(--fn-surface-2)] rounded-xl flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-xl transition-all duration-300"
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: isToday ? 'var(--fn-accent)' : 'var(--fn-border-strong)',
                          }}
                        />
                      </div>
                      <span className={`text-xs font-medium ${isToday ? 'text-[var(--fn-accent)]' : 'text-[var(--fn-text-muted)]'}`}>
                        {DAYS[idx]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Workouts List */}
          <section className="space-y-4">
            <SectionHeading
              title="Workout Sessions"
              subtitle={`Recorded sessions for ${selectedMember.firstName}`}
            />
            {memberWorkouts.length === 0 ? (
              <EmptyState
                icon={<Footprints className="w-6 h-6" />}
                title="No workouts logged yet"
                description="Log a walk, run, ride, or gym session to track weekly momentum."
                action={<PrimaryButton onClick={() => setLogOpen(true)}>Log Workout</PrimaryButton>}
              />
            ) : (
              <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
                {memberWorkouts.map((w) => (
                  <div key={w.id} className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[var(--fn-accent-soft)] text-[var(--fn-accent)] flex items-center justify-center shrink-0">
                      {w.type === 'Cycling' ? (
                        <Bike className="w-5 h-5" />
                      ) : w.type === 'Gym' ? (
                        <Dumbbell className="w-5 h-5" />
                      ) : w.type === 'Walking' || w.type === 'Running' ? (
                        <Footprints className="w-5 h-5" />
                      ) : (
                        <Timer className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[var(--fn-text)] truncate">{w.title}</div>
                      <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums truncate">
                        {w.type} · {w.date} · {w.durationMin} min
                        {w.distanceKm ? ` · ${w.distanceKm} km` : ''}
                        {w.calories ? ` · ${w.calories} kcal` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Log Workout Sheet */}
      <BottomSheet
        open={logOpen}
        onClose={() => setLogOpen(false)}
        title="Log Workout"
        subtitle="Saved privately to your activity log in Firestore."
      >
        <form onSubmit={handleLogWorkout} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Activity Type</label>
            <select
              value={wType}
              onChange={(e) => setWType(e.target.value as WorkoutType)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
            >
              {WORKOUT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Title</label>
            <input
              type="text"
              value={wTitle}
              onChange={(e) => setWTitle(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Minutes</label>
              <input
                type="number"
                value={wDuration}
                onChange={(e) => setWDuration(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Distance km</label>
              <input
                type="number"
                step="0.1"
                value={wDistance}
                onChange={(e) => setWDistance(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Calories</label>
              <input
                type="number"
                value={wCalories}
                onChange={(e) => setWCalories(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] tabular-nums"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <PrimaryButton variant="secondary" onClick={() => setLogOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Save Workout</PrimaryButton>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};

const ActivityRing: React.FC<{ radius: number; progress: number; color: string }> = ({
  radius,
  progress,
  color,
}) => {
  const c = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0.03, progress));
  return (
    <>
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="var(--fn-border-strong)"
        strokeWidth="8"
        opacity="0.35"
      />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped)}
        className="transition-all duration-500"
      />
    </>
  );
};
