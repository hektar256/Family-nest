// Helpers for reliable photo & video detection, MIME types, metadata, and friendly error messages.

const VIDEO_EXT_MAP: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
  '3g2': 'video/3gpp2',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
  ogv: 'video/ogg',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
};

const IMAGE_EXT_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
  avif: 'image/avif',
  bmp: 'image/bmp',
};

function getExt(nameOrUrl: string): string {
  const clean = nameOrUrl.split('?')[0].split('#')[0];
  const idx = clean.lastIndexOf('.');
  return idx >= 0 ? clean.slice(idx + 1).toLowerCase() : '';
}

export function isVideoFile(file: File): boolean {
  if (file.type && file.type.toLowerCase().startsWith('video/')) return true;
  const ext = getExt(file.name);
  return Boolean(VIDEO_EXT_MAP[ext]);
}

export function isVideoUrl(url: string): boolean {
  const ext = getExt(url);
  return Boolean(VIDEO_EXT_MAP[ext]);
}

export function inferContentType(file: File, kind: 'photo' | 'video'): string {
  const raw = (file.type || '').trim().toLowerCase();
  if (raw.startsWith('video/') || raw.startsWith('image/')) {
    return raw;
  }
  const ext = getExt(file.name);
  if (kind === 'video') {
    return VIDEO_EXT_MAP[ext] ?? 'video/mp4';
  }
  return IMAGE_EXT_MAP[ext] ?? 'image/jpeg';
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function readVideoMetadata(
  file: File
): Promise<{ durationSec?: number; aspect: 'landscape' | 'portrait' | 'wide' }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;

    const finish = (result: { durationSec?: number; aspect: 'landscape' | 'portrait' | 'wide' }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({ aspect: 'landscape' });
    }, 3000);

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : undefined;
      const w = video.videoWidth || 0;
      const h = video.videoHeight || 0;
      let aspect: 'landscape' | 'portrait' | 'wide' = 'landscape';
      if (w > 0 && h > 0) {
        const ratio = w / h;
        if (ratio < 0.85) aspect = 'portrait';
        else if (ratio > 1.9) aspect = 'wide';
      }
      finish({ durationSec: dur, aspect });
    };

    video.onerror = () => finish({ aspect: 'landscape' });
    video.src = objectUrl;
  });
}

export function formatUploadError(err: unknown, fileKind: 'photo' | 'video' = 'video'): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');

  if (code === 'storage/unauthorized' || rawMessage.includes('storage/unauthorized')) {
    return 'Cloud storage blocked this upload. In Firebase Console, open Storage → Rules and publish the rules from storage.rules.';
  }
  if (code === 'storage/unauthenticated' || rawMessage.includes('storage/unauthenticated')) {
    return 'Your sign-in expired. Please sign out and sign back in with Google, then try again.';
  }
  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    rawMessage.includes('bucket-not-found')
  ) {
    return 'Firebase Storage is not turned on yet for this project. Open Firebase Console → Storage and click "Get started".';
  }
  if (code === 'storage/retry-limit-exceeded' || code === 'storage/canceled') {
    return `The ${fileKind} took too long or lost connection. Try a shorter video or connect to Wi-Fi and try again.`;
  }
  if (code === 'storage/quota-exceeded') {
    return 'Your cloud storage space is full. Delete some older videos or upgrade your Firebase storage plan.';
  }
  if (code === 'storage/unknown' || rawMessage.includes('storage/unknown')) {
    return `Could not upload this ${fileKind}. Check that Firebase Storage is enabled in your Firebase Console and that the file is under 250 MB.`;
  }
  if (rawMessage.toLowerCase().includes('network') || rawMessage.toLowerCase().includes('offline')) {
    return 'No internet connection right now. Please reconnect and try again.';
  }
  if (rawMessage.includes('permission') || rawMessage.includes('PERMISSION_DENIED')) {
    return 'Could not save this memory to your family library. Please try signing in again.';
  }
  return `Upload failed: ${rawMessage || 'Please try again with a smaller file or better connection.'}`;
}
