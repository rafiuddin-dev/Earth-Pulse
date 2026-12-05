import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  fallbackAction?: () => void;
  fallbackLabel?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  fallbackAction,
  fallbackLabel = 'Log Footprint',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (!fallbackAction) return null;
    return (
      <button
        type="button"
        onClick={fallbackAction}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2] whitespace-nowrap shrink-0"
      >
        {fallbackLabel}
      </button>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2] whitespace-nowrap shrink-0"
        >
          <Share className="h-4 w-4" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#1B4332]/15 bg-white p-6 shadow-xl dark:border-[#74C69D]/20 dark:bg-[#111E18]">
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="ios-install-title"
                  className="text-lg font-semibold text-[#111B16] dark:text-[#ECF3EE]"
                >
                  Install Earth Pulse on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#4B5E54] hover:bg-[#D8F3DC]/50 dark:text-[#A3B8AD] dark:hover:bg-[#1B4332]/50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#4B5E54] dark:text-[#B7C9BF]">
                <li>1. Tap the Share button in the Safari toolbar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Tap Add to launch Earth Pulse full-screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (!fallbackAction) return null;

  return (
    <button
      type="button"
      onClick={fallbackAction}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2] whitespace-nowrap shrink-0"
    >
      {fallbackLabel}
    </button>
  );
};
