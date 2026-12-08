import { useCallback, useEffect, useRef, useState } from 'react';
import { TikTokStatus, VisitorSpawnInput } from '../game/types';

interface UseTikTokLiveResult {
  status: TikTokStatus;
  busy: boolean;
  formError: string | null;
  connect: (username: string) => Promise<boolean>;
  disconnect: () => Promise<void>;
  clearFormError: () => void;
}

const INITIAL_STATUS: TikTokStatus = {
  phase: 'idle',
  uniqueId: '',
  roomId: null,
  viewerCount: 0,
  message: 'Siap dihubungkan ke TikTok Live',
};

export function useTikTokLive(
  onVisitor: (visitor: VisitorSpawnInput) => void
): UseTikTokLiveResult {
  const [status, setStatus] = useState<TikTokStatus>(INITIAL_STATUS);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const onVisitorRef = useRef(onVisitor);
  onVisitorRef.current = onVisitor;

  useEffect(() => {
    let active = true;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let attempts = 0;

    fetch('/api/tiktok/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.phase === 'string') {
          setStatus(data);
        }
      })
      .catch(() => {});

    const openSocket = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socketUrl = `${protocol}//${window.location.host}/ws/tiktok`;
      ws = new WebSocket(socketUrl);

      ws.onopen = () => {
        attempts = 0;
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as { type: string; payload: unknown };
          if (parsed.type === 'tiktok:status' && parsed.payload) {
            setStatus(parsed.payload as TikTokStatus);
          } else if (parsed.type === 'tiktok:visitor' && parsed.payload) {
            const p = parsed.payload as VisitorSpawnInput;
            onVisitorRef.current(p);
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = () => {
        if (!active) return;
        const delay = Math.min(8000, 1000 * Math.pow(1.5, attempts));
        attempts += 1;
        reconnectTimer = window.setTimeout(openSocket, delay);
      };
    };

    openSocket();

    return () => {
      active = false;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  const connect = useCallback(async (rawUsername: string): Promise<boolean> => {
    const trimmed = rawUsername.trim().replace(/^@+/, '');
    if (!trimmed) {
      setFormError('Masukkan username TikTok terlebih dahulu.');
      return false;
    }
    if (!/^[a-zA-Z0-9._]{2,32}$/.test(trimmed)) {
      setFormError('Username hanya boleh huruf, angka, titik, atau garis bawah (2-32 karakter).');
      return false;
    }

    setFormError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/tiktok/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        status?: TikTokStatus;
      };
      if (data.status) {
        setStatus(data.status);
      }
      if (!res.ok || !data.ok) {
        setFormError(data.error || 'Gagal menghubungkan ke TikTok Live.');
        return false;
      }
      return true;
    } catch {
      setFormError('Gagal menghubungi server TikTok Live Connector.');
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    setBusy(true);
    setFormError(null);
    try {
      const res = await fetch('/api/tiktok/disconnect', { method: 'POST' });
      const data = (await res.json()) as { status?: TikTokStatus };
      if (data.status) setStatus(data.status);
    } catch {
      // Ignore network disconnect error
    } finally {
      setBusy(false);
    }
  }, []);

  const clearFormError = useCallback(() => setFormError(null), []);

  return { status, busy, formError, connect, disconnect, clearFormError };
}
