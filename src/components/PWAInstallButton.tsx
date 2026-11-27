import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install SYNCDD SiteGuard app"
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] md:min-h-[40px] text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer'
            : 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl active:scale-[0.98] transition-all cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5 text-slate-700 shrink-0" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install on iPhone or iPad"
          className={
            compact
              ? 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] md:min-h-[40px] text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer'
              : 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl active:scale-[0.98] transition-all cursor-pointer'
          }
        >
          <Smartphone className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
          <span className={compact ? 'hidden sm:inline' : ''}>Add to Home</span>
        </button>

        <AnimatePresence>
          {showIOSGuide && (
            <div
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 no-print"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowIOSGuide(false)}
                className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
                className="relative z-10 w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl bg-white p-5 pb-safe shadow-xl border border-slate-200 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="ios-install-title"
                    className="text-base font-display font-semibold text-slate-900"
                  >
                    Install SYNCDD SiteGuard
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="Close guide"
                    className="p-2 -mr-2 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  1. Tap the <strong className="font-semibold text-slate-900">Share</strong> button
                  in Safari&apos;s toolbar.
                  <br />
                  2. Scroll down and tap{' '}
                  <strong className="font-semibold text-slate-900">Add to Home Screen</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-sm font-semibold text-white active:scale-[0.98] transition-all cursor-pointer"
                >
                  Done
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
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
      className="fixed bottom-18 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg border border-slate-700 no-print"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
      <span>Offline Mode · Saved rules &amp; site log stay available</span>
    </div>
  );
};
