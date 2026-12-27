import React, { useState } from 'react';
import {
  Clock,
  Layers,
  MapPinOff,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import {
  Avatar,
  DemoNote,
  PrimaryButton,
  SectionHeading,
  SegmentedControl,
  ToggleSwitch,
} from '../ui/Primitives';

type MapStyle = 'standard' | 'coastal' | 'contour';

export const FamilyMapView: React.FC = () => {
  const { members, currentUser, updateLocationPrivacy, updateLiveLocation, resolvedMode } = useFamilyNest();
  const [mapStyle, setMapStyle] = useState<MapStyle>('coastal');
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string>(currentUser.id);

  const selectedMember = members.find((m) => m.id === selectedId) ?? currentUser;
  const sharingMembers = members.filter((m) => m.location.enabled);

  const seaColor =
    resolvedMode === 'dark'
      ? mapStyle === 'coastal'
        ? '#0c1f33'
        : mapStyle === 'contour'
        ? '#101822'
        : '#111a26'
      : mapStyle === 'coastal'
      ? '#d8e7f2'
      : mapStyle === 'contour'
      ? '#e6e8ea'
      : '#e2eaf0';

  const landColor =
    resolvedMode === 'dark'
      ? mapStyle === 'coastal'
        ? '#1a252e'
        : mapStyle === 'contour'
        ? '#1c2128'
        : '#202630'
      : mapStyle === 'coastal'
      ? '#f3f1ec'
      : mapStyle === 'contour'
      ? '#f6f5f2'
      : '#ffffff';

  const lineColor = resolvedMode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(17,36,58,0.10)';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Family Map
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            Opt-in family location sharing with clear privacy and freshness states.
          </p>
        </div>
        <SegmentedControl<MapStyle>
          value={mapStyle}
          onChange={setMapStyle}
          options={[
            { id: 'coastal', label: 'Coastal' },
            { id: 'standard', label: 'Standard' },
            { id: 'contour', label: 'Contour' },
          ]}
        />
      </div>

      <DemoNote text="Toggle sharing below to broadcast your real browser GPS coordinates to approved family members in Firestore. Locations stay hidden when paused." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Map Canvas */}
        <div className="lg:col-span-8 fn-card rounded-3xl overflow-hidden relative aspect-[4/3] sm:aspect-[16/10] min-h-[340px]">
          <div
            className="w-full h-full relative transition-transform duration-300 origin-center"
            style={{ transform: `scale(${zoom})` }}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
              <rect x="0" y="0" width="100" height="100" fill={seaColor} />

              {/* Subtle sea grid lines */}
              {[20, 40, 60, 80].map((v) => (
                <React.Fragment key={v}>
                  <line x1="0" y1={v} x2="100" y2={v} stroke={lineColor} strokeWidth="0.25" />
                  <line x1={v} y1="0" x2={v} y2="100" stroke={lineColor} strokeWidth="0.25" />
                </React.Fragment>
              ))}

              {/* Mediterranean Island landmass */}
              <path
                d="M12,26 C22,14 48,10 68,18 C82,24 90,42 86,62 C82,78 64,86 44,82 C28,78 16,68 12,50 C9,40 8,32 12,26 Z"
                fill={landColor}
                stroke={lineColor}
                strokeWidth="0.5"
              />
              {/* Elevation contours */}
              <path
                d="M24,34 C34,24 52,22 66,30 C74,36 78,48 72,60 C66,70 50,74 36,68 C26,64 20,50 24,34 Z"
                fill="none"
                stroke={lineColor}
                strokeWidth="0.35"
                strokeDasharray="1.5 1.5"
              />
              {/* Coastal Roadway */}
              <path
                d="M18,48 Q42,40 61,42 T81,64"
                fill="none"
                stroke={lineColor}
                strokeWidth="0.9"
              />
              <path
                d="M42,54 Q48,36 58,28"
                fill="none"
                stroke={lineColor}
                strokeWidth="0.7"
              />

              {/* Subtle landmark labels */}
              <text x="41" y="61" fontSize="2.3" fill="currentColor" opacity="0.42" textAnchor="middle">
                Naoussa Bay
              </text>
              <text x="61" y="34" fontSize="2.1" fill="currentColor" opacity="0.38" textAnchor="middle">
                Olive Terrace
              </text>
              <text x="74" y="74" fontSize="2.1" fill="currentColor" opacity="0.38" textAnchor="middle">
                East Cliff Trail
              </text>
            </svg>

            {/* Family Member Markers (only members explicitly sharing!) */}
            {sharingMembers.map((member) => {
              const selected = member.id === selectedMember.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedId(member.id)}
                  style={{ left: `${member.location.x}%`, top: `${member.location.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[var(--fn-accent)] ${
                    selected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                  }`}
                >
                  <Avatar
                    member={member}
                    size="sm"
                    className={`shadow-lg ${
                      selected ? 'ring-[var(--fn-accent)] ring-[3px]' : 'ring-white'
                    } ${member.location.isStale ? 'opacity-75' : ''}`}
                  />
                  <span className="px-2.5 py-0.5 rounded-full fn-glass-control text-[10px] font-semibold text-[var(--fn-text)] whitespace-nowrap">
                    {member.firstName}
                    {member.location.isStale ? ' · Stale' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Map Zoom Controls */}
          <div className="absolute right-4 bottom-4 flex flex-col gap-2 z-20">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.2).toFixed(1))))}
              aria-label="Zoom in"
              className="w-10 h-10 rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text)] fn-tap"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))}
              aria-label="Zoom out"
              className="w-10 h-10 rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text)] fn-tap"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute left-4 top-4 px-3.5 py-1.5 rounded-full fn-glass-control text-[11px] font-semibold text-[var(--fn-text)] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[var(--fn-accent)]" />
            {sharingMembers.length} of {members.length} sharing live
          </div>
        </div>

        {/* Selected Member Details & Privacy Controls */}
        <div className="lg:col-span-4 space-y-5">
          <div className="fn-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <Avatar member={selectedMember} size="lg" />
              <div className="min-w-0">
                <div className="font-display text-lg font-semibold text-[var(--fn-text)] truncate">
                  {selectedMember.name}
                </div>
                <div className="text-xs text-[var(--fn-text-muted)]">
                  {selectedMember.location.enabled
                    ? selectedMember.location.isStale
                      ? `Stale update · ${selectedMember.location.updatedAt}`
                      : `Updated ${selectedMember.location.updatedAt}`
                    : 'Location sharing disabled'}
                </div>
              </div>
            </div>

            {selectedMember.location.enabled ? (
              <div className="space-y-2 pt-3 border-t border-[var(--fn-border)] text-sm">
                <div className="font-medium text-[var(--fn-text)]">{selectedMember.location.label}</div>
                <div className="text-xs text-[var(--fn-text-secondary)]">{selectedMember.location.address}</div>
                {selectedMember.location.temporaryUntil && (
                  <div className="text-xs text-[var(--fn-accent)] flex items-center gap-1.5 pt-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    Temporary sharing until {selectedMember.location.temporaryUntil}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[var(--fn-surface-2)] flex items-start gap-2.5 text-xs text-[var(--fn-text-secondary)]">
                <MapPinOff className="w-4 h-4 shrink-0 mt-0.5 text-[var(--fn-text-muted)]" />
                <span>
                  Location unavailable. Family Nest never tracks or implies a live position when sharing is turned off.
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-[var(--fn-border)] space-y-1 text-xs text-[var(--fn-text-muted)] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Background permission
              </span>
              <span className="font-medium text-[var(--fn-text-secondary)] capitalize">
                {selectedMember.location.backgroundPermission.replace('-', ' ')}
              </span>
            </div>

            {selectedMember.isCurrentUser && (
              <div className="pt-2 border-t border-[var(--fn-border)] space-y-3">
                <ToggleSwitch
                  label="Share my live GPS location"
                  description="Requests browser geolocation permission and syncs to Firestore."
                  checked={selectedMember.location.enabled}
                  onChange={(val) => updateLocationPrivacy(selectedMember.id, val)}
                />
                {selectedMember.location.enabled && (
                  <div className="flex items-center gap-2">
                    <PrimaryButton
                      variant="secondary"
                      className="flex-1 text-xs min-h-[38px]"
                      onClick={() => void updateLiveLocation(true)}
                    >
                      Refresh GPS
                    </PrimaryButton>
                    <PrimaryButton
                      variant="secondary"
                      className="flex-1 text-xs min-h-[38px]"
                      onClick={() => void updateLiveLocation(true, new Date(Date.now() + 2 * 3600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}
                    >
                      Temp (2 hrs)
                    </PrimaryButton>
                  </div>
                )}
              </div>
            )}
          </div>

          <section className="space-y-2.5">
            <SectionHeading title="Members" />
            <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full p-3.5 flex items-center gap-3 text-left transition-colors ${
                    m.id === selectedMember.id
                      ? 'bg-[var(--fn-accent-soft)]'
                      : 'hover:bg-[var(--fn-surface-2)]/60'
                  }`}
                >
                  <Avatar member={m} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[var(--fn-text)] truncate">{m.firstName}</div>
                    <div className="text-xs text-[var(--fn-text-muted)] truncate">
                      {m.location.enabled ? m.location.label : 'Sharing paused'}
                    </div>
                  </div>
                  <span className="text-[11px] text-[var(--fn-text-muted)] tabular-nums shrink-0">
                    {m.location.enabled ? m.location.updatedAt : 'Off'}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
