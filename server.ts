import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ConnectionPhase = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

interface TikTokStatusPayload {
  phase: ConnectionPhase;
  uniqueId: string;
  roomId: string | null;
  viewerCount: number;
  message: string;
}

interface TikTokVisitorPayload {
  id: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  eventType: 'join' | 'chat' | 'gift' | 'like' | 'follow' | 'share';
  comment?: string;
  giftName?: string;
  timestamp: number;
}

const PORT = 3000;
const VISITOR_COOLDOWN_MS = 10_000;

const ALLOWED_AVATAR_HOSTS = [
  'tiktokcdn.com',
  'tiktokcdn-us.com',
  'tiktokcdn-eu.com',
  'ibytedtos.com',
  'muscdn.com',
  'byteoversea.com',
];

function isAllowedAvatarUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_AVATAR_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function normalizeTikTokUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/^https?:\/\/(www\.)?tiktok\.com\/@/, '').split(/[/?#]/)[0].trim();
}

export function isValidTikTokUsername(username: string): boolean {
  return /^[a-zA-Z0-9._]{2,32}$/.test(username);
}

function extractUserFields(user: unknown): { uniqueId: string; nickname: string; avatarUrl: string } {
  const u = (user ?? {}) as {
    uniqueId?: string;
    nickname?: string;
    profilePicture?: { url?: string[] };
    profilePictureUrl?: string;
  };
  const uniqueId = (u.uniqueId || 'penonton').trim();
  const nickname = (u.nickname || uniqueId).trim();
  const rawAvatar = u.profilePicture?.url?.[0] || u.profilePictureUrl || '';
  const avatarUrl = rawAvatar && isAllowedAvatarUrl(rawAvatar)
    ? `/api/avatar-proxy?url=${encodeURIComponent(rawAvatar)}`
    : '';
  return { uniqueId, nickname, avatarUrl };
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/tiktok' });

  let activeConnection: TikTokLiveConnection | null = null;
  let status: TikTokStatusPayload = {
    phase: 'idle',
    uniqueId: '',
    roomId: null,
    viewerCount: 0,
    message: 'Siap dihubungkan ke TikTok Live',
  };

  const recentVisitorTimestamps = new Map<string, number>();

  function broadcast(type: string, payload: unknown) {
    const serialized = JSON.stringify({ type, payload });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  function updateStatus(next: Partial<TikTokStatusPayload>) {
    status = { ...status, ...next };
    broadcast('tiktok:status', status);
  }

  function emitVisitor(visitor: Omit<TikTokVisitorPayload, 'id' | 'timestamp'>) {
    const now = Date.now();
    const key = visitor.uniqueId.toLowerCase();
    const lastSeen = recentVisitorTimestamps.get(key) ?? 0;

    // Allow immediate re-entry for gifts, throttle rapid repeat likes/chats
    if (visitor.eventType !== 'gift' && now - lastSeen < VISITOR_COOLDOWN_MS) {
      return;
    }
    recentVisitorTimestamps.set(key, now);

    // Keep cooldown map bounded
    if (recentVisitorTimestamps.size > 600) {
      const cutoff = now - VISITOR_COOLDOWN_MS * 2;
      for (const [k, ts] of recentVisitorTimestamps.entries()) {
        if (ts < cutoff) recentVisitorTimestamps.delete(k);
      }
    }

    const payload: TikTokVisitorPayload = {
      ...visitor,
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: now,
    };
    broadcast('tiktok:visitor', payload);
  }

  async function disconnectCurrent() {
    if (activeConnection) {
      try {
        activeConnection.removeAllListeners();
        await activeConnection.disconnect();
      } catch {
        // Ignore disconnect cleanup errors
      }
      activeConnection = null;
    }
  }

  async function connectToTikTok(rawUsername: string) {
    const uniqueId = normalizeTikTokUsername(rawUsername);
    if (!isValidTikTokUsername(uniqueId)) {
      const errMsg = 'Username TikTok tidak valid. Gunakan huruf, angka, titik, atau garis bawah (2-32 karakter).';
      updateStatus({ phase: 'error', uniqueId, roomId: null, message: errMsg });
      throw new Error(errMsg);
    }

    await disconnectCurrent();
    recentVisitorTimestamps.clear();

    updateStatus({
      phase: 'connecting',
      uniqueId,
      roomId: null,
      viewerCount: 0,
      message: `Menghubungkan ke @${uniqueId}...`,
    });

    const conn = new TikTokLiveConnection(uniqueId, {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: false,
    });
    activeConnection = conn;

    conn.on(ControlEvent.CONNECTED, (state) => {
      if (activeConnection !== conn) return;
      updateStatus({
        phase: 'connected',
        uniqueId,
        roomId: state.roomId || null,
        message: `Terhubung ke Live @${uniqueId}`,
      });
    });

    conn.on(ControlEvent.DISCONNECTED, ({ reason }) => {
      if (activeConnection !== conn) return;
      updateStatus({
        phase: 'disconnected',
        message: reason ? `Koneksi terputus: ${reason}` : `Koneksi Live @${uniqueId} terputus`,
      });
    });

    conn.on(ControlEvent.ERROR, ({ info }) => {
      if (activeConnection !== conn) return;
      updateStatus({
        phase: 'error',
        message: info || 'Terjadi gangguan pada koneksi TikTok Live',
      });
    });

    conn.on(WebcastEvent.ROOM_USER, (data) => {
      if (activeConnection !== conn) return;
      const viewerCount = Number(data.total);
      if (Number.isFinite(viewerCount) && viewerCount >= 0) {
        updateStatus({ viewerCount });
      }
    });

    conn.on(WebcastEvent.MEMBER, (data) => {
      const user = extractUserFields(data.user);
      emitVisitor({ ...user, eventType: 'join' });
    });

    conn.on(WebcastEvent.CHAT, (data) => {
      const user = extractUserFields(data.user);
      emitVisitor({ ...user, eventType: 'chat', comment: data.content || '' });
    });

    conn.on(WebcastEvent.GIFT, (data) => {
      const giftType = data.gift?.type;
      if (giftType === 1 && !data.repeatEnd) return;
      const user = extractUserFields(data.user);
      emitVisitor({
        ...user,
        eventType: 'gift',
        giftName: data.gift?.name || 'Hadiah',
      });
    });

    conn.on(WebcastEvent.LIKE, (data) => {
      const user = extractUserFields(data.user);
      emitVisitor({ ...user, eventType: 'like' });
    });

    conn.on(WebcastEvent.FOLLOW, (data) => {
      const user = extractUserFields(data.user);
      emitVisitor({ ...user, eventType: 'follow' });
    });

    conn.on(WebcastEvent.SHARE, (data) => {
      const user = extractUserFields(data.user);
      emitVisitor({ ...user, eventType: 'share' });
    });

    try {
      const state = await conn.connect();
      updateStatus({
        phase: 'connected',
        uniqueId,
        roomId: state.roomId || null,
        message: `Terhubung ke Live @${uniqueId}`,
      });
      return status;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal terhubung ke TikTok Live';
      const friendly = /offline|not found|UserOfflineError/i.test(msg)
        ? `Akun @${uniqueId} sedang tidak Live atau tidak ditemukan.`
        : `Gagal terhubung ke @${uniqueId}: ${msg}`;
      updateStatus({
        phase: 'error',
        uniqueId,
        roomId: null,
        message: friendly,
      });
      await disconnectCurrent();
      throw new Error(friendly);
    }
  }

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'tiktok:status', payload: status }));
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status });
  });

  app.get('/api/tiktok/status', (_req, res) => {
    res.json(status);
  });

  app.post('/api/tiktok/connect', async (req, res) => {
    const raw = typeof req.body?.username === 'string' ? req.body.username : '';
    const cleaned = normalizeTikTokUsername(raw);
    if (!cleaned) {
      res.status(400).json({ ok: false, error: 'Masukkan username TikTok terlebih dahulu.' });
      return;
    }
    try {
      const nextStatus = await connectToTikTok(cleaned);
      res.json({ ok: true, status: nextStatus });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungkan ke TikTok Live.';
      res.status(400).json({ ok: false, error: message, status });
    }
  });

  app.post('/api/tiktok/disconnect', async (_req, res) => {
    await disconnectCurrent();
    updateStatus({
      phase: 'idle',
      roomId: null,
      viewerCount: 0,
      message: 'Koneksi TikTok Live diputuskan',
    });
    res.json({ ok: true, status });
  });

  app.get('/api/avatar-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl || !isAllowedAvatarUrl(rawUrl)) {
      res.status(400).end();
      return;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(rawUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (!upstream.ok) {
        res.status(502).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        res.status(400).end();
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buffer);
    } catch {
      res.status(504).end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lorong Karir Live server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
