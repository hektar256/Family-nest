import React, { useMemo, useState } from 'react';
import {
  Check,
  Droplets,
  Lock,
  Minus,
  Plus,
  Target,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { MealLog } from '../../types/familyNest';
import {
  BottomSheet,
  DemoNote,
  PrimaryButton,
  SectionHeading,
  ToggleSwitch,
} from '../ui/Primitives';

export const WeightLossView: React.FC = () => {
  const {
    weightEntries,
    weightStartKg,
    weightTargetKg,
    weeklyGoalKg,
    weightShareEnabled,
    programme,
    hydrationGlasses,
    hydrationGoal,
    meals,
    calorieGoal,
    addWeightEntry,
    setWeightGoals,
    setWeightShareEnabled,
    toggleProgrammeItem,
    setHydrationGlasses,
    addMealLog,
    deleteMealLog,
  } = useFamilyNest();

  const [weightOpen, setWeightOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [mealOpen, setMealOpen] = useState(false);

  const currentWeight = weightEntries[weightEntries.length - 1]?.weightKg ?? weightStartKg;
  const totalLost = Number((weightStartKg - currentWeight).toFixed(1));
  const remaining = Math.max(0, Number((currentWeight - weightTargetKg).toFixed(1)));
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((weightStartKg - currentWeight) / Math.max(0.1, weightStartKg - weightTargetKg)) * 100))
  );

  const [newWeight, setNewWeight] = useState(String(currentWeight));
  const [newWeightDate, setNewWeightDate] = useState(new Date().toISOString().slice(0, 10));
  const [newWeightNote, setNewWeightNote] = useState('');

  const [targetInput, setTargetInput] = useState(String(weightTargetKg));
  const [weeklyInput, setWeeklyInput] = useState(String(weeklyGoalKg));

  const [mealType, setMealType] = useState<MealLog['mealType']>('Dinner');
  const [mealDesc, setMealDesc] = useState('');
  const [mealCals, setMealCals] = useState('480');

  const todayCalories = useMemo(() => meals.reduce((sum, m) => sum + m.calories, 0), [meals]);

  // SVG chart coordinates
  const chartPoints = useMemo(() => {
    if (weightEntries.length === 0) return { path: '', points: [] as { x: number; y: number; entry: typeof weightEntries[0] }[], min: 70, max: 85 };
    const values = [...weightEntries.map((w) => w.weightKg), weightTargetKg];
    const min = Math.floor(Math.min(...values) - 1);
    const max = Math.ceil(Math.max(...values) + 1);
    const span = Math.max(1, max - min);
    const pts = weightEntries.map((entry, idx) => {
      const x = weightEntries.length === 1 ? 50 : 8 + (idx / (weightEntries.length - 1)) * 84;
      const y = 84 - ((entry.weightKg - min) / span) * 68;
      return { x, y, entry };
    });
    const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    return { path, points: pts, min, max };
  }, [weightEntries, weightTargetKg]);

  const targetY = 84 - ((weightTargetKg - chartPoints.min) / Math.max(1, chartPoints.max - chartPoints.min)) * 68;

  return (
    <div className="space-y-7 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--fn-text-muted)] mb-1">
            <Lock className="w-3.5 h-3.5" />
            {weightShareEnabled ? 'Selected summary shared with family' : 'Private personal space'}
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Weight Loss Programme
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PrimaryButton variant="secondary" onClick={() => setGoalOpen(true)}>
            <Target className="w-4 h-4" />
            Goals
          </PrimaryButton>
          <PrimaryButton onClick={() => { setNewWeight(String(currentWeight)); setWeightOpen(true); }}>
            <Plus className="w-4 h-4" />
            Record Weight
          </PrimaryButton>
        </div>
      </div>

      <DemoNote text="Your weight entries, goals, hydration, and meal diary are saved privately in your owner-only Firestore collections." />

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatCard label="Current Weight" value={`${currentWeight.toFixed(1)} kg`} sub={`Started at ${weightStartKg.toFixed(1)} kg`} />
        <StatCard label="Target Weight" value={`${weightTargetKg.toFixed(1)} kg`} sub={`${remaining.toFixed(1)} kg remaining`} />
        <StatCard label="Total Progress" value={`${totalLost >= 0 ? '-' : '+'}${Math.abs(totalLost).toFixed(1)} kg`} sub={`${progressPct}% toward target`} />
        <StatCard label="Weekly Goal" value={`-${weeklyGoalKg.toFixed(1)} kg`} sub="Steady sustainable pace" />
      </div>

      {/* Progression Chart + Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 fn-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="font-display text-base font-semibold text-[var(--fn-text)]">Weight Progression</div>
            <div className="text-xs text-[var(--fn-text-muted)] tabular-nums">Target line: {weightTargetKg.toFixed(1)} kg</div>
          </div>
          <div className="aspect-[16/7] min-h-[190px] w-full">
            <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
              {/* Target reference line */}
              <line
                x1="8"
                y1={targetY}
                x2="92"
                y2={targetY}
                stroke="var(--fn-accent)"
                strokeDasharray="2 2"
                strokeWidth="0.45"
                opacity="0.55"
              />
              <text x="92" y={targetY - 2} fontSize="3.2" fill="var(--fn-accent)" textAnchor="end">
                Target {weightTargetKg.toFixed(1)}
              </text>

              {/* Main line */}
              <path
                d={chartPoints.path}
                fill="none"
                stroke="var(--fn-accent)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {chartPoints.points.map((p) => (
                <g key={p.entry.id}>
                  <circle cx={p.x} cy={p.y} r="1.9" fill="var(--fn-surface)" stroke="var(--fn-accent)" strokeWidth="0.9" />
                  <text x={p.x} y="96" fontSize="3.1" fill="var(--fn-text-muted)" textAnchor="middle">
                    {p.entry.date.slice(5)}
                  </text>
                  <text x={p.x} y={p.y - 4.2} fontSize="3" fill="var(--fn-text-secondary)" textAnchor="middle">
                    {p.entry.weightKg.toFixed(1)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-4 fn-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-display text-base font-semibold text-[var(--fn-text)] flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[var(--fn-accent)]" />
                Hydration
              </div>
              <span className="text-xs text-[var(--fn-text-muted)] tabular-nums">
                {hydrationGlasses} / {hydrationGoal} glasses
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--fn-surface-2)] overflow-hidden">
              <div
                className="h-full bg-[var(--fn-accent)] rounded-full transition-all duration-200"
                style={{ width: `${Math.min(100, (hydrationGlasses / hydrationGoal) * 100)}%` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <PrimaryButton variant="secondary" className="flex-1 min-h-[40px]" onClick={() => setHydrationGlasses(hydrationGlasses - 1)}>
                <Minus className="w-4 h-4" />
              </PrimaryButton>
              <PrimaryButton className="flex-1 min-h-[40px]" onClick={() => setHydrationGlasses(hydrationGlasses + 1)}>
                <Plus className="w-4 h-4" /> Add Water
              </PrimaryButton>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--fn-border)]">
            <ToggleSwitch
              label="Share progress summary"
              description="Off by default. Shares weekly milestone only."
              checked={weightShareEnabled}
              onChange={setWeightShareEnabled}
            />
          </div>
        </div>
      </div>

      {/* Weekly Workout Programme */}
      <section className="space-y-4">
        <SectionHeading
          title="Weekly Workout Programme"
          subtitle="Tap to mark daily sessions completed."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {programme.map((p) => (
            <div key={p.id} className="fn-card rounded-2xl p-5 flex items-start gap-3.5">
              <button
                type="button"
                onClick={() => toggleProgrammeItem(p.id)}
                aria-label={`Mark ${p.title} complete`}
                className={`w-6 h-6 mt-0.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                  p.completed
                    ? 'bg-[var(--fn-accent)] border-[var(--fn-accent)] text-[var(--fn-accent-fg)]'
                    : 'border-[var(--fn-border-strong)] hover:border-[var(--fn-accent)]'
                }`}
              >
                {p.completed && <Check className="w-3.5 h-3.5" />}
              </button>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-display text-sm font-semibold ${p.completed ? 'line-through text-[var(--fn-text-muted)]' : 'text-[var(--fn-text)]'}`}>
                    {p.day} · {p.title}
                  </span>
                  <span className="text-xs text-[var(--fn-text-muted)] tabular-nums shrink-0">{p.durationMin} min</span>
                </div>
                <div className="text-xs text-[var(--fn-accent)]">{p.focus}</div>
                <p className="text-xs text-[var(--fn-text-secondary)] leading-relaxed pt-1">{p.instructions}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Nutrition & Food Diary */}
      <section className="space-y-4">
        <SectionHeading
          title="Nutrition & Food Diary"
          subtitle={`${todayCalories.toLocaleString()} of ${calorieGoal.toLocaleString()} kcal logged today`}
          action={
            <PrimaryButton variant="secondary" className="min-h-[38px] text-xs" onClick={() => setMealOpen(true)}>
              <Utensils className="w-3.5 h-3.5" />
              Log Meal
            </PrimaryButton>
          }
        />
        <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
          {meals.map((meal) => (
            <div key={meal.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--fn-text)] truncate">{meal.description}</div>
                <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                  {meal.mealType} · {meal.date} · {meal.calories} kcal
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteMealLog(meal.id)}
                aria-label="Delete meal"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--fn-text-muted)] hover:text-[#b33a2b]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Sheets */}
      <BottomSheet open={weightOpen} onClose={() => setWeightOpen(false)} title="Record Weight">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(newWeight);
            if (!Number.isFinite(val) || val <= 20) return;
            addWeightEntry(Number(val.toFixed(1)), newWeightDate, newWeightNote.trim() || undefined);
            setNewWeightNote('');
            setWeightOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Date</label>
              <input
                type="date"
                value={newWeightDate}
                onChange={(e) => setNewWeightDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Note (optional)</label>
            <input
              type="text"
              value={newWeightNote}
              onChange={(e) => setNewWeightNote(e.target.value)}
              placeholder="Morning check-in"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setWeightOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Save Entry</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={goalOpen} onClose={() => setGoalOpen(false)} title="Personal Fitness Goals">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setWeightGoals(Number(targetInput) || weightTargetKg, Number(weeklyInput) || weeklyGoalKg);
            setGoalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Weekly Pace (kg)</label>
              <input
                type="number"
                step="0.1"
                value={weeklyInput}
                onChange={(e) => setWeeklyInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setGoalOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Save Goals</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={mealOpen} onClose={() => setMealOpen(false)} title="Log Meal">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!mealDesc.trim()) return;
            addMealLog({
              date: new Date().toISOString().slice(0, 10),
              mealType,
              description: mealDesc.trim(),
              calories: Math.max(0, Number(mealCals) || 0),
            });
            setMealDesc('');
            setMealOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Meal</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealLog['mealType'])}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              >
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
                <option value="Snack">Snack</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Calories</label>
              <input
                type="number"
                value={mealCals}
                onChange={(e) => setMealCals(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Description</label>
            <input
              type="text"
              value={mealDesc}
              onChange={(e) => setMealDesc(e.target.value)}
              placeholder="e.g. Grilled sea bass with steamed greens"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setMealOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Add Meal</PrimaryButton>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string; sub: string }> = ({ label, value, sub }) => (
  <div className="fn-card rounded-2xl p-4 md:p-5">
    <div className="text-xs text-[var(--fn-text-muted)]">{label}</div>
    <div className="font-display text-2xl font-semibold text-[var(--fn-text)] mt-1.5 tabular-nums">{value}</div>
    <div className="text-xs text-[var(--fn-text-secondary)] mt-1">{sub}</div>
  </div>
);
