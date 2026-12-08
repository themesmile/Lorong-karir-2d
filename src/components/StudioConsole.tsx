import React, { useState } from 'react';
import { Radio, UserPlus, Users, Play, Square, EyeOff } from 'lucide-react';
import {
  CORRIDORS,
  CorridorCounts,
  RecentEntryLog,
  TikTokStatus,
} from '../game/types';

interface StudioConsoleProps {
  status: TikTokStatus;
  busy: boolean;
  formError: string | null;
  counts: CorridorCounts;
  totalEntered: number;
  activeVisitors: number;
  autoDemo: boolean;
  recentLogs: RecentEntryLog[];
  onConnect: (username: string) => Promise<boolean>;
  onDisconnect: () => Promise<void>;
  onClearError: () => void;
  onSpawnOne: () => void;
  onSpawnWave: () => void;
  onToggleAutoDemo: () => void;
  onEnableCleanMode: () => void;
}

export const StudioConsole: React.FC<StudioConsoleProps> = ({
  status,
  busy,
  formError,
  counts,
  totalEntered,
  activeVisitors,
  autoDemo,
  recentLogs,
  onConnect,
  onDisconnect,
  onClearError,
  onSpawnOne,
  onSpawnWave,
  onToggleAutoDemo,
  onEnableCleanMode,
}) => {
  const [usernameInput, setUsernameInput] = useState(status.uniqueId || '');

  const isConnected = status.phase === 'connected';
  const isConnecting = status.phase === 'connecting' || busy;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConnect(usernameInput);
  };

  return (
    <aside
      aria-label="Panel Kontrol TikTok Studio"
      className="w-full lg:w-[370px] shrink-0 bg-[#10141E] border border-[#272E40] rounded-xl p-5 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#222939] pb-4">
        <div>
          <h1 className="font-display text-lg font-bold text-[#FFF3CF] tracking-wide">
            TikTok Studio Kontrol
          </h1>
          <p className="text-xs text-[#9C9588] mt-0.5">
            TikTok-Live-Connector · Format Potret 9:16
          </p>
        </div>
        <button
          type="button"
          onClick={onEnableCleanMode}
          title="Sembunyikan panel untuk crop bersih di TikTok Studio"
          className="px-2.5 py-1.5 rounded-md bg-[#1B2232] hover:bg-[#252E42] text-xs font-medium text-[#E5DEC9] border border-[#2E364A] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          Mode Bersih
        </button>
      </div>

      {/* TikTok Live Connector Form */}
      <section aria-labelledby="tiktok-connect-heading">
        <div className="flex items-center justify-between mb-2">
          <h2 id="tiktok-connect-heading" className="text-sm font-semibold text-[#F5EFE2]">
            Koneksi TikTok Live
          </h2>
          <span
            className={`text-xs font-medium flex items-center gap-1.5 ${
              isConnected
                ? 'text-[#34D399]'
                : status.phase === 'error'
                  ? 'text-[#F87171]'
                  : 'text-[#9C9588]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            {isConnected
              ? `Terhubung (@${status.uniqueId})`
              : isConnecting
                ? 'Menghubungkan...'
                : status.phase === 'error'
                  ? 'Gagal'
                  : 'Terputus'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5" noValidate>
          <div>
            <label htmlFor="tiktok-username-input" className="block text-xs text-[#B6AFA0] mb-1">
              Username TikTok Live (@uniqueId)
            </label>
            <div className="flex gap-2">
              <input
                id="tiktok-username-input"
                type="text"
                value={usernameInput}
                onChange={(e) => {
                  setUsernameInput(e.target.value);
                  if (formError) onClearError();
                }}
                placeholder="contoh: namaakunlive"
                disabled={isConnected || isConnecting}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#0A0D14] border border-[#2C3447] text-sm text-[#FFF8E7] placeholder:text-[#5F6779] focus:outline-none focus:border-[#D4AF37] disabled:opacity-60"
              />
              {isConnected ? (
                <button
                  type="button"
                  onClick={onDisconnect}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  Putuskan
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C14D] text-xs font-bold text-[#140E02] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {isConnecting ? 'Memuat...' : 'Hubungkan'}
                </button>
              )}
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-[#FCA5A5]">
              {formError}
            </p>
          )}
          {!formError && status.message && (
            <p className="text-xs text-[#9C9588] leading-snug">
              {status.message}
              {isConnected && status.viewerCount > 0 ? ` · ${status.viewerCount} penonton` : ''}
            </p>
          )}
        </form>
      </section>

      {/* Corridor Leaderboard */}
      <section aria-labelledby="corridor-stats-heading" className="border-t border-[#222939] pt-4">
        <div className="flex items-center justify-between mb-2.5">
          <h2 id="corridor-stats-heading" className="text-sm font-semibold text-[#F5EFE2]">
            Perolehan Lorong Karir
          </h2>
          <span className="text-xs text-[#A9A295] font-mono-tabular">
            Aktif: {activeVisitors} · Total: {totalEntered}
          </span>
        </div>

        <div className="space-y-2">
          {(['pengusaha', 'karyawan', 'pns'] as const).map((id) => {
            const cfg = CORRIDORS[id];
            const count = counts[id];
            const pct = totalEntered > 0 ? Math.round((count / totalEntered) * 100) : 0;
            return (
              <div key={id} className="flex items-center justify-between gap-3 py-1.5 px-3 rounded-lg bg-[#0B0E16] border border-[#202737]">
                <div className="min-w-0">
                  <div
                    className="text-sm font-semibold truncate"
                    style={{ color: id === 'pns' ? '#FFE07D' : '#F5EFE2' }}
                  >
                    {cfg.name}
                  </div>
                  <div className="text-[11px] text-[#8E887B]">{cfg.subtitle}</div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className="font-mono-tabular text-base font-bold"
                    style={{ color: id === 'pns' ? '#FFE07D' : cfg.glowColor }}
                  >
                    {count}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#8E887B]">{pct}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Visitor Test Controls */}
      <section aria-labelledby="test-controls-heading" className="border-t border-[#222939] pt-4">
        <h2 id="test-controls-heading" className="text-sm font-semibold text-[#F5EFE2] mb-2.5">
          Uji Pengunjung Masuk
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSpawnOne}
            className="py-2.5 px-3 rounded-lg bg-[#1A2232] hover:bg-[#232D42] text-xs font-semibold text-[#FFF3CF] border border-[#2F3A52] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            +1 Pengunjung
          </button>
          <button
            type="button"
            onClick={onSpawnWave}
            className="py-2.5 px-3 rounded-lg bg-[#1A2232] hover:bg-[#232D42] text-xs font-semibold text-[#FFF3CF] border border-[#2F3A52] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            Gelombang 5
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleAutoDemo}
          aria-pressed={autoDemo}
          className={`mt-2 w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
            autoDemo
              ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FFE07D]'
              : 'bg-[#0C1019] hover:bg-[#171E2E] border-[#262E40] text-[#C6BFA9]'
          }`}
        >
          {autoDemo ? (
            <>
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
              Hentikan Simulasi Otomatis
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Jalankan Simulasi Otomatis
            </>
          )}
        </button>
      </section>

      {/* Recent Surprise Log */}
      <section aria-labelledby="recent-log-heading" className="border-t border-[#222939] pt-4 flex-1 min-h-0 flex flex-col">
        <h2 id="recent-log-heading" className="text-sm font-semibold text-[#F5EFE2] mb-2">
          Riwayat Balon Surprise
        </h2>
        {recentLogs.length === 0 ? (
          <p className="text-xs text-[#7E786B]">
            Belum ada pengunjung yang masuk lorong. Klik +1 Pengunjung atau hubungkan TikTok Live.
          </p>
        ) : (
          <ul className="space-y-1.5 overflow-y-auto max-h-40 pr-1">
            {recentLogs.slice(0, 8).map((entry) => (
              <li
                key={entry.id}
                className="text-xs text-[#D6CFBE] flex items-baseline justify-between gap-2 py-1 border-b border-[#1A202E]"
              >
                <span className="truncate font-medium text-[#FFF8E7]">
                  @{entry.uniqueId}
                </span>
                <span
                  className="shrink-0 font-semibold"
                  style={{
                    color:
                      entry.corridorId === 'pns'
                        ? '#FFE07D'
                        : CORRIDORS[entry.corridorId].glowColor,
                  }}
                >
                  {CORRIDORS[entry.corridorId].shortLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
};
