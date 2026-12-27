import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

const ZIP_URL = '/family-nest-github.zip';

export const DownloadZipButton: React.FC = () => {
  const [available, setAvailable] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(ZIP_URL, { method: 'HEAD' })
      .then((res) => {
        if (!active) return;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && (ct.includes('zip') || ct.includes('octet-stream'))) {
          setAvailable(true);
        }
      })
      .catch(() => {
        // Hidden when archive is not hosted (e.g., inside the Android APK)
      });
    return () => {
      active = false;
    };
  }, []);

  if (!available) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(ZIP_URL);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'family-nest-github.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      const a = document.createElement('a');
      a.href = ZIP_URL;
      a.download = 'family-nest-github.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={downloading}
      className="min-h-[44px] px-4 rounded-full fn-btn-accent text-sm font-semibold inline-flex items-center gap-2 fn-tap disabled:opacity-60"
    >
      <Download className="w-4 h-4" />
      <span>{downloading ? 'Preparing ZIP…' : 'Download GitHub ZIP'}</span>
    </button>
  );
};
