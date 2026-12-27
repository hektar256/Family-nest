import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Eye,
  Film,
  FolderPlus,
  Heart,
  ImagePlus,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { Album, MemoryItem } from '../../types/familyNest';
import {
  formatDuration,
  formatUploadError,
  inferContentType,
  isVideoFile,
  isVideoUrl,
  readVideoMetadata,
} from '../../lib/mediaUtils';
import {
  BottomSheet,
  ConfirmDialog,
  DemoNote,
  EmptyState,
  PrimaryButton,
  SafeImage,
  SafeVideoThumb,
  SectionHeading,
  SegmentedControl,
} from '../ui/Primitives';

type GalleryTab = 'all' | 'photos' | 'videos' | 'favorites' | 'albums' | 'offline' | 'timeline';

interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
  type: 'photo' | 'video';
  title: string;
  caption: string;
}

export const MemoriesView: React.FC = () => {
  const {
    memories,
    albums,
    members,
    openMemoryViewer,
    toggleFavoriteMemory,
    createAlbum,
    renameAlbum,
    deleteAlbum,
    addUploadedMemory,
    uploadMediaFile,
    updateMemoryOfflineStatus,
    toggleMemoryInAlbum,
    showToast,
  } = useFamilyNest();

  const [tab, setTab] = useState<GalleryTab>('all');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);

  // Album management sheets
  const [albumSheetOpen, setAlbumSheetOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [albumName, setAlbumName] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumCoverId, setAlbumCoverId] = useState(memories[0]?.id ?? '');
  const [deleteAlbumTarget, setDeleteAlbumTarget] = useState<Album | null>(null);

  // Upload sheet
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<PendingUpload[]>([]);
  const [uploadAlbumId, setUploadAlbumId] = useState<string>(albums[0]?.id ?? '');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadUrl, setUploadUrl] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const memberById = (id: string) => members.find((m) => m.id === id);

  const filteredMemories = useMemo(() => {
    if (selectedAlbumId) {
      return memories.filter((m) => m.albumIds.includes(selectedAlbumId));
    }
    switch (tab) {
      case 'photos':
        return memories.filter((m) => m.type === 'photo');
      case 'videos':
        return memories.filter((m) => m.type === 'video');
      case 'favorites':
        return memories.filter((m) => m.isFavorite);
      case 'offline':
        return memories.filter((m) => m.offlineStatus !== 'downloaded');
      default:
        return memories;
    }
  }, [memories, tab, selectedAlbumId]);

  const groupedByMonth = useMemo(() => {
    const map = new Map<string, MemoryItem[]>();
    filteredMemories.forEach((m) => {
      const label = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
        new Date(m.originalDate)
      );
      const list = map.get(label) ?? [];
      list.push(m);
      map.set(label, list);
    });
    return Array.from(map.entries());
  }, [filteredMemories]);

  const openCreateAlbum = () => {
    setEditingAlbum(null);
    setAlbumName('');
    setAlbumDesc('');
    setAlbumCoverId(memories[0]?.id ?? '');
    setAlbumSheetOpen(true);
  };

  const openEditAlbum = (album: Album) => {
    setEditingAlbum(album);
    setAlbumName(album.name);
    setAlbumDesc(album.description);
    setAlbumCoverId(album.coverMemoryId);
    setAlbumSheetOpen(true);
  };

  const saveAlbum = () => {
    if (!albumName.trim()) {
      showToast('Please enter an album name', 'error');
      return;
    }
    if (editingAlbum) {
      renameAlbum(editingAlbum.id, albumName, albumDesc, albumCoverId);
    } else {
      createAlbum(albumName, albumDesc, albumCoverId || memories[0]?.id || '');
    }
    setAlbumSheetOpen(false);
  };

  const MAX_FILE_BYTES = 250 * 1024 * 1024;

  const revokePreview = (url: string) => {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const files = Array.from(e.target.files ?? []);
    const additions: PendingUpload[] = [];
    for (const file of files) {
      if (file.size === 0) {
        setUploadError(`"${file.name}" looks empty. Please pick another file.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError(`"${file.name}" is too large (${(file.size / (1024 * 1024)).toFixed(0)} MB). Please pick a video under 250 MB.`);
        continue;
      }
      additions.push({
        id: `${Date.now()}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
        type: isVideoFile(file) ? 'video' : 'photo',
        title: file.name.replace(/\.[^.]+$/, '') || 'Shared memory',
        caption: '',
      });
    }
    if (additions.length > 0) {
      setPendingFiles((prev) => [...prev, ...additions]);
    }
    e.target.value = '';
  };

  const startRealUpload = async () => {
    setUploadError('');
    if (pendingFiles.length === 0 && !uploadUrl.trim()) {
      setUploadError('Please choose a photo or video, or paste a web link.');
      return;
    }

    if (uploadUrl.trim() && pendingFiles.length === 0) {
      const trimmedUrl = uploadUrl.trim();
      const videoLink = isVideoUrl(trimmedUrl);
      setUploadProgress(50);
      try {
        await addUploadedMemory({
          type: videoLink ? 'video' : 'photo',
          src: trimmedUrl,
          aspect: 'landscape',
          title: uploadTitle.trim() || (videoLink ? 'Shared video' : 'Shared photo'),
          caption: uploadCaption.trim(),
          fileType: videoLink ? 'video/mp4' : 'image/url',
          fileSizeMb: 0,
          albumIds: uploadAlbumId ? [uploadAlbumId] : [],
          isFavorite: false,
          offlineStatus: 'pending',
          locationLabel: '',
        });
        setUploadUrl('');
        setUploadTitle('');
        setUploadCaption('');
        setUploadProgress(null);
        setUploadOpen(false);
        showToast(videoLink ? 'Video saved to Family Nest' : 'Photo saved to Family Nest', 'success');
      } catch (err) {
        setUploadProgress(null);
        setUploadError(formatUploadError(err, videoLink ? 'video' : 'photo'));
      }
      return;
    }

    setUploadProgress(3);
    let currentKind: 'photo' | 'video' = 'photo';
    let savedCount = 0;
    const remaining = [...pendingFiles];

    try {
      for (let i = 0; i < pendingFiles.length; i += 1) {
        const p = pendingFiles[i];
        currentKind = p.type;
        const mimeType = inferContentType(p.file, p.type);
        const videoMeta = p.type === 'video' ? await readVideoMetadata(p.file) : { aspect: 'landscape' as const };

        const url = await uploadMediaFile(p.file, (pct) => {
          const overall = Math.round(((i + pct / 100) / pendingFiles.length) * 95);
          setUploadProgress(Math.max(5, overall));
        });

        await addUploadedMemory({
          type: p.type,
          src: url,
          aspect: videoMeta.aspect,
          title: uploadTitle.trim() || p.title || (p.type === 'video' ? 'Shared video' : 'Shared photo'),
          caption: uploadCaption.trim() || p.caption || '',
          fileType: mimeType,
          fileSizeMb: Math.max(0.1, Number((p.file.size / (1024 * 1024)).toFixed(1))),
          ...(typeof videoMeta.durationSec === 'number' ? { durationSec: videoMeta.durationSec } : {}),
          albumIds: uploadAlbumId ? [uploadAlbumId] : [],
          isFavorite: false,
          offlineStatus: 'downloaded',
          locationLabel: '',
        });

        revokePreview(p.previewUrl);
        remaining.shift();
        savedCount += 1;
      }

      setPendingFiles([]);
      setUploadCaption('');
      setUploadTitle('');
      setUploadUrl('');
      setUploadProgress(null);
      setUploadOpen(false);
      showToast(
        savedCount === 1
          ? currentKind === 'video'
            ? 'Video uploaded successfully'
            : 'Photo uploaded successfully'
          : `${savedCount} items uploaded successfully`,
        'success'
      );
    } catch (err) {
      setPendingFiles(remaining);
      setUploadProgress(null);
      setUploadError(formatUploadError(err, currentKind));
    }
  };

  const activeAlbum = albums.find((a) => a.id === selectedAlbumId) ?? null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            {activeAlbum ? activeAlbum.name : 'Family Memories'}
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            {activeAlbum
              ? `${filteredMemories.length} items · ${activeAlbum.description || 'Shared album'}`
              : `${memories.length} memories · ${memories.filter((m) => m.offlineStatus === 'downloaded').length} saved offline`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeAlbum ? (
            <>
              <PrimaryButton variant="secondary" onClick={() => openEditAlbum(activeAlbum)}>
                <Pencil className="w-4 h-4" />
                Edit Album
              </PrimaryButton>
              <PrimaryButton variant="secondary" onClick={() => setSelectedAlbumId(null)}>
                All Albums
              </PrimaryButton>
            </>
          ) : (
            <>
              <PrimaryButton variant="secondary" onClick={openCreateAlbum}>
                <FolderPlus className="w-4 h-4" />
                New Album
              </PrimaryButton>
              <PrimaryButton onClick={() => setUploadOpen(true)}>
                <Upload className="w-4 h-4" />
                Add Memory
              </PrimaryButton>
            </>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      {!activeAlbum && (
        <SegmentedControl<GalleryTab>
          value={tab}
          onChange={(val) => {
            setTab(val);
            setSelectedAlbumId(null);
          }}
          options={[
            { id: 'all', label: 'All', count: memories.length },
            { id: 'photos', label: 'Photos', count: memories.filter((m) => m.type === 'photo').length },
            { id: 'videos', label: 'Videos', count: memories.filter((m) => m.type === 'video').length },
            { id: 'favorites', label: 'Favourites', count: memories.filter((m) => m.isFavorite).length },
            { id: 'albums', label: 'Albums', count: albums.length },
            { id: 'timeline', label: 'By Month' },
            { id: 'offline', label: 'Sync Queue', count: memories.filter((m) => m.offlineStatus !== 'downloaded').length },
          ]}
        />
      )}

      {/* Albums Grid */}
      {tab === 'albums' && !activeAlbum ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {albums.map((alb) => {
            const cover = memories.find((m) => m.id === alb.coverMemoryId) ?? memories[0];
            const items = memories.filter((m) => m.albumIds.includes(alb.id));
            const contributors = Array.from(new Set(items.map((i) => i.uploadedBy)));
            return (
              <div key={alb.id} className="fn-card rounded-2xl overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() => setSelectedAlbumId(alb.id)}
                  className="relative aspect-[4/3] w-full overflow-hidden group text-left"
                >
                  {cover?.type === 'video' ? (
                    <SafeVideoThumb src={cover.src} alt={alb.name} className="w-full h-full" showPlayBadge={false} />
                  ) : (
                    <SafeImage
                      src={cover?.src ?? ''}
                      alt={alb.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white text-xs tabular-nums">
                    {items.length} {items.length === 1 ? 'item' : 'items'} · {contributors.length} contributors
                  </div>
                </button>
                <div className="p-4 flex items-start justify-between gap-3 flex-1">
                  <button type="button" onClick={() => setSelectedAlbumId(alb.id)} className="text-left min-w-0 flex-1">
                    <h3 className="font-display text-base font-semibold text-[var(--fn-text)] truncate">{alb.name}</h3>
                    <p className="text-xs text-[var(--fn-text-muted)] mt-1 line-clamp-2">{alb.description || 'No description'}</p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditAlbum(alb)}
                      aria-label={`Edit ${alb.name}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--fn-text-muted)] hover:bg-[var(--fn-surface-2)] hover:text-[var(--fn-text)]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteAlbumTarget(alb)}
                      aria-label={`Delete ${alb.name}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--fn-text-muted)] hover:bg-[var(--fn-surface-2)] hover:text-[#b33a2b]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : tab === 'offline' && !activeAlbum ? (
        <div className="space-y-4">
          <DemoNote text="Your family media is synced with the cloud. Offline flags below are saved locally in this browser to help you track which items you want ready offline." />
          {filteredMemories.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6" />}
              title="Everything saved offline"
              description="All shared family memories are currently marked available offline in this browser."
            />
          ) : (
            <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
              {filteredMemories.map((mem) => (
                <div key={mem.id} className="p-4 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => openMemoryViewer(mem.id)}
                    className="w-16 h-16 rounded-xl overflow-hidden shrink-0"
                  >
                    {mem.type === 'video' ? (
                      <SafeVideoThumb src={mem.src} alt={mem.title} className="w-full h-full" showPlayBadge={false} />
                    ) : (
                      <SafeImage src={mem.src} alt={mem.title} className="w-full h-full object-cover" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-[var(--fn-text)] truncate">{mem.title}</div>
                    <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                      {mem.fileType} · {mem.fileSizeMb} MB ·{' '}
                      {mem.offlineStatus === 'downloading' ? 'Downloading…' : 'Pending download'}
                    </div>
                  </div>
                  <PrimaryButton
                    variant="secondary"
                    className="min-h-[38px] text-xs px-3"
                    onClick={() => {
                      updateMemoryOfflineStatus(mem.id, 'downloaded');
                      showToast(`${mem.title} marked available offline`, 'success');
                    }}
                  >
                    <CloudDownload className="w-3.5 h-3.5" />
                    Save Offline
                  </PrimaryButton>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'timeline' && !activeAlbum ? (
        <div className="space-y-8">
          {groupedByMonth.map(([month, items]) => (
            <section key={month} className="space-y-3">
              <SectionHeading title={month} subtitle={`${items.length} memories`} />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {items.map((mem) => (
                  <MemoryCard
                    key={mem.id}
                    mem={mem}
                    uploaderName={memberById(mem.uploadedBy)?.firstName ?? 'Family'}
                    onOpen={() => openMemoryViewer(mem.id)}
                    onFavorite={() => toggleFavoriteMemory(mem.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMemories.length === 0 ? (
            <EmptyState
              icon={<ImagePlus className="w-6 h-6" />}
              title="No memories here yet"
              description="Try another filter or add a new photo or video from your device."
              action={<PrimaryButton onClick={() => setUploadOpen(true)}>Add Memory</PrimaryButton>}
            />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {filteredMemories.map((mem, idx) => (
                <MemoryCard
                  key={mem.id}
                  mem={mem}
                  featured={tab === 'all' && !activeAlbum && idx === 0}
                  uploaderName={memberById(mem.uploadedBy)?.firstName ?? 'Family'}
                  onOpen={() => openMemoryViewer(mem.id)}
                  onFavorite={() => toggleFavoriteMemory(mem.id)}
                  albumAction={
                    activeAlbum
                      ? () => {
                          toggleMemoryInAlbum(mem.id, activeAlbum.id);
                          showToast(`Removed from ${activeAlbum.name}`, 'default');
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Album Sheet */}
      <BottomSheet
        open={albumSheetOpen}
        onClose={() => setAlbumSheetOpen(false)}
        title={editingAlbum ? 'Edit Album' : 'Create Album'}
        subtitle="Organise shared photos and videos for the family."
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Album Name</label>
            <input
              type="text"
              value={albumName}
              onChange={(e) => setAlbumName(e.target.value)}
              placeholder="e.g. Autumn Weekends"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] focus:outline-none focus:border-[var(--fn-accent)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Description (optional)</label>
            <textarea
              rows={2}
              value={albumDesc}
              onChange={(e) => setAlbumDesc(e.target.value)}
              placeholder="Short note about this collection"
              className="w-full p-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)] focus:outline-none focus:border-[var(--fn-accent)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-2">Album Cover</label>
            <div className="grid grid-cols-4 gap-2">
              {memories.slice(0, 8).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAlbumCoverId(m.id)}
                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                    albumCoverId === m.id ? 'border-[var(--fn-accent)] scale-[0.97]' : 'border-transparent'
                  }`}
                >
                  {m.type === 'video' ? (
                    <SafeVideoThumb src={m.src} alt={m.title} className="w-full h-full" showPlayBadge={false} />
                  ) : (
                    <SafeImage src={m.src} alt={m.title} className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <PrimaryButton variant="secondary" onClick={() => setAlbumSheetOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton onClick={saveAlbum}>{editingAlbum ? 'Save Changes' : 'Create Album'}</PrimaryButton>
          </div>
        </div>
      </BottomSheet>

      {/* Delete Album Confirm */}
      <ConfirmDialog
        open={Boolean(deleteAlbumTarget)}
        title={`Delete “${deleteAlbumTarget?.name ?? ''}”?`}
        description="Photos and videos inside this album will remain safely in your Family Memories gallery."
        confirmLabel="Delete Album"
        destructive
        onCancel={() => setDeleteAlbumTarget(null)}
        onConfirm={() => {
          if (deleteAlbumTarget) {
            deleteAlbum(deleteAlbumTarget.id);
            if (selectedAlbumId === deleteAlbumTarget.id) setSelectedAlbumId(null);
          }
        }}
      />

      {/* Upload Memories Sheet */}
      <BottomSheet
        open={uploadOpen}
        onClose={() => {
          if (uploadProgress !== null) return;
          setUploadOpen(false);
          setUploadError('');
        }}
        title="Add Photo or Video"
        subtitle="Pick a photo or video from your phone (videos up to 250 MB)."
      >
        <div className="space-y-4">
          {uploadError && (
            <div className="p-3.5 rounded-2xl bg-[#b33a2b]/10 border border-[#b33a2b]/25 text-sm text-[#a62d1e] dark:text-[#ffb0a6] leading-snug">
              {uploadError}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,.mp4,.mov,.m4v,.webm,.3gp"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploadProgress !== null}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-7 rounded-[24px] border-2 border-dashed border-[var(--fn-border-strong)] bg-[var(--fn-surface-2)]/60 flex flex-col items-center justify-center gap-2 hover:border-[var(--fn-accent)] disabled:opacity-50 transition-colors fn-tap"
          >
            <ImagePlus className="w-7 h-7 text-[var(--fn-accent)]" />
            <span className="text-base font-semibold text-[var(--fn-text)]">Choose Photos or Videos</span>
            <span className="text-sm text-[var(--fn-text-muted)]">Tap here to pick from your gallery</span>
          </button>

          {pendingFiles.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5">
              {pendingFiles.map((item) => (
                <div key={item.id} className="relative aspect-square rounded-2xl overflow-hidden bg-[var(--fn-surface-2)]">
                  {item.type === 'video' ? (
                    <div className="w-full h-full relative">
                      <video
                        src={`${item.previewUrl}#t=0.1`}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1 flex items-center gap-1 text-white text-[11px]">
                        <Film className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{(item.file.size / (1024 * 1024)).toFixed(1)} MB</span>
                      </div>
                    </div>
                  ) : (
                    <img src={item.previewUrl} alt={item.title} className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    disabled={uploadProgress !== null}
                    onClick={() => {
                      revokePreview(item.previewUrl);
                      setPendingFiles((prev) => prev.filter((p) => p.id !== item.id));
                    }}
                    aria-label="Remove selected file"
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center disabled:opacity-40"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--fn-text-secondary)] mb-1.5">Or paste a photo or video link</label>
            <input
              type="url"
              value={uploadUrl}
              onChange={(e) => setUploadUrl(e.target.value)}
              placeholder="https://…"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-[15px] text-[var(--fn-text)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Title</label>
              <input
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Memory title"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Destination Album</label>
              <select
                value={uploadAlbumId}
                onChange={(e) => setUploadAlbumId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
              >
                <option value="">No specific album</option>
                {albums.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Caption</label>
            <input
              type="text"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              placeholder="Write a short memory note…"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm text-[var(--fn-text)]"
            />
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[var(--fn-text-secondary)] tabular-nums">
                <span>Uploading to cloud…</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--fn-surface-2)] overflow-hidden">
                <div
                  className="h-full bg-[var(--fn-accent)] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-3">
            <PrimaryButton variant="secondary" disabled={uploadProgress !== null} onClick={() => setUploadOpen(false)}>
              Close
            </PrimaryButton>
            <PrimaryButton disabled={uploadProgress !== null} onClick={startRealUpload}>
              {uploadProgress !== null ? 'Uploading…' : `Save Memory${pendingFiles.length > 0 ? ` (${pendingFiles.length})` : ''}`}
            </PrimaryButton>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};

const MemoryCard: React.FC<{
  mem: MemoryItem;
  featured?: boolean;
  uploaderName: string;
  onOpen: () => void;
  onFavorite: () => void;
  albumAction?: () => void;
}> = ({ mem, featured, uploaderName, onOpen, onFavorite, albumAction }) => (
  <div
    className={`group relative rounded-2xl overflow-hidden fn-card ${
      featured ? 'col-span-2 aspect-[16/9] md:aspect-[21/9]' : mem.aspect === 'portrait' ? 'aspect-[3/4]' : 'aspect-[4/3]'
    }`}
  >
    <button type="button" onClick={onOpen} className="absolute inset-0 w-full h-full text-left">
      {mem.type === 'video' ? (
        <SafeVideoThumb src={mem.src} alt={mem.title} className="w-full h-full" />
      ) : (
        <SafeImage
          src={mem.src}
          alt={mem.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent pointer-events-none" />
    </button>

    {/* Top subtle actions */}
    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
      {albumAction && (
        <button
          type="button"
          onClick={albumAction}
          aria-label="Remove from album"
          className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/65 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <button
        type="button"
        onClick={onFavorite}
        aria-label={mem.isFavorite ? 'Remove favourite' : 'Add to favourites'}
        className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/65 transition-colors"
      >
        <Heart className={`w-4 h-4 ${mem.isFavorite ? 'fill-white text-white' : ''}`} />
      </button>
    </div>

    <div className="absolute bottom-3 left-3.5 right-3.5 pointer-events-none">
      <div className="text-sm font-medium text-white truncate">{mem.title}</div>
      <div className="flex items-center gap-1.5 text-[11px] text-white/80 mt-0.5 tabular-nums truncate">
        <span>{uploaderName}</span>
        <span>·</span>
        <Eye className="w-3 h-3 shrink-0" />
        <span>{mem.viewers.length}</span>
        {mem.type === 'video' && (
          <>
            <span>·</span>
            <span>{formatDuration(mem.durationSec ?? 0)}</span>
          </>
        )}
        {mem.offlineStatus !== 'downloaded' && (
          <>
            <span>·</span>
            <span>{mem.offlineStatus === 'downloading' ? 'Syncing' : 'Online'}</span>
          </>
        )}
      </div>
    </div>
  </div>
);
