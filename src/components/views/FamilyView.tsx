import React, { useState } from 'react';
import {
  ChevronRight,
  Copy,
  MapPin,
  RefreshCw,
  Shield,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { MEDIA_ASSETS } from '../../data/seedData';
import { FamilyMember } from '../../types/familyNest';
import {
  Avatar,
  BottomSheet,
  DemoNote,
  PrimaryButton,
  SafeImage,
  SectionHeading,
  ToggleSwitch,
} from '../ui/Primitives';

export const FamilyView: React.FC = () => {
  const {
    familyName,
    familyMeta,
    members,
    invitations,
    memories,
    tasks,
    navigate,
    openMemoryViewer,
    updateMemberPermissions,
    sendInvitation,
    revokeInvitation,
    resendInvitation,
    showToast,
  } = useFamilyNest();

  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRelation, setInvRelation] = useState('Relative');
  const [invRole, setInvRole] = useState<'admin' | 'member'>('member');

  const admins = members.filter((m) => m.role === 'admin');
  const activeMember = selectedMember
    ? members.find((m) => m.id === selectedMember.id) ?? selectedMember
    : null;

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim() || !invEmail.trim()) {
      showToast('Enter name and email address', 'error');
      return;
    }
    sendInvitation(invName, invEmail, invRelation, invRole);
    setInvName('');
    setInvEmail('');
    setInvRelation('Relative');
    setInvRole('member');
    setInviteOpen(false);
  };

  const copyLink = (link: string) => {
    navigator.clipboard?.writeText(link).catch(() => {});
    showToast('Invitation link copied', 'success');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Family
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Members, permissions, and private family invitations.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PrimaryButton variant="secondary" onClick={() => navigate('map')}>
            <MapPin className="w-4 h-4" />
            Family Map
          </PrimaryButton>
          <PrimaryButton onClick={() => setInviteOpen(true)}>
            <UserPlus className="w-4 h-4" />
            Invite Member
          </PrimaryButton>
        </div>
      </div>

      {/* Family Identity Card */}
      <div className="fn-card rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 aspect-[16/9] md:aspect-auto relative min-h-[180px]">
          <SafeImage
            src={familyMeta?.coverImage || MEDIA_ASSETS.terrace}
            alt={familyName}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="text-xs text-[var(--fn-text-muted)]">
              Private Family Space · Established {familyMeta?.createdYear ?? new Date().getFullYear()}
            </div>
            <h2 className="font-display text-xl md:text-2xl font-semibold text-[var(--fn-text)] mt-1">
              {familyName}
            </h2>
            <p className="text-sm text-[var(--fn-text-secondary)] mt-1.5 leading-relaxed">
              Personal diary entries, weight tracking, and paused locations stay strictly private unless a member explicitly shares them.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[var(--fn-border)] text-left">
            <div>
              <div className="font-display text-xl font-semibold tabular-nums">{members.length}</div>
              <div className="text-xs text-[var(--fn-text-muted)]">Members</div>
            </div>
            <div>
              <div className="font-display text-xl font-semibold tabular-nums">{admins.length}</div>
              <div className="text-xs text-[var(--fn-text-muted)]">Admins</div>
            </div>
            <div>
              <div className="font-display text-xl font-semibold tabular-nums">
                {invitations.filter((i) => i.status === 'pending').length}
              </div>
              <div className="text-xs text-[var(--fn-text-muted)]">Pending Invites</div>
            </div>
          </div>
        </div>
      </div>

      {/* Members Directory */}
      <section className="space-y-4">
        <SectionHeading
          title="Members"
          subtitle="Tap any family member to view shared activity and permission settings."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {members.map((member) => {
            const memCount = memories.filter((m) => m.uploadedBy === member.id).length;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => setSelectedMember(member)}
                className="fn-card rounded-2xl p-4 flex items-center gap-4 text-left hover:border-[var(--fn-border-strong)] transition-colors"
              >
                <Avatar member={member} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-semibold text-[var(--fn-text)] truncate">
                    {member.name}
                    {member.isCurrentUser ? ' (You)' : ''}
                  </div>
                  <div className="text-xs text-[var(--fn-text-secondary)] mt-0.5 truncate">
                    {member.relationship}
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] mt-1 tabular-nums truncate">
                    {member.lastActive} · {memCount} shared {memCount === 1 ? 'memory' : 'memories'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--fn-text-muted)] shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Invitations */}
      <section className="space-y-4">
        <SectionHeading
          title="Invitations"
          subtitle="Share the generated invite code so relatives can join after signing in with Google."
        />
        <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
          {invitations.length === 0 ? (
            <div className="p-6 text-sm text-[var(--fn-text-muted)] text-center">
              No invitations created yet. Tap “Invite Member” to generate a join code.
            </div>
          ) : (
            invitations.map((inv) => (
              <div key={inv.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--fn-text)] truncate">
                    {inv.name} · {inv.relationship}
                  </div>
                  <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums truncate">
                    Code: <strong className="text-[var(--fn-text)]">{inv.link}</strong> · {inv.status === 'pending' ? 'Pending' : inv.status === 'accepted' ? 'Accepted' : 'Revoked'} · Sent {inv.sentAt}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {inv.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => copyLink(inv.link)}
                        className="min-h-[38px] px-3 rounded-lg text-xs font-medium bg-[var(--fn-surface-2)] text-[var(--fn-text)] inline-flex items-center gap-1.5 hover:opacity-85"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy Code
                      </button>
                      <button
                        type="button"
                        onClick={() => revokeInvitation(inv.id)}
                        className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[var(--fn-text-muted)] hover:text-[#b33a2b] inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Revoke
                      </button>
                    </>
                  )}
                  {inv.status === 'revoked' && (
                    <button
                      type="button"
                      onClick={() => resendInvitation(inv.id)}
                      className="min-h-[38px] px-3 rounded-lg text-xs font-medium bg-[var(--fn-surface-2)] text-[var(--fn-text)] inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Re-open
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Member Profile Sheet */}
      <BottomSheet
        open={Boolean(activeMember)}
        onClose={() => setSelectedMember(null)}
        title={activeMember?.name ?? ''}
        subtitle={activeMember ? `${activeMember.relationship} · ${activeMember.lastActive}` : undefined}
      >
        {activeMember && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar member={activeMember} size="xl" />
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-medium text-[var(--fn-text)] truncate">{activeMember.email}</div>
                <div className="text-xs text-[var(--fn-text-muted)] tabular-nums">
                  Birthday: {activeMember.birthday} · Role: {activeMember.role === 'admin' ? 'Administrator' : 'Member'}
                </div>
                <div className="text-xs text-[var(--fn-text-secondary)]">
                  Location: {activeMember.location.enabled ? activeMember.location.label : 'Private / paused'}
                </div>
              </div>
            </div>

            {/* Shared Memories by Member */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--fn-border)]">
              <div className="text-xs font-medium text-[var(--fn-text-muted)]">Shared Memories</div>
              {memories.filter((m) => m.uploadedBy === activeMember.id).length === 0 ? (
                <p className="text-xs text-[var(--fn-text-muted)]">No uploaded memories yet.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {memories
                    .filter((m) => m.uploadedBy === activeMember.id)
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMember(null);
                          openMemoryViewer(m.id);
                        }}
                        className="aspect-square rounded-xl overflow-hidden"
                      >
                        <SafeImage src={m.src} alt={m.title} className="w-full h-full object-cover" />
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Recent Shared Tasks */}
            <div className="space-y-2 pt-4 border-t border-[var(--fn-border)]">
              <div className="text-xs font-medium text-[var(--fn-text-muted)]">Shared Tasks Assigned</div>
              {tasks.filter((t) => t.scope === 'shared' && t.assignedTo === activeMember.id).length === 0 ? (
                <p className="text-xs text-[var(--fn-text-muted)]">No shared tasks assigned.</p>
              ) : (
                <div className="space-y-2">
                  {tasks
                    .filter((t) => t.scope === 'shared' && t.assignedTo === activeMember.id)
                    .map((t) => (
                      <div key={t.id} className="text-sm text-[var(--fn-text)] flex items-center justify-between gap-2">
                        <span className={t.completed ? 'line-through text-[var(--fn-text-muted)]' : ''}>{t.title}</span>
                        <span className="text-xs text-[var(--fn-text-muted)] tabular-nums shrink-0">{t.dueDate}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Permissions */}
            <div className="pt-4 border-t border-[var(--fn-border)]">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--fn-text-muted)] mb-1">
                <Shield className="w-3.5 h-3.5" />
                Permissions & Sharing
              </div>
              <div className="divide-y divide-[var(--fn-border)]">
                <ToggleSwitch
                  label="Shared Memories Access"
                  checked={activeMember.permissions.sharedMemories}
                  onChange={(v) => updateMemberPermissions(activeMember.id, 'sharedMemories', v)}
                />
                <ToggleSwitch
                  label="Manage Albums"
                  checked={activeMember.permissions.manageAlbums}
                  onChange={(v) => updateMemberPermissions(activeMember.id, 'manageAlbums', v)}
                />
                <ToggleSwitch
                  label="Create & Edit Family Events"
                  checked={activeMember.permissions.familyEvents}
                  onChange={(v) => updateMemberPermissions(activeMember.id, 'familyEvents', v)}
                />
                <ToggleSwitch
                  label="Share Activity Summary"
                  checked={activeMember.permissions.activitySharing}
                  onChange={(v) => updateMemberPermissions(activeMember.id, 'activitySharing', v)}
                />
              </div>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Invite Sheet */}
      <BottomSheet
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Family Member"
        subtitle="Creates a single-use join code saved in your family workspace."
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          <DemoNote text="Share the generated code directly with your relative. They enter it during onboarding after signing in with Google." />
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Full Name</label>
            <input
              type="text"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              placeholder="e.g. Christina Stavros"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Email Address</label>
            <input
              type="email"
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Relationship</label>
              <input
                type="text"
                value={invRelation}
                onChange={(e) => setInvRelation(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Role</label>
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as 'admin' | 'member')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
              >
                <option value="member">Member</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <PrimaryButton variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Create Invite Link</PrimaryButton>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
