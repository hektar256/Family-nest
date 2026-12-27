import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronRight,
  Plus,
  Trash2,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { TaskCategory, TaskItem, TaskPriority } from '../../types/familyNest';
import {
  Avatar,
  BottomSheet,
  ConfirmDialog,
  EmptyState,
  PrimaryButton,
  SegmentedControl,
} from '../ui/Primitives';

type TaskFilter = 'today' | 'upcoming' | 'overdue' | 'completed' | 'personal' | 'shared';
const CATEGORIES: TaskCategory[] = ['Household', 'Shopping', 'Maintenance', 'Personal', 'Family', 'Finance', 'Other'];

export const TasksView: React.FC = () => {
  const {
    tasks,
    members,
    currentUser,
    addTask,
    updateTask,
    toggleTaskCompleted,
    toggleSubtask,
    addSubtask,
    deleteTask,
    showToast,
  } = useFamilyNest();

  const [filter, setFilter] = useState<TaskFilter>('today');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
  const [newSubtaskText, setNewSubtaskText] = useState('');

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueTime, setDueTime] = useState('17:00');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>('Household');
  const [scope, setScope] = useState<'shared' | 'personal'>('shared');
  const [assignedTo, setAssignedTo] = useState(currentUser.id);
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none');

  const todayISO = new Date().toISOString().slice(0, 10);
  const memberById = (id: string) => members.find((m) => m.id === id);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      switch (filter) {
        case 'today':
          return !t.completed && t.dueDate === todayISO;
        case 'upcoming':
          return !t.completed && t.dueDate > todayISO;
        case 'overdue':
          return !t.completed && t.dueDate < todayISO;
        case 'completed':
          return t.completed;
        case 'personal':
          return t.scope === 'personal';
        case 'shared':
          return t.scope === 'shared';
      }
    });
  }, [tasks, filter, categoryFilter, todayISO]);

  const activeTask = tasks.find((t) => t.id === detailTaskId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Enter a task title', 'error');
      return;
    }
    addTask({
      title: title.trim(),
      description: description.trim(),
      dueDate,
      dueTime: dueTime || undefined,
      priority,
      category,
      scope,
      createdBy: currentUser.id,
      assignedTo: scope === 'personal' ? currentUser.id : assignedTo,
      repeat,
    });
    setTitle('');
    setDescription('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Tasks & Reminders
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Coordinate shared family responsibilities and private to-dos.
          </p>
        </div>
        <PrimaryButton onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Task
        </PrimaryButton>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedControl<TaskFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'today', label: 'Today', count: tasks.filter((t) => !t.completed && t.dueDate === todayISO).length },
            { id: 'upcoming', label: 'Upcoming', count: tasks.filter((t) => !t.completed && t.dueDate > todayISO).length },
            { id: 'overdue', label: 'Overdue', count: tasks.filter((t) => !t.completed && t.dueDate < todayISO).length },
            { id: 'shared', label: 'Shared' },
            { id: 'personal', label: 'Personal' },
            { id: 'completed', label: 'Completed' },
          ]}
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="min-h-[40px] px-4 rounded-full fn-glass-control text-xs font-medium text-[var(--fn-text-secondary)] self-start md:self-auto"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6" />}
          title="No tasks in this view"
          description="Everything here is clear. Switch filters or add a new task."
          action={<PrimaryButton onClick={() => setCreateOpen(true)}>Create Task</PrimaryButton>}
        />
      ) : (
        <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
          {filtered.map((task) => {
            const assignee = memberById(task.assignedTo);
            const creator = memberById(task.createdBy);
            const doneSubs = task.subtasks.filter((s) => s.done).length;
            return (
              <div key={task.id} className="p-4 flex items-center gap-3.5 hover:bg-[var(--fn-surface-2)]/45 transition-colors">
                <button
                  type="button"
                  onClick={() => toggleTaskCompleted(task.id)}
                  aria-label={`Toggle ${task.title}`}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    task.completed
                      ? 'bg-[var(--fn-accent)] border-[var(--fn-accent)] text-[var(--fn-accent-fg)]'
                      : 'border-[var(--fn-border-strong)] hover:border-[var(--fn-accent)]'
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => setDetailTaskId(task.id)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className={`text-sm font-medium truncate ${task.completed ? 'line-through text-[var(--fn-text-muted)]' : 'text-[var(--fn-text)]'}`}>
                    {task.title}
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums truncate">
                    {task.category} · {task.dueDate}
                    {task.dueTime ? ` at ${task.dueTime}` : ''} · {task.priority} priority
                    {task.scope === 'personal' ? ' · Private' : ` · From ${creator?.firstName ?? 'Family'}`}
                    {task.subtasks.length > 0 ? ` · ${doneSubs}/${task.subtasks.length} steps` : ''}
                  </div>
                </button>

                {assignee && (
                  <button type="button" onClick={() => setDetailTaskId(task.id)} className="hidden sm:flex shrink-0">
                    <Avatar member={assignee} size="xs" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDetailTaskId(task.id)}
                  aria-label="Task details"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--fn-text-muted)]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Task Sheet */}
      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Create Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pick up fresh bread before dinner"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Time</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Visibility</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as 'shared' | 'personal')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              >
                <option value="shared">Shared family task</option>
                <option value="personal">Personal (private)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Repeat</label>
              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as 'none' | 'daily' | 'weekly' | 'monthly')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>
          {scope === 'shared' && (
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Assign To</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Create Task</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      {/* Task Details Sheet */}
      <BottomSheet
        open={Boolean(activeTask)}
        onClose={() => setDetailTaskId(null)}
        title={activeTask?.title ?? ''}
        subtitle={activeTask ? `${activeTask.category} · Due ${activeTask.dueDate}${activeTask.dueTime ? ` at ${activeTask.dueTime}` : ''}` : undefined}
      >
        {activeTask && (
          <div className="space-y-5">
            {activeTask.description && (
              <p className="text-sm text-[var(--fn-text-secondary)] leading-relaxed">{activeTask.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[var(--fn-border)]">
              <div>
                <div className="text-[var(--fn-text-muted)]">Created by</div>
                <div className="font-medium text-[var(--fn-text)] mt-0.5">
                  {memberById(activeTask.createdBy)?.name ?? 'Family'}
                </div>
              </div>
              <div>
                <div className="text-[var(--fn-text-muted)]">Assigned to</div>
                <select
                  value={activeTask.assignedTo}
                  onChange={(e) => updateTask(activeTask.id, { assignedTo: e.target.value })}
                  className="mt-1 w-full min-h-[36px] px-2.5 rounded-lg bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-xs text-[var(--fn-text)]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subtasks */}
            <div className="space-y-2.5 pt-3 border-t border-[var(--fn-border)]">
              <div className="text-xs font-medium text-[var(--fn-text-muted)]">Subtasks</div>
              <div className="space-y-2">
                {activeTask.subtasks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleSubtask(activeTask.id, st.id)}
                    className="w-full flex items-center gap-2.5 text-left text-sm"
                  >
                    <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${st.done ? 'bg-[var(--fn-accent)] border-[var(--fn-accent)] text-[var(--fn-accent-fg)]' : 'border-[var(--fn-border-strong)]'}`}>
                      {st.done && <Check className="w-3 h-3" />}
                    </span>
                    <span className={st.done ? 'line-through text-[var(--fn-text-muted)]' : 'text-[var(--fn-text)]'}>
                      {st.title}
                    </span>
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addSubtask(activeTask.id, newSubtaskText);
                  setNewSubtaskText('');
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  type="text"
                  value={newSubtaskText}
                  onChange={(e) => setNewSubtaskText(e.target.value)}
                  placeholder="Add subtask…"
                  className="flex-1 min-h-[38px] px-3 rounded-lg bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-xs"
                />
                <PrimaryButton type="submit" variant="secondary" className="min-h-[38px] text-xs px-3">Add</PrimaryButton>
              </form>
            </div>

            {/* History */}
            <div className="space-y-1.5 pt-3 border-t border-[var(--fn-border)]">
              <div className="text-xs font-medium text-[var(--fn-text-muted)]">History</div>
              {activeTask.history.map((h, i) => (
                <div key={i} className="text-xs text-[var(--fn-text-secondary)]">· {h}</div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[var(--fn-border)]">
              <button
                type="button"
                onClick={() => setDeleteTarget(activeTask)}
                className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#b33a2b] hover:bg-[#b33a2b]/10 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Delete Task
              </button>
              <PrimaryButton onClick={() => { toggleTaskCompleted(activeTask.id); setDetailTaskId(null); }}>
                {activeTask.completed ? 'Reopen Task' : 'Mark Complete'}
              </PrimaryButton>
            </div>
          </div>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task?"
        description="This removes the task and its subtasks from your local workspace."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTask(deleteTarget.id);
            setDetailTaskId(null);
          }
        }}
      />
    </div>
  );
};
