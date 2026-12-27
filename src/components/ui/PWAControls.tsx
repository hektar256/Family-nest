import React, { useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { BottomSheet, PrimaryButton } from './Primitives';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <PrimaryButton onClick={() => { void install(); }} className={className}>
        <Download className="w-4 h-4" />
        Install Family Nest
      </PrimaryButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <PrimaryButton
          variant="secondary"
          onClick={() => setShowIOSGuide(true)}
          className={className}
        >
          <Share className="w-4 h-4" />
          Install on iPhone / iPad
        </PrimaryButton>

        <BottomSheet
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Install Family Nest"
          subtitle="Add it to your Home Screen in two taps."
          maxWidthClass="max-w-sm"
        >
          <div className="space-y-4 text-sm text-[var(--fn-text-secondary)] leading-relaxed">
            <div className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-[var(--fn-accent-soft)] text-[var(--fn-accent)] text-xs font-semibold flex items-center justify-center shrink-0">
                1
              </span>
              <p>
                Tap the <strong className="text-[var(--fn-text)]">Share</strong> button in Safari&apos;s toolbar.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-[var(--fn-accent-soft)] text-[var(--fn-accent)] text-xs font-semibold flex items-center justify-center shrink-0">
                2
              </span>
              <p>
                Scroll down and tap <strong className="text-[var(--fn-text)]">Add to Home Screen</strong>.
              </p>
            </div>
            <PrimaryButton className="w-full mt-2" onClick={() => setShowIOSGuide(false)}>
              Got it
            </PrimaryButton>
          </div>
        </BottomSheet>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-14 lg:top-4 left-1/2 -translate-x-1/2 z-[65] px-4 py-2 rounded-full fn-glass-sheet text-xs font-medium text-[var(--fn-text)] flex items-center gap-2 shadow-lg animate-sheet-in"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#d97706]" />
      <span>Offline — using cached app files</span>
    </div>
  );
};
