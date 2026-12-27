import React, { useState } from 'react';
import { ArrowRight, KeyRound, Loader2, LogOut, ShieldCheck, Users } from 'lucide-react';
import { MEDIA_ASSETS } from '../../data/seedData';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { PrimaryButton, SafeImage } from '../ui/Primitives';

export const SignInScreen: React.FC = () => {
  const { signInWithGoogle, authLoading } = useFamilyNest();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-end md:items-center justify-center p-4 md:p-8 overflow-hidden bg-[#0a1628]">
      {/* Full-bleed atmospheric photo backdrop */}
      <SafeImage
        src={MEDIA_ASSETS.terrace}
        alt="Family Nest Mediterranean terrace"
        loading="eager"
        className="absolute inset-0 w-full h-full object-cover scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/32 to-black/18" />

      {/* Top wordmark */}
      <div className="absolute top-6 left-6 md:top-10 md:left-10 z-10 text-white font-display text-lg font-bold tracking-tight drop-shadow-sm">
        Family Nest
      </div>

      {/* Floating Liquid Glass Sign-In Sheet */}
      <div className="relative z-10 w-full max-w-md rounded-[34px] bg-white/16 dark:bg-black/30 backdrop-blur-3xl border border-white/30 shadow-[0_28px_64px_-16px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.45)] p-7 md:p-9 text-white space-y-6 animate-sheet-in">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight leading-[1.1]">
            One private home for your family.
          </h1>
          <p className="text-sm text-white/82 leading-relaxed">
            Photos, calendar, tasks, live map, wellness, and a strictly private diary — all in one calm space.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#d14836]/28 border border-[#ff8f87]/40 text-xs text-white">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={busy || authLoading}
          onClick={handleSignIn}
          className="w-full min-h-[52px] px-6 rounded-full bg-white text-[#0f172a] text-[15px] font-semibold inline-flex items-center justify-center gap-2.5 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.4)] hover:bg-white/95 fn-tap disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          <span>{busy ? 'Signing in…' : 'Continue with Google'}</span>
          {!busy && <ArrowRight className="w-4 h-4" />}
        </button>

        <div className="space-y-2.5 pt-4 border-t border-white/18 text-xs text-white/80">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-white/90 shrink-0 mt-0.5" />
            <span>Your diary, weight goals, and personal tasks stay private to your account.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Users className="w-4 h-4 text-white/90 shrink-0 mt-0.5" />
            <span>Shared moments are only visible to family members you invite.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FamilyOnboardingScreen: React.FC = () => {
  const { authUser, createFamily, joinFamilyByCode, signOutUser } = useFamilyNest();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [famName, setFamName] = useState(`${authUser?.displayName?.split(' ')[0] || 'My'} Family`);
  const [motto, setMotto] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [relationship, setRelationship] = useState('Family Admin');
  const [inviteCode, setInviteCode] = useState('');
  const [joinRelationship, setJoinRelationship] = useState('Family Member');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!famName.trim()) {
      setError('Please enter your family name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createFamily(famName.trim(), motto.trim(), homeAddress.trim(), relationship.trim() || 'Member');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create family workspace.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setError('Enter the invitation code shared by your family admin.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await joinFamilyByCode(inviteCode.trim(), joinRelationship.trim() || 'Member');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join with that invite code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center fn-ambient-bg text-[var(--fn-text)] p-4 md:p-6">
      <div className="w-full max-w-lg fn-glass-sheet rounded-[34px] p-6 md:p-8 space-y-6 animate-sheet-in">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-[var(--fn-text-muted)] truncate">
              {authUser?.email}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight mt-0.5">
              Set up your family
            </h1>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            aria-label="Sign out"
            className="min-h-[40px] min-w-[40px] rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)] fn-tap shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-full fn-glass-control">
          <button
            type="button"
            onClick={() => { setMode('create'); setError(''); }}
            className={`min-h-[40px] rounded-full text-xs font-semibold fn-tap ${
              mode === 'create' ? 'fn-glass-lens text-[var(--fn-text)]' : 'text-[var(--fn-text-secondary)]'
            }`}
          >
            Create Family
          </button>
          <button
            type="button"
            onClick={() => { setMode('join'); setError(''); }}
            className={`min-h-[40px] rounded-full text-xs font-semibold fn-tap ${
              mode === 'join' ? 'fn-glass-lens text-[var(--fn-text)]' : 'text-[var(--fn-text-secondary)]'
            }`}
          >
            Join with Code
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#b33a2b]/12 border border-[#b33a2b]/25 text-xs text-[#b33a2b] dark:text-[#f09d93]">
            {error}
          </div>
        )}

        {mode === 'create' ? (
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5 px-1">Family Name</label>
              <input
                type="text"
                value={famName}
                onChange={(e) => setFamName(e.target.value)}
                placeholder="e.g. The Stavros Family"
                maxLength={100}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--fn-surface-2)]/70 border border-[var(--fn-border)] text-sm focus:outline-2 focus:outline-[var(--fn-accent)]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5 px-1">Your Role</label>
                <input
                  type="text"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Father, Mother, Admin…"
                  maxLength={80}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--fn-surface-2)]/70 border border-[var(--fn-border)] text-sm focus:outline-2 focus:outline-[var(--fn-accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5 px-1">Motto (optional)</label>
                <input
                  type="text"
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  placeholder="Athens · London"
                  maxLength={140}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--fn-surface-2)]/70 border border-[var(--fn-border)] text-sm focus:outline-2 focus:outline-[var(--fn-accent)]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5 px-1">Home Address (optional)</label>
              <input
                type="text"
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
                placeholder="Used for household management"
                maxLength={200}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--fn-surface-2)]/70 border border-[var(--fn-border)] text-sm focus:outline-2 focus:outline-[var(--fn-accent)]"
              />
            </div>
            <PrimaryButton type="submit" disabled={busy} className="w-full min-h-[48px]">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {busy ? 'Creating…' : 'Create Family Nest'}
            </PrimaryButton>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5 px-1">Invitation Code</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--fn-text-muted)]" />
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="AB12CD34"
                  maxLength={64}
                  className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl bg-[var(--fn-surface-2)]/70 border border-[var(--fn-border)] text-sm uppercase tracking-wider focus:outline-2 focus:outline-[var(--fn-accent)]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5 px-1">Your Relationship</label>
              <input
                type="text"
                value={joinRelationship}
                onChange={(e) => setJoinRelationship(e.target.value)}
                placeholder="Sister, Grandfather, Partner…"
                maxLength={80}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--fn-surface-2)]/70 border border-[var(--fn-border)] text-sm focus:outline-2 focus:outline-[var(--fn-accent)]"
              />
            </div>
            <PrimaryButton type="submit" disabled={busy} className="w-full min-h-[48px]">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {busy ? 'Joining…' : 'Join Family Nest'}
            </PrimaryButton>
          </form>
        )}
      </div>
    </div>
  );
};
