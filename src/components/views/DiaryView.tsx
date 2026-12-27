import React, { useMemo, useRef, useState } from 'react';
import {
  BookLock,
  Fingerprint,
  Heart,
  ImagePlus,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { DiaryEntry } from '../../types/familyNest';
import {
  BottomSheet,
  ConfirmDialog,
  DemoNote,
  EmptyState,
  PrimaryButton,
  SafeImage,
  SegmentedControl,
} from '../ui/Primitives';

export const DiaryView: React.FC = () => {
  const {
    diaryEntries,
    diaryLocked,
    setDiaryLocked,
    addDiaryEntry,
    updateDiaryEntry,
    deleteDiaryEntry,
    toggleDiaryFavorite,
    showToast,
  } = useFamilyNest();

  const [unlockedThisSession, setUnlockedThisSession] = useState(!diaryLocked);
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<DiaryEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DiaryEntry | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('Reflection');
  const [moodLabel, setMoodLabel] = useState('Calm');
  const [imageSrc, setImageSrc] = useState<string | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    diaryEntries.forEach((e) => e.tags.forEach((t) => s.add(t)));
    return ['All', ...Array.from(s)];
  }, [diaryEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diaryEntries.filter((e) => {
      if (filter === 'favorites' && !e.isFavorite) return false;
      if (selectedTag !== 'All' && !e.tags.includes(selectedTag)) return false;
      if (q && !`${e.title} ${e.content} ${e.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [diaryEntries, filter, selectedTag, search]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setTagsText('Reflection');
    setMoodLabel('Grounded');
    setImageSrc(undefined);
    setEditorOpen(true);
  };

  const openEdit = (entry: DiaryEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setTagsText(entry.tags.join(', '));
    setMoodLabel(entry.moodLabel ?? '');
    setImageSrc(entry.imageSrc);
    setEditorOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Add a title and reflection text', 'error');
      return;
    }
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (editing) {
      updateDiaryEntry(editing.id, { title: title.trim(), content: content.trim(), tags, moodLabel, imageSrc });
    } else {
      addDiaryEntry({
        title: title.trim(),
        content: content.trim(),
        date: new Date().toISOString(),
        tags: tags.length > 0 ? tags : ['Personal'],
        isFavorite: false,
        moodLabel,
        imageSrc,
      });
    }
    setEditorOpen(false);
  };

  if (diaryLocked && !unlockedThisSession) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-6 animate-fade-in">
        <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center bg-[var(--fn-private-surface)] border border-[var(--fn-border)] text-[var(--fn-accent)]">
          <BookLock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold text-[var(--fn-text)]">Private Diary Locked</h1>
          <p className="text-sm text-[var(--fn-text-muted)] leading-relaxed">
            Entries never appear in family feeds, shared notifications, or dashboards. Native builds support Face ID and fingerprint unlock.
          </p>
        </div>
        <PrimaryButton
          className="px-6"
          onClick={() => {
            setUnlockedThisSession(true);
            showToast('Diary unlocked for this session', 'success');
          }}
        >
          <Fingerprint className="w-4 h-4" />
          Unlock Private Diary
        </PrimaryButton>
      </div>
    );
  }

  return (
    <div
      className="rounded-3xl p-4 sm:p-6 md:p-8 space-y-6 border border-[var(--fn-border)] animate-fade-in"
      style={{ backgroundColor: 'var(--fn-private-surface)' }}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--fn-text-muted)] mb-1">
            <Lock className="w-3.5 h-3.5" />
            Visible only to you · Never shared with family
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Private Diary
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PrimaryButton
            variant="secondary"
            onClick={() => {
              setDiaryLocked(true);
              setUnlockedThisSession(false);
            }}
          >
            <Lock className="w-4 h-4" />
            Lock Now
          </PrimaryButton>
          <PrimaryButton onClick={openNew}>
            <Plus className="w-4 h-4" />
            New Entry
          </PrimaryButton>
        </div>
      </div>

      <DemoNote text="Entries are stored in your owner-isolated cloud database collection and blocked from all other family members by Firestore security rules." />

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fn-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reflections or tags…"
            className="w-full min-h-[42px] pl-10 pr-4 rounded-full fn-glass-control text-sm text-[var(--fn-text)]"
          />
        </div>
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All Entries', count: diaryEntries.length },
            { id: 'favorites', label: 'Favourites', count: diaryEntries.filter((e) => e.isFavorite).length },
          ]}
        />
        <select
          value={selectedTag}
          onChange={(e) => setSelectedTag(e.target.value)}
          aria-label="Filter by tag"
          className="min-h-[42px] px-4 rounded-full fn-glass-control text-xs font-medium text-[var(--fn-text-secondary)]"
        >
          {allTags.map((t) => <option key={t} value={t}>{t === 'All' ? 'All Tags' : t}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookLock className="w-6 h-6" />}
          title="No diary entries match"
          description="Write a quiet personal reflection, attach a photo, or adjust your search."
          action={<PrimaryButton onClick={openNew}>Write Entry</PrimaryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => (
            <article key={entry.id} className="fn-card rounded-2xl overflow-hidden flex flex-col">
              {entry.imageSrc && (
                <div className="aspect-[16/8] overflow-hidden">
                  <SafeImage src={entry.imageSrc} alt={entry.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg font-semibold text-[var(--fn-text)] leading-snug">
                      {entry.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => toggleDiaryFavorite(entry.id)}
                      aria-label="Toggle favourite"
                      className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[var(--fn-text-muted)] hover:bg-[var(--fn-surface-2)]"
                    >
                      <Heart className={`w-4 h-4 ${entry.isFavorite ? 'fill-[var(--fn-accent)] text-[var(--fn-accent)]' : ''}`} />
                    </button>
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] tabular-nums">
                    {new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(entry.date))}
                    {entry.moodLabel ? ` · ${entry.moodLabel}` : ''} · {entry.tags.join(' / ')}
                  </div>
                  <p className="text-sm text-[var(--fn-text-secondary)] leading-relaxed pt-1">
                    {entry.content}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-1 pt-3 border-t border-[var(--fn-border)]">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[var(--fn-text-secondary)] hover:bg-[var(--fn-surface-2)] inline-flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(entry)}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[var(--fn-text-muted)] hover:text-[#b33a2b] inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Editor Sheet */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit Diary Entry' : 'New Private Entry'}
        subtitle="Only accessible inside your private diary."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A quiet thought…"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Reflection</label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely…"
              className="w-full p-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm leading-relaxed"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Tags (comma separated)</label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">State of Mind</label>
              <input
                type="text"
                value={moodLabel}
                onChange={(e) => setMoodLabel(e.target.value)}
                placeholder="Calm, grateful…"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setImageSrc(URL.createObjectURL(file));
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[40px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] text-xs font-medium text-[var(--fn-text)] inline-flex items-center gap-2"
            >
              <ImagePlus className="w-4 h-4" />
              {imageSrc ? 'Change Image' : 'Attach Image'}
            </button>
            {imageSrc && (
              <button type="button" onClick={() => setImageSrc(undefined)} className="text-xs text-[var(--fn-text-muted)] hover:underline">
                Remove image
              </button>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setEditorOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Save Entry</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete private entry?"
        description="This permanently removes the reflection from your local diary."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteDiaryEntry(deleteTarget.id);
        }}
      />
    </div>
  );
};
