'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const DISMISS_KEY = 'push_dismissed';
const HAS_PREDICTED_KEY = 'flipseer_has_predicted';
const DISMISS_DAYS = 14;

function track(name: string) {
  try {
    const w = window as any;
    if (typeof w.gtag === 'function') w.gtag('event', name);
  } catch (_) {}
}

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer as ArrayBuffer;
}

export default function PushNotificationPrompt() {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    if (Notification.permission === 'denied') return;

    try {
      const d = localStorage.getItem(DISMISS_KEY);
      if (d && Date.now() - Number(d) < DISMISS_DAYS * 24 * 60 * 60 * 1000) return;
    } catch (_) {}

    let cancelled = false;

    // Show only if not already subscribed and the install banner is not on screen
    const tryShow = async (attempt = 0) => {
      if (cancelled) return;
      try {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (existing) return;
      } catch (_) { return; }

      if (document.querySelector('[data-pwa-prompt]')) {
        // One banner at a time: wait for the install banner to go away
        if (attempt < 12) timers.current.push(setTimeout(() => tryShow(attempt + 1), 5000));
        return;
      }
      setShow(true);
      track('push_prompt_shown');
    };

    const onPredictionSaved = () => {
      try { localStorage.setItem(HAS_PREDICTED_KEY, '1'); } catch (_) {}
      timers.current.push(setTimeout(() => tryShow(), 9000));
    };

    window.addEventListener('flipseer:prediction-saved', onPredictionSaved);

    // Returning users who have predicted before
    try {
      if (localStorage.getItem(HAS_PREDICTED_KEY) === '1') {
        timers.current.push(setTimeout(() => tryShow(), 25000));
      }
    } catch (_) {}

    return () => {
      cancelled = true;
      window.removeEventListener('flipseer:prediction-saved', onPredictionSaved);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  const dismiss = () => {
    setShow(false);
    track('push_prompt_dismissed');
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (_) {}
  };

  const handleEnable = async () => {
    setLoading(true);
    try {
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        console.error('VAPID public key not set');
        setShow(false);
        return;
      }

      // Check sign-in first, so we never ask for permission we cannot use
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setShow(false);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        track('push_permission_denied');
        dismiss();
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          user_id: session.user.id,
        }),
      });

      if (res.ok) {
        track('push_subscribed');
        setShow(false);
      }
    } catch (err) {
      console.error('Push subscribe error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: 'calc(20px + env(safe-area-inset-bottom, 0px))',
      left: '50%',
      transform: 'translateX(-50%)',
      width: 'calc(100% - 32px)',
      maxWidth: 420,
      backgroundColor: '#0D2B14',
      border: '1px solid #2E9E5E',
      borderRadius: 14,
      padding: '16px 18px',
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      zIndex: 1000,
      boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
      fontFamily: 'Arial, sans-serif',
    }}>
      <div style={{ fontSize: 28, flexShrink: 0 }}>🔔</div>
      <div style={{ flex: 1 }}>
        <div style={{ color: 'white', fontWeight: 700, fontSize: 14, marginBottom: 2 }}>
          Get match alerts
        </div>
        <div style={{ color: '#8895A3', fontSize: 12 }}>
          A reminder before kickoff, and a ping when your result is in.
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
        <button
          onClick={handleEnable}
          disabled={loading}
          style={{
            backgroundColor: '#1A7A4A',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            padding: '8px 14px',
            fontSize: 13,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Enabling…' : 'Enable'}
        </button>
        <button
          onClick={dismiss}
          style={{
            backgroundColor: 'transparent',
            color: '#6B7280',
            border: 'none',
            fontSize: 11,
            cursor: 'pointer',
            padding: '2px 0',
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
