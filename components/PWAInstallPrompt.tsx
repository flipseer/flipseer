'use client';
import { useState, useEffect, useRef } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'pwa_dismissed';
const HAS_PREDICTED_KEY = 'flipseer_has_predicted';
const DISMISS_DAYS = 14;

// Anonymous product event for Google Analytics (no-op if GA has not loaded)
function track(name: string) {
  try {
    const w = window as any;
    if (typeof w.gtag === 'function') w.gtag('event', name);
  } catch (_) {}
}

function isIosSafari() {
  const ua = window.navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua);
  const webkit = /WebKit/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return iOS && webkit;
}

export default function PWAInstallPrompt() {
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    // Already installed or running as an app
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if ((window.navigator as any).standalone) return;

    // Dismissed recently
    try {
      const d = localStorage.getItem(DISMISS_KEY);
      if (d && Date.now() - Number(d) < DISMISS_DAYS * 24 * 60 * 60 * 1000) return;
    } catch (_) {}

    const iosSafari = isIosSafari();
    setIos(iosSafari);

    const maybeShow = (delayMs: number) => {
      // Android/desktop need the browser's install event; iPhone Safari uses manual steps
      setTimeout(() => {
        if (deferred.current || iosSafari) {
          setShow(true);
          track('pwa_prompt_shown');
        }
      }, delayMs);
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BeforeInstallPromptEvent;
    };

    // The right moment: right after the user saves a prediction
    const onPredictionSaved = () => {
      try { localStorage.setItem(HAS_PREDICTED_KEY, '1'); } catch (_) {}
      maybeShow(5000);
    };

    const onInstalled = () => {
      setShow(false);
      track('pwa_installed');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('flipseer:prediction-saved', onPredictionSaved);
    window.addEventListener('appinstalled', onInstalled);

    // Returning users who have predicted before see it once, after they settle in
    let returning: ReturnType<typeof setTimeout> | undefined;
    try {
      if (localStorage.getItem(HAS_PREDICTED_KEY) === '1') {
        returning = setTimeout(() => {
          if (deferred.current || iosSafari) {
            setShow(true);
            track('pwa_prompt_shown');
          }
        }, 15000);
      }
    } catch (_) {}

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('flipseer:prediction-saved', onPredictionSaved);
      window.removeEventListener('appinstalled', onInstalled);
      if (returning) clearTimeout(returning);
    };
  }, []);

  const handleInstall = async () => {
    const p = deferred.current;
    if (!p) return;
    await p.prompt();
    const { outcome } = await p.userChoice;
    track(outcome === 'accepted' ? 'pwa_install_accepted' : 'pwa_install_declined');
    deferred.current = null;
    setShow(false);
  };

  const handleDismiss = () => {
    setShow(false);
    track('pwa_prompt_dismissed');
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (_) {}
  };

  if (!show) return null;

  return (
    <>
      <style>{`
        @keyframes slideUp{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:translateY(0)}}
      `}</style>
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        zIndex: 800,
        backgroundColor: '#0D2B14',
        borderTop: '2px solid #2E9E5E',
        padding: '16px 20px',
        paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', gap: 12,
        boxShadow: '0 -4px 24px rgba(0,0,0,0.4)',
        animation: 'slideUp 0.4s ease',
        flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 10,
            backgroundColor: '#2E9E5E',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, flexShrink: 0,
          }}>
            ⚽
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 2 }}>
              Your pick is locked in. Keep Flipseer one tap away.
            </div>
            <div style={{ fontSize: 12, color: '#8895A3' }}>
              {ios
                ? 'Tap Share, then "Add to Home Screen".'
                : 'Add it to your home screen for quick picks and results.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button onClick={handleDismiss} style={{
            backgroundColor: 'transparent', color: '#6B7280',
            border: '1px solid #1A3A1A', borderRadius: 8,
            padding: '8px 14px', fontSize: 13, cursor: 'pointer',
            fontWeight: 600,
          }}>
            {ios ? 'Got it' : 'Not now'}
          </button>
          {!ios && (
            <button onClick={handleInstall} style={{
              backgroundColor: '#2E9E5E', color: 'white',
              border: 'none', borderRadius: 8,
              padding: '8px 16px', fontSize: 13, cursor: 'pointer',
              fontWeight: 700, boxShadow: '0 0 16px rgba(46,158,94,0.4)',
            }}>
              Install →
            </button>
          )}
        </div>
      </div>
    </>
  );
}
