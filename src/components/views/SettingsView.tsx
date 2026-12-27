import React, { useState } from 'react';
import {
  Check,
  CloudDownload,
  HardDrive,
  Laptop,
  LogOut,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  Trash2,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { THEMES } from '../../data/themes';
import { AppearanceMode } from '../../types/familyNest';
import {
  Avatar,
  ConfirmDialog,
  DemoNote,
  PrimaryButton,
  SectionHeading,
  ToggleSwitch,
} from '../ui/Primitives';
import { PWAInstallButton } from '../ui/PWAControls';

export const SettingsView: React.FC = () => {
  const {
    currentUser,
    familyName,
    themeId,
    appearanceMode,
    resolvedMode,
    biometricEnabled,
    autoOfflineEnabled,
    diaryLocked,
    weightShareEnabled,
    memories,
    setThemeId,
    setAppearanceMode,
    setBiometricEnabled,
    setAutoOfflineEnabled,
    setDiaryLocked,
    setWeightShareEnabled,
    updateLocationPrivacy,
    updateMemberPermissions,
    updateCurrentUserProfile,
    setFamilyName,
    signOutUser,
    leaveFamily,
    navigate,
  } = useFamilyNest();

  const [nameInput, setNameInput] = useState(currentUser.name);
  const [emailInput, setEmailInput] = useState(currentUser.email);
  const [familyInput, setFamilyInput] = useState(familyName);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const downloadedMemories = memories.filter((m) => m.offlineStatus === 'downloaded');
  const pendingMemories = memories.filter((m) => m.offlineStatus !== 'downloaded');
  const downloadedMb = downloadedMemories.reduce((sum, m) => sum + m.fileSizeMb, 0).toFixed(1);
  const totalMb = memories.reduce((sum, m) => sum + m.fileSizeMb, 0).toFixed(1);

  const modes: { id: AppearanceMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Laptop },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
          Profile & Settings
        </h1>
        <p className="text-sm text-[var(--fn-text-muted)] mt-1">
          Personal profile, appearance themes, privacy controls, and offline storage.
        </p>
      </div>

      {/* Personal Profile */}
      <section className="space-y-3">
        <SectionHeading title="Personal Profile" />
        <div className="fn-card rounded-3xl p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-4">
            <Avatar member={currentUser} size="xl" />
            <div className="min-w-0">
              <div className="font-display text-lg font-semibold text-[var(--fn-text)] truncate">{currentUser.name}</div>
              <div className="text-xs text-[var(--fn-text-muted)]">{currentUser.relationship} · {familyName}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Display Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Email</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Family Name</label>
              <input
                type="text"
                value={familyInput}
                onChange={(e) => setFamilyInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <PrimaryButton
              onClick={() => {
                updateCurrentUserProfile({ name: nameInput, email: emailInput });
                setFamilyName(familyInput);
              }}
            >
              Save Profile
            </PrimaryButton>
          </div>
        </div>
      </section>

      {/* Appearance & 10 Themes */}
      <section className="space-y-4">
        <SectionHeading
          title="Appearance"
          subtitle="Light, Dark, or follow system appearance — preferences persist across sessions."
        />
        <div className="fn-card rounded-3xl p-5 md:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-2.5">
            {modes.map((m) => {
              const Icon = m.icon;
              const active = appearanceMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAppearanceMode(m.id)}
                  className={`min-h-[54px] rounded-2xl border flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[var(--fn-accent)] bg-[var(--fn-accent-soft)] text-[var(--fn-accent)]'
                      : 'border-[var(--fn-border)] bg-[var(--fn-surface-2)]/50 text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium text-[var(--fn-text-muted)]">
              Mediterranean & Galley Themes ({THEMES.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {THEMES.map((theme) => {
                const palette = resolvedMode === 'dark' ? theme.dark : theme.light;
                const active = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setThemeId(theme.id)}
                    className={`rounded-[22px] p-3.5 text-left fn-tap ${
                      active
                        ? 'fn-glass-lens ring-2 ring-[var(--fn-accent)]'
                        : 'fn-glass-control hover:brightness-[1.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: palette.bg }} />
                        <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: palette.surface }} />
                        <span className="w-5 h-5 rounded-full" style={{ backgroundColor: palette.accent }} />
                      </div>
                      {active && <Check className="w-4 h-4 text-[var(--fn-accent)]" />}
                    </div>
                    <div className="font-display text-sm font-semibold text-[var(--fn-text)] mt-2.5">
                      {theme.name}
                    </div>
                    <div className="text-[11px] text-[var(--fn-text-muted)] mt-0.5 line-clamp-1">
                      {theme.group} · {theme.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="space-y-3">
        <SectionHeading title="Privacy & Security" />
        <div className="fn-card rounded-3xl px-5 md:px-6 py-2 divide-y divide-[var(--fn-border)]">
          <ToggleSwitch
            label="Use Fingerprint When Available"
            description="Turn on fingerprint or face unlock inside Private Diary → Lock Settings."
            checked={biometricEnabled}
            onChange={setBiometricEnabled}
          />
          <ToggleSwitch
            label="Lock Private Diary"
            description="Ask for your 4-digit PIN or fingerprint before opening your notes."
            checked={diaryLocked}
            onChange={setDiaryLocked}
          />
          <ToggleSwitch
            label="Location Sharing"
            description="Control whether approved family members see your map pin."
            checked={currentUser.location.enabled}
            onChange={(v) => updateLocationPrivacy(currentUser.id, v)}
          />
          <ToggleSwitch
            label="Share Activity Summary"
            description="Allow family members to view daily steps and active minutes."
            checked={currentUser.permissions.activitySharing}
            onChange={(v) => updateMemberPermissions(currentUser.id, 'activitySharing', v)}
          />
          <ToggleSwitch
            label="Share Weight Loss Milestone"
            description="Off by default. Personal measurements remain private."
            checked={weightShareEnabled}
            onChange={setWeightShareEnabled}
          />
        </div>
      </section>

      {/* Storage & Offline Sync */}
      <section className="space-y-3">
        <SectionHeading title="Storage & Offline Memories" />
        <div className="fn-card rounded-3xl p-5 md:p-6 space-y-4">
          <div className="grid grid-cols-3 gap-4 text-left">
            <div>
              <div className="font-display text-xl font-semibold tabular-nums flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-[var(--fn-accent)]" />
                {downloadedMb} MB
              </div>
              <div className="text-xs text-[var(--fn-text-muted)]">Saved Offline</div>
            </div>
            <div>
              <div className="font-display text-xl font-semibold tabular-nums">{downloadedMemories.length}</div>
              <div className="text-xs text-[var(--fn-text-muted)]">Downloaded</div>
            </div>
            <div>
              <div className="font-display text-xl font-semibold tabular-nums">{pendingMemories.length}</div>
              <div className="text-xs text-[var(--fn-text-muted)]">Pending Sync</div>
            </div>
          </div>

          <div className="h-2 rounded-full bg-[var(--fn-surface-2)] overflow-hidden">
            <div
              className="h-full bg-[var(--fn-accent)] rounded-full transition-all duration-300"
              style={{
                width: `${memories.length ? Math.round((downloadedMemories.length / memories.length) * 100) : 0}%`,
              }}
            />
          </div>

          <ToggleSwitch
            label="Automatic Offline Downloads"
            description={`Preference for syncing shared family media (${totalMb} MB library).`}
            checked={autoOfflineEnabled}
            onChange={setAutoOfflineEnabled}
          />

          <div className="flex flex-wrap gap-2">
            <PrimaryButton variant="secondary" onClick={() => navigate('memories')}>
              <CloudDownload className="w-4 h-4" />
              Open Memories Sync Queue
            </PrimaryButton>
          </div>
          <DemoNote text="Storage figures reflect metadata from your cloud family library. Offline flags are cached locally on this browser." />
        </div>
      </section>

      {/* Account Management */}
      <section className="space-y-3">
        <SectionHeading title="Account & Family Management" />
        <div className="fn-card rounded-3xl p-5 md:p-6 flex flex-wrap gap-3">
          <PWAInstallButton />
          <PrimaryButton variant="secondary" onClick={() => navigate('family')}>
            <Shield className="w-4 h-4" />
            Manage Family & Invites
          </PrimaryButton>
          <PrimaryButton variant="secondary" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="w-4 h-4" />
            Leave Family
          </PrimaryButton>
          <PrimaryButton variant="secondary" onClick={() => setConfirmSignOut(true)}>
            <LogOut className="w-4 h-4" />
            Sign Out
          </PrimaryButton>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-[#b33a2b] bg-[#b33a2b]/10 hover:bg-[#b33a2b]/15 inline-flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Leave & Sign Out
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Leave this family workspace?"
        description="You will be returned to the family setup screen where you can create a new family or join another with an invite code."
        confirmLabel="Leave Family"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => { void leaveFamily(); }}
      />
      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out of Family Nest?"
        description="Your private diary, preferences, and shared family data remain safely stored in Firestore."
        confirmLabel="Sign Out"
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={() => { void signOutUser(); }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Leave family and sign out?"
        description="Detaches your account from this family workspace and signs you out of this device."
        confirmLabel="Continue"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => { void leaveFamily().then(() => signOutUser()); }}
      />
    </div>
  );
};
