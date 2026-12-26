import React, { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../../store/authStore';

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.querySelector(`script[src="${GOOGLE_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not reach Google Identity Services.'));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ onSuccess, onError, text = 'continue_with' }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const { loginWithGoogle } = useAuthStore();
  const containerRef = useRef(null);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    setStatus('loading');

    loadGoogleScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              onError?.('Google Sign-In was cancelled.');
              return;
            }
            setStatus('verifying');
            try {
              const user = await loginWithGoogle(response.credential);
              onSuccess?.(user);
            } catch (err) {
              onError?.(err.friendlyMessage || 'Google authentication failed.');
            } finally {
              if (active) setStatus('ready');
            }
          },
          error_callback: () => {
            onError?.('Google Sign-In popup was closed or cancelled.');
          },
        });
        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: document.documentElement.getAttribute('data-theme') === 'classic-light' ? 'outline' : 'filled_black',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text,
          width: 340,
          logo_alignment: 'left',
        });
        setStatus('ready');
      })
      .catch((err) => {
        if (active) {
          setStatus('error');
          onError?.(err.message);
        }
      });

    return () => {
      active = false;
    };
  }, [clientId, text]);

  if (!clientId) {
    return (
      <div className="rounded-lg border border-dashed border-[#223044] bg-[#101722] px-3 py-2.5 text-center text-[11px] text-[#687386]">
        Google Sign-In is disabled until <span className="font-mono-num text-[#98A3B3]">VITE_GOOGLE_CLIENT_ID</span> is configured.
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="flex justify-center min-h-[44px]" />
      {status === 'verifying' && (
        <p className="text-center text-[11px] text-[#35D0A0]">Verifying Google identity with server…</p>
      )}
    </div>
  );
}
