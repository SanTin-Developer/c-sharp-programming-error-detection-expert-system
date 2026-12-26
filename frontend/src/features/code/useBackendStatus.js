import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '@/shared/request.js';

const CHECK_EVERY = 10_000; // ms between health checks

/**
 * The real connection state of the Flask backend: 'checking', 'online' or 'offline'.
 * It asks GET /api/health when the page opens, when the window gets focus, and every 10 seconds.
 * `check()` asks again right away and resolves to true when the backend answered.
 */
export function useBackendStatus() {
  const [status, setStatus] = useState('checking');
  const active = useRef(null);

  const check = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    try {
      await request('health', { signal: controller.signal });
      if (controller.signal.aborted) return false;
      setStatus('online');
      return true;
    } catch {
      if (controller.signal.aborted) return false;
      setStatus('offline');
      return false;
    }
  }, []);

  useEffect(() => {
    // Ask right away; the answer arrives asynchronously.
    // eslint-disable-next-line react/set-state-in-effect
    check();
    const timer = setInterval(check, CHECK_EVERY);
    const onFocus = () => check();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      active.current?.abort();
    };
  }, [check]);

  return { status, check };
}
