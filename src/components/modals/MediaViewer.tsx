import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Eye,
  Heart,
  Info,
  MessageCircle,
  Pause,
  Play,
  Send,
  Share2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import { Avatar, ConfirmDialog, SafeImage } from '../ui/Primitives';

const QUICK_REACTIONS = ['❤️', '✨', '🌅', '🙏', '🌿', '⛵'];

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export const MediaViewer: React.FC = () => {
  const {
    memories,
    albums,
    members,
    selectedMemoryId,
    closeMemoryViewer,
    openMemoryViewer,
    toggleFavoriteMemory,
    toggleMemoryReaction,
    addMemoryComment,
    updateMemoryOfflineStatus,
    deleteMemory,
    showToast,
  } = useFamilyNest();

  const [panel, setPanel] = useState<'none' | 'info' | 'comments'>('none');
  const [zoom, setZoom] = useState(1);
  const [commentText, setCommentText] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const index = memories.findIndex((m) => m.id === selectedMemoryId);
  const memory = index >= 0 ? memories[index] : null;

  useEffect(() => {
    setZoom(1);
    setIsPlaying(false);
    setVideoTime(0);
  }, [selectedMemoryId]);

  useEffect(() => {
    if (!memory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMemoryViewer();
      if (e.key === 'ArrowRight' && index < memories.length - 1) openMemoryViewer(memories[index + 1].id);
      if (e.key === 'ArrowLeft' && index > 0) openMemoryViewer(memories[index - 1].id);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [memory, index, memories, closeMemoryViewer, openMemoryViewer]);

  useEffect(() => {
    if (!isPlaying || !memory || memory.type !== 'video') return;
    const dur = memory.durationSec ?? 42;
    const timer = window.setInterval(() => {
      setVideoTime((t) => {
        if (t + 1 >= dur) {
          setIsPlaying(false);
          return 0;
        }
        return t + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, memory]);

  if (!memory) return null;

  const memberById = (id: string) => members.find((m) => m.id === id);
  const uploader = memberById(memory.uploadedBy);
  const memAlbums = albums.filter((a) => memory.albumIds.includes(a.id));
  const duration = memory.durationSec ?? 42;

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addMemoryComment(memory.id, commentText);
    setCommentText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05070c] text-white flex flex-col lg:flex-row animate-fade-in">
      {/* Main Media Canvas */}
      <div className="relative flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 bg-gradient-to-b from-black/75 to-transparent">
          <button
            type="button"
            onClick={closeMemoryViewer}
            aria-label="Close viewer"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="min-w-0 text-center">
            <div className="text-sm font-medium truncate">{memory.title}</div>
            <div className="text-[11px] text-white/65 tabular-nums truncate">
              {uploader?.firstName ?? 'Family'} · {formatDateTime(memory.originalDate)}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setZoom((z) => (z > 1 ? 1 : 1.75))}
              aria-label="Toggle zoom"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
            >
              {zoom > 1 ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete memory"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-white/10 text-white/80 hover:text-red-300 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Image / Video frame */}
        <div className="relative flex-1 flex items-center justify-center overflow-hidden px-4 select-none">
          <button
            type="button"
            disabled={index <= 0}
            onClick={() => openMemoryViewer(memories[index - 1].id)}
            aria-label="Previous memory"
            className="hidden sm:flex absolute left-4 z-10 min-h-[44px] min-w-[44px] rounded-full bg-black/45 backdrop-blur-md items-center justify-center hover:bg-black/70 disabled:opacity-25 transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 1.75))}
            className="max-h-full max-w-full transition-transform duration-200 flex items-center justify-center cursor-zoom-in"
            style={{ transform: `scale(${zoom})` }}
          >
            <SafeImage
              src={memory.src}
              alt={memory.title}
              loading="eager"
              className="max-h-[68vh] lg:max-h-[78vh] w-auto max-w-full object-contain rounded-lg"
            />
          </div>

          <button
            type="button"
            disabled={index >= memories.length - 1}
            onClick={() => openMemoryViewer(memories[index + 1].id)}
            aria-label="Next memory"
            className="hidden sm:flex absolute right-4 z-10 min-h-[44px] min-w-[44px] rounded-full bg-black/45 backdrop-blur-md items-center justify-center hover:bg-black/70 disabled:opacity-25 transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Caption, Video Timeline & Bottom Action Bar */}
        <div className="relative z-20 px-4 md:px-6 pb-5 pt-4 bg-gradient-to-t from-black/90 via-black/70 to-transparent space-y-3">
          {memory.type === 'video' && (
            <div className="max-w-xl mx-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <span className="text-[11px] tabular-nums text-white/75 w-9">
                0:{String(videoTime).padStart(2, '0')}
              </span>
              <input
                type="range"
                min={0}
                max={duration}
                value={videoTime}
                onChange={(e) => setVideoTime(Number(e.target.value))}
                className="flex-1 accent-white"
              />
              <span className="text-[11px] tabular-nums text-white/75 w-9 text-right">
                0:{String(duration).padStart(2, '0')}
              </span>
            </div>
          )}

          {memory.caption && (
            <p className="text-sm text-white/85 max-w-2xl mx-auto text-center leading-relaxed">
              {memory.caption}
            </p>
          )}

          <div className="flex items-center justify-center gap-1.5 sm:gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => toggleFavoriteMemory(memory.id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                memory.isFavorite ? 'bg-white text-black' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${memory.isFavorite ? 'fill-current' : ''}`} />
              Favourite
            </button>

            <button
              type="button"
              onClick={() => setPanel((p) => (p === 'info' ? 'none' : 'info'))}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors tabular-nums ${
                panel === 'info' ? 'bg-white text-black' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Eye className="w-4 h-4" />
              {memory.viewers.length} Viewed · Info
            </button>

            <button
              type="button"
              onClick={() => setPanel((p) => (p === 'comments' ? 'none' : 'comments'))}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors tabular-nums ${
                panel === 'comments' ? 'bg-white text-black' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              {memory.comments.length}
            </button>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(memory.src).catch(() => {});
                showToast('Media link copied', 'success');
              }}
              className="min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>

            <button
              type="button"
              onClick={() => {
                const next = memory.offlineStatus === 'downloaded' ? 'pending' : 'downloaded';
                updateMemoryOfflineStatus(memory.id, next);
                showToast(
                  next === 'downloaded' ? 'Saved for offline viewing' : 'Removed offline copy',
                  'success'
                );
              }}
              className="min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <CloudDownload className="w-4 h-4" />
              {memory.offlineStatus === 'downloaded' ? 'Offline' : 'Save Offline'}
            </button>
          </div>
        </div>
      </div>

      {/* Details / Viewer Coverage / Comments Drawer */}
      {panel !== 'none' && (
        <aside className="w-full lg:w-[370px] max-h-[55vh] lg:max-h-full bg-[#11151d] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col animate-sheet-in overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-sm font-semibold">
              {panel === 'info' ? <Info className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
              {panel === 'info' ? 'Details & Viewer Coverage' : 'Reactions & Comments'}
            </div>
            <button
              type="button"
              onClick={() => setPanel('none')}
              className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center hover:bg-white/10"
              aria-label="Close details panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto flex-1 space-y-6">
            {panel === 'info' ? (
              <>
                <div className="space-y-3 text-xs">
                  <DetailRow label="Uploaded by" value={uploader?.name ?? 'Family member'} />
                  <DetailRow label="Upload date" value={formatDateTime(memory.uploadedAt)} />
                  <DetailRow label="Original date" value={formatDateTime(memory.originalDate)} />
                  <DetailRow label="File type" value={memory.fileType} />
                  <DetailRow label="File size" value={`${memory.fileSizeMb} MB`} />
                  <DetailRow label="Location" value={memory.locationLabel ?? 'Not recorded'} />
                  <DetailRow
                    label="Albums"
                    value={memAlbums.length > 0 ? memAlbums.map((a) => a.name).join(', ') : 'None'}
                  />
                  <DetailRow
                    label="Offline status"
                    value={
                      memory.offlineStatus === 'downloaded'
                        ? 'Available locally'
                        : memory.offlineStatus === 'downloading'
                        ? 'Downloading'
                        : 'Pending sync'
                    }
                  />
                </div>

                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div>
                    <div className="text-sm font-medium tabular-nums">
                      Viewed by {memory.viewers.length} of {members.length} family members
                    </div>
                    <p className="text-[11px] text-white/55 mt-0.5">
                      Live viewing log synced in Firestore. Opening this media records your visit timestamp.
                    </p>
                  </div>

                  <div className="divide-y divide-white/8">
                    {memory.viewers.map((v) => {
                      const member = memberById(v.memberId);
                      if (!member) return null;
                      return (
                        <div key={v.memberId} className="py-3 flex items-center gap-3">
                          <Avatar member={member} size="sm" className="ring-[#11151d]" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium truncate">{member.name}</div>
                            <div className="text-[11px] text-white/55 tabular-nums mt-0.5">
                              First: {formatDateTime(v.firstViewedAt)} · Last: {formatDateTime(v.lastViewedAt)}
                            </div>
                          </div>
                          <span className="text-[11px] text-white/60 tabular-nums shrink-0">
                            {v.viewCount}×
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-white/65">React</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {QUICK_REACTIONS.map((emoji) => {
                      const count = memory.reactions.filter((r) => r.emoji === emoji).length;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => toggleMemoryReaction(memory.id, emoji)}
                          className={`min-h-[38px] px-3 rounded-xl text-sm inline-flex items-center gap-1.5 transition-colors ${
                            count > 0 ? 'bg-white/20 text-white' : 'bg-white/8 hover:bg-white/15'
                          }`}
                        >
                          <span>{emoji}</span>
                          {count > 0 && <span className="text-xs tabular-nums">{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div className="text-xs font-medium text-white/65">Comments ({memory.comments.length})</div>
                  {memory.comments.length === 0 ? (
                    <p className="text-xs text-white/50">No comments yet. Leave a note for the family.</p>
                  ) : (
                    <div className="space-y-4">
                      {memory.comments.map((c) => {
                        const author = memberById(c.memberId);
                        return (
                          <div key={c.id} className="flex items-start gap-3">
                            {author && <Avatar member={author} size="xs" className="ring-[#11151d] mt-0.5" />}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium text-white">
                                {author?.firstName ?? 'Family'}{' '}
                                <span className="font-normal text-white/50 tabular-nums ml-1">
                                  {formatDateTime(c.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-white/85 mt-1 leading-relaxed">{c.text}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {panel === 'comments' && (
            <form onSubmit={handleSubmitComment} className="p-4 border-t border-white/10 flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/10 text-sm text-white placeholder:text-white/45 focus:outline-none focus:ring-1 focus:ring-white/40"
              />
              <button
                type="submit"
                aria-label="Send comment"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-white text-black flex items-center justify-center hover:bg-white/90 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </aside>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete memory?"
        description="This removes the item from your shared family gallery."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteMemory(memory.id)}
      />
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4">
    <span className="text-white/50 shrink-0">{label}</span>
    <span className="text-white/90 text-right tabular-nums">{value}</span>
  </div>
);
