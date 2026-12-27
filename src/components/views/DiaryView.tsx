import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookLock,
  Delete,
  Fingerprint,
  Heart,
  ImagePlus,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { DiaryEntry } from '../../types/familyNest';
import {
  clearDiaryBiometric,
  clearDiaryPin,
  enableDiaryBiometric,
  hasDiaryBiometric,
  hasDiaryPin,
  isPlatformBiometricAvailable,
  saveDiaryPin,
  verifyDiaryBiometric,
  verifyDiaryPin,
} from '../../lib/diaryLock';
import {
  BottomSheet,
  ConfirmDialog,
  EmptyState,
  PrimaryButton,
  SafeImage,
  SegmentedControl,
} from '../ui/Primitives';

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

type LockScreenMode = 'unlock' | 'setup-first' | 'setup-confirm' | 'change-first' | 'change-confirm';

const PinKeypad: React.FC<{
  value: string;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
  error?: string;
}> = ({ value, onDigit, onDelete, disabled, error }) => (
  <div className="space-y-5">
    {/* Large easy-to-see 4-digit dots */}
    <div className="flex items-center justify-center gap-4 py-1" aria-label={`${value.length} of 4 digits entered`}>
      {[0, 1, 2, 3].map((i) => {
        const filled = i < value.length;
        return (
          <div
            key={i}
            className={`w-5 h-5 rounded-full border-2 transition-all duration-150 ${
              filled
                ? 'bg-[var(--fn-accent)] border-[var(--fn-accent)] scale-110'
                : 'border-[var(--fn-text-muted)]/50 bg-transparent'
            }`}
          />
        );
      })}
    </div>

    {error && (
      <p className="text-[15px] font-medium text-[#c0392b] dark:text-[#ff8577] text-center min-h-[24px]">
        {error}
      </p>
    )}

    {/* Big senior-friendly numeric keypad */}
    <div className="grid grid-cols-3 gap-3 max-w-[290px] mx-auto">
      {KEYPAD_KEYS.map((key, idx) => {
        if (key === '') return <div key={`empty-${idx}`} />;
        if (key === 'del') {
          return (
            <button
              key="del"
              type="button"
              disabled={disabled || value.length === 0}
              onClick={onDelete}
              aria-label="Delete last digit"
              className="h-[66px] rounded-[22px] fn-glass-control flex items-center justify-center text-[var(--fn-text)] disabled:opacity-35 fn-tap"
            >
              <Delete className="w-6 h-6" />
            </button>
          );
        }
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onDigit(key)}
            className="h-[66px] rounded-[22px] fn-glass-control font-display text-2xl font-bold text-[var(--fn-text)] hover:bg-[var(--fn-accent-soft)] disabled:opacity-45 fn-tap"
          >
            {key}
          </button>
        );
      })}
    </div>
  </div>
);

export const DiaryView: React.FC = () => {
  const {
    currentUser,
    diaryEntries,
    diaryLocked,
    setDiaryLocked,
    addDiaryEntry,
    updateDiaryEntry,
    deleteDiaryEntry,
    toggleDiaryFavorite,
    showToast,
  } = useFamilyNest();

  const userId = currentUser.id;
  const [pinConfigured, setPinConfigured] = useState<boolean>(() => hasDiaryPin(userId));
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricConfigured, setBiometricConfigured] = useState<boolean>(() => hasDiaryBiometric(userId));
  const [unlockedThisSession, setUnlockedThisSession] = useState<boolean>(() => !diaryLocked);

  const [lockMode, setLockMode] = useState<LockScreenMode>(() => (hasDiaryPin(userId) ? 'unlock' : 'setup-first'));
  const [pinInput, setPinInput] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [busyAuth, setBusyAuth] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [lockSettingsOpen, setLockSettingsOpen] = useState(false);

  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [search, setSearch] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<DiaryEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DiaryEntry | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('Personal');
  const [moodLabel, setMoodLabel] = useState('');
  const [imageSrc, setImageSrc] = useState<string | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPinConfigured(hasDiaryPin(userId));
    setBiometricConfigured(hasDiaryBiometric(userId));
    setLockMode(hasDiaryPin(userId) ? 'unlock' : 'setup-first');
    let active = true;
    void isPlatformBiometricAvailable().then((ok) => {
      if (active) setBiometricSupported(ok);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleBiometricUnlock = useCallback(async () => {
    setPinError('');
    setBusyAuth(true);
    const ok = await verifyDiaryBiometric(userId);
    setBusyAuth(false);
    if (ok) {
      setUnlockedThisSession(true);
      setPinInput('');
      showToast('Diary unlocked', 'success');
    } else {
      setPinError('Fingerprint did not work. Please enter your 4-digit PIN.');
    }
  }, [userId, showToast]);

  const handlePinComplete = useCallback(
    async (digits: string) => {
      if (lockMode === 'unlock') {
        setBusyAuth(true);
        const ok = await verifyDiaryPin(userId, digits);
        setBusyAuth(false);
        if (ok) {
          setPinInput('');
          setPinError('');
          setUnlockedThisSession(true);
          showToast('Diary unlocked', 'success');
        } else {
          setPinInput('');
          setPinError('Wrong PIN. Please try again.');
        }
        return;
      }

      if (lockMode === 'setup-first') {
        setFirstPin(digits);
        setPinInput('');
        setPinError('');
        setLockMode('setup-confirm');
        return;
      }

      if (lockMode === 'setup-confirm') {
        if (digits !== firstPin) {
          setPinInput('');
          setFirstPin('');
          setLockMode('setup-first');
          setPinError('The two PINs did not match. Please try again.');
          return;
        }
        await saveDiaryPin(userId, digits);
        setPinConfigured(true);
        setDiaryLocked(true);
        setUnlockedThisSession(true);
        setPinInput('');
        setFirstPin('');
        setPinError('');
        showToast('Diary PIN saved', 'success');
        return;
      }

      if (lockMode === 'change-first') {
        setFirstPin(digits);
        setPinInput('');
        setPinError('');
        setLockMode('change-confirm');
        return;
      }

      if (lockMode === 'change-confirm') {
        if (digits !== firstPin) {
          setPinInput('');
          setFirstPin('');
          setLockMode('change-first');
          setPinError('The two PINs did not match. Please try again.');
          return;
        }
        await saveDiaryPin(userId, digits);
        setPinConfigured(true);
        setPinInput('');
        setFirstPin('');
        setPinError('');
        setLockSettingsOpen(false);
        showToast('New PIN saved', 'success');
      }
    },
    [lockMode, firstPin, userId, setDiaryLocked, showToast]
  );

  const handleDigit = (digit: string) => {
    if (busyAuth || pinInput.length >= 4) return;
    setPinError('');
    const next = pinInput + digit;
    setPinInput(next);
    if (next.length === 4) {
      window.setTimeout(() => {
        void handlePinComplete(next);
      }, 120);
    }
  };

  const handleDeleteDigit = () => {
    if (busyAuth) return;
    setPinError('');
    setPinInput((prev) => prev.slice(0, -1));
  };

  const handleToggleBiometric = async () => {
    if (biometricConfigured) {
      clearDiaryBiometric(userId);
      setBiometricConfigured(false);
      showToast('Fingerprint unlock turned off');
      return;
    }
    setBusyAuth(true);
    const ok = await enableDiaryBiometric(userId, currentUser.name);
    setBusyAuth(false);
    if (ok) {
      setBiometricConfigured(true);
      showToast('Fingerprint unlock turned on', 'success');
    } else {
      showToast('Fingerprint is not available on this device. Your 4-digit PIN is active.', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diaryEntries.filter((e) => {
      if (filter === 'favorites' && !e.isFavorite) return false;
      if (q && !`${e.title} ${e.content}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [diaryEntries, filter, search]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setTagsText('Personal');
    setMoodLabel('');
    setImageSrc(undefined);
    setShowMoreOptions(false);
    setEditorOpen(true);
  };

  const openEdit = (entry: DiaryEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setTagsText(entry.tags.join(', '));
    setMoodLabel(entry.moodLabel ?? '');
    setImageSrc(entry.imageSrc);
    setShowMoreOptions(Boolean(entry.moodLabel));
    setEditorOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Please write a title and your note', 'error');
      return;
    }
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (editing) {
      updateDiaryEntry(editing.id, {
        title: title.trim(),
        content: content.trim(),
        tags: tags.length > 0 ? tags : ['Personal'],
        moodLabel,
        imageSrc,
      });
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

  // Locked screen (never auto-unlocks — requires real PIN or device biometric)
  if ((diaryLocked || !pinConfigured) && !unlockedThisSession) {
    const isSetup = lockMode === 'setup-first' || lockMode === 'setup-confirm';
    const heading =
      lockMode === 'setup-first'
        ? 'Create a 4-Digit PIN'
        : lockMode === 'setup-confirm'
        ? 'Enter Your PIN Again'
        : 'Unlock Your Diary';
    const subtext =
      lockMode === 'setup-first'
        ? 'Choose an easy 4-digit number to keep your personal notes private.'
        : lockMode === 'setup-confirm'
        ? 'Type the same 4 numbers one more time to confirm.'
        : 'Only you can read these notes. Enter your 4-digit PIN to open them.';

    return (
      <div className="max-w-md mx-auto py-8 md:py-14 px-2 space-y-6 animate-fade-in">
        <div className="fn-card rounded-[32px] p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-[24px] mx-auto flex items-center justify-center bg-[var(--fn-accent-soft)] text-[var(--fn-accent)]">
            {isSetup ? <KeyRound className="w-8 h-8" /> : <BookLock className="w-8 h-8" />}
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[var(--fn-text)]">{heading}</h1>
            <p className="text-[15px] text-[var(--fn-text-muted)] leading-relaxed">{subtext}</p>
          </div>

          <PinKeypad
            value={pinInput}
            onDigit={handleDigit}
            onDelete={handleDeleteDigit}
            disabled={busyAuth}
            error={pinError}
          />

          {!isSetup && biometricSupported && biometricConfigured && (
            <button
              type="button"
              disabled={busyAuth}
              onClick={() => void handleBiometricUnlock()}
              className="w-full min-h-[54px] px-5 rounded-full fn-btn-accent text-base font-semibold inline-flex items-center justify-center gap-2.5 fn-tap"
            >
              <Fingerprint className="w-5 h-5" />
              Use Fingerprint / Face
            </button>
          )}

          {!isSetup && (
            <div className="pt-1 flex flex-col items-center gap-2">
              {biometricSupported && !biometricConfigured && (
                <p className="text-xs text-[var(--fn-text-muted)]">
                  After unlocking, tap Lock Settings to turn on fingerprint unlock.
                </p>
              )}
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-sm font-medium text-[var(--fn-accent)] hover:underline py-2 px-3"
              >
                Forgot my PIN?
              </button>
            </div>
          )}
        </div>

        <ConfirmDialog
          open={forgotOpen}
          title="Reset your diary PIN?"
          description="You are signed in to your own account. Resetting clears your old PIN so you can choose a new 4-digit PIN. Your saved notes will not be deleted."
          confirmLabel="Reset PIN"
          onCancel={() => setForgotOpen(false)}
          onConfirm={() => {
            clearDiaryPin(userId);
            setPinConfigured(false);
            setBiometricConfigured(false);
            setPinInput('');
            setFirstPin('');
            setPinError('');
            setLockMode('setup-first');
            setUnlockedThisSession(false);
            showToast('Choose a new 4-digit PIN');
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="rounded-[32px] p-4 sm:p-6 md:p-8 space-y-6 border border-[var(--fn-border)] animate-fade-in"
      style={{ backgroundColor: 'var(--fn-private-surface)' }}
    >
      <div className="space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-sm text-[var(--fn-text-muted)] mb-1">
            <Lock className="w-4 h-4" />
            Private — only you can read this
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--fn-text)]">
            Private Diary
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PrimaryButton onClick={openNew} className="min-h-[50px] px-6 text-[15px]">
            <Plus className="w-5 h-5" />
            Write a Note
          </PrimaryButton>
          <PrimaryButton
            variant="secondary"
            className="min-h-[50px] px-5 text-[15px]"
            onClick={() => {
              if (!pinConfigured) {
                setLockMode('setup-first');
                setPinInput('');
                setFirstPin('');
                setPinError('');
              } else {
                setLockMode('unlock');
                setPinInput('');
                setPinError('');
              }
              setDiaryLocked(true);
              setUnlockedThisSession(false);
            }}
          >
            <Lock className="w-4 h-4" />
            Lock Now
          </PrimaryButton>
          <PrimaryButton
            variant="secondary"
            className="min-h-[50px] px-5 text-[15px]"
            onClick={() => {
              setPinInput('');
              setFirstPin('');
              setPinError('');
              setLockMode('change-first');
              setLockSettingsOpen(true);
            }}
          >
            <ShieldCheck className="w-4 h-4" />
            Lock Settings
          </PrimaryButton>
        </div>
      </div>

      {/* Simple Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--fn-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a note…"
            className="w-full min-h-[48px] pl-11 pr-4 rounded-full fn-glass-control text-[15px] text-[var(--fn-text)]"
          />
        </div>
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All Notes', count: diaryEntries.length },
            { id: 'favorites', label: 'Favorites', count: diaryEntries.filter((e) => e.isFavorite).length },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookLock className="w-7 h-7" />}
          title="No notes yet"
          description="Write down a thought, a memory, or something important to remember. Only you can see it."
          action={<PrimaryButton onClick={openNew}>Write Your First Note</PrimaryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => (
            <article key={entry.id} className="fn-card rounded-[26px] overflow-hidden flex flex-col">
              {entry.imageSrc && (
                <div className="aspect-[16/9] overflow-hidden">
                  <SafeImage src={entry.imageSrc} alt={entry.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl font-semibold text-[var(--fn-text)] leading-snug">
                      {entry.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => toggleDiaryFavorite(entry.id)}
                      aria-label={entry.isFavorite ? 'Remove favorite' : 'Mark as favorite'}
                      className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 rounded-full flex items-center justify-center text-[var(--fn-text-muted)] hover:bg-[var(--fn-surface-2)]"
                    >
                      <Heart className={`w-5 h-5 ${entry.isFavorite ? 'fill-[var(--fn-accent)] text-[var(--fn-accent)]' : ''}`} />
                    </button>
                  </div>
                  <div className="text-sm text-[var(--fn-text-muted)] tabular-nums">
                    {new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(entry.date))}
                    {entry.moodLabel ? ` · ${entry.moodLabel}` : ''}
                  </div>
                  <p className="text-[15px] text-[var(--fn-text-secondary)] leading-relaxed pt-1 whitespace-pre-line">
                    {entry.content}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--fn-border)]">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="min-h-[44px] px-4 rounded-full text-sm font-medium text-[var(--fn-text)] fn-glass-control inline-flex items-center gap-1.5 fn-tap"
                  >
                    <Pencil className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(entry)}
                    className="min-h-[44px] px-4 rounded-full text-sm font-medium text-[#b33a2b] dark:text-[#ff8577] hover:bg-[#b33a2b]/10 inline-flex items-center gap-1.5 fn-tap"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Lock Settings Sheet */}
      <BottomSheet
        open={lockSettingsOpen}
        onClose={() => setLockSettingsOpen(false)}
        title="Diary Lock Settings"
        subtitle="Protect your private notes with a 4-digit PIN or fingerprint."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-6">
          <div className="rounded-[22px] bg-[var(--fn-surface-2)]/70 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--fn-accent-soft)] text-[var(--fn-accent)] flex items-center justify-center shrink-0">
                <Fingerprint className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-[var(--fn-text)]">
                  Fingerprint / Face Unlock
                </div>
                <p className="text-sm text-[var(--fn-text-muted)] mt-0.5 leading-snug">
                  {biometricSupported
                    ? biometricConfigured
                      ? 'Turned on. You can also use your 4-digit PIN anytime.'
                      : 'Optional quick unlock using your phone’s fingerprint or face lock.'
                    : 'This phone’s browser does not support fingerprint here. Your 4-digit PIN works everywhere.'}
                </p>
              </div>
            </div>
            {biometricSupported && (
              <PrimaryButton
                variant={biometricConfigured ? 'secondary' : 'primary'}
                className="w-full"
                disabled={busyAuth}
                onClick={() => void handleToggleBiometric()}
              >
                <Fingerprint className="w-4 h-4" />
                {biometricConfigured ? 'Turn Off Fingerprint' : 'Turn On Fingerprint'}
              </PrimaryButton>
            )}
          </div>

          <div className="space-y-4">
            <div className="text-center">
              <h4 className="font-display text-lg font-semibold text-[var(--fn-text)]">
                {lockMode === 'change-confirm' ? 'Enter New PIN Again' : 'Change 4-Digit PIN'}
              </h4>
              <p className="text-sm text-[var(--fn-text-muted)] mt-0.5">
                {lockMode === 'change-confirm'
                  ? 'Type the same 4 numbers to confirm.'
                  : 'Tap 4 easy numbers you will remember.'}
              </p>
            </div>
            <PinKeypad
              value={pinInput}
              onDigit={handleDigit}
              onDelete={handleDeleteDigit}
              disabled={busyAuth}
              error={pinError}
            />
          </div>
        </div>
      </BottomSheet>

      {/* Simplified Write / Edit Sheet */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit Note' : 'Write a Note'}
        subtitle="Only you can read this."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[15px] font-medium text-[var(--fn-text)] mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: A lovely morning walk"
              className="w-full min-h-[50px] px-4 rounded-2xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-[15px]"
            />
          </div>
          <div>
            <label className="block text-[15px] font-medium text-[var(--fn-text)] mb-1.5">Your note</label>
            <textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write anything on your mind…"
              className="w-full p-4 rounded-2xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-[15px] leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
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
              className="min-h-[46px] px-4 rounded-full bg-[var(--fn-surface-2)] text-sm font-medium text-[var(--fn-text)] inline-flex items-center gap-2 fn-tap"
            >
              <ImagePlus className="w-5 h-5" />
              {imageSrc ? 'Change Photo' : 'Add Photo'}
            </button>
            <button
              type="button"
              onClick={() => setShowMoreOptions((v) => !v)}
              className="text-sm font-medium text-[var(--fn-accent)] py-2 px-2"
            >
              {showMoreOptions ? 'Hide extra details' : 'Add mood (optional)'}
            </button>
          </div>

          {imageSrc && (
            <button
              type="button"
              onClick={() => setImageSrc(undefined)}
              className="text-sm text-[#b33a2b] dark:text-[#ff8577] font-medium"
            >
              Remove photo
            </button>
          )}

          {showMoreOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-sm font-medium text-[var(--fn-text-secondary)] mb-1">How you feel</label>
                <input
                  type="text"
                  value={moodLabel}
                  onChange={(e) => setMoodLabel(e.target.value)}
                  placeholder="Happy, calm, thankful…"
                  className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-[15px]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fn-text-secondary)] mb-1">Label</label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-[15px]"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3">
            <PrimaryButton variant="secondary" onClick={() => setEditorOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Save Note</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this note?"
        description="Once deleted, this note cannot be brought back."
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
