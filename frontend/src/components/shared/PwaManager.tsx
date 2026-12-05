'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaManager() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  const triggerInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <>
      {isOffline && (
        <div
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-50 rounded-xl border border-amber-500/50 bg-amber-950/90 backdrop-blur-xl p-3 text-xs text-amber-100 shadow-2xl flex items-center gap-2.5"
          role="status"
          aria-live="polite"
        >
          <WifiOff className="h-4 w-4 text-amber-300 shrink-0" />
          <span>Offline mode active. Never share OTPs or PINs while reconnecting.</span>
        </div>
      )}

      {installEvent && !dismissed && (
        <div
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl border border-indigo-500/50 bg-card/95 backdrop-blur-xl p-3.5 shadow-2xl flex items-center justify-between gap-3"
          role="region"
          aria-label="Install G.A.U.R.I App"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shrink-0">
              <Smartphone className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">Install G.A.U.R.I App</div>
              <div className="text-[11px] text-muted-foreground truncate">
                Launch from phone or desktop home screen
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button size="sm" onClick={triggerInstall} className="h-8 text-xs">
              <Download className="h-3.5 w-3.5" /> Install
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss install banner"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
