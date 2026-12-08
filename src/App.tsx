import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Pause, Eye } from 'lucide-react';
import {
  createInitialSimulationState,
  spawnVisitor,
  stepSimulation,
} from './game/simulation';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  renderCareerHallFrame,
} from './game/perspectiveRenderer';
import {
  CorridorCounts,
  GameModeState,
  RecentEntryLog,
  SimulationState,
  VisitorSpawnInput,
} from './game/types';
import { gameAudio } from './game/audio';
import { useTikTokLive } from './hooks/useTikTokLive';
import { TitleOverlay } from './components/TitleOverlay';
import { PauseModal } from './components/PauseModal';
import { StudioConsole } from './components/StudioConsole';

const DEMO_VIEWERS: Array<{ uniqueId: string; nickname: string }> = [
  { uniqueId: 'rizky_pradana', nickname: 'Rizky Pradana' },
  { uniqueId: 'siti_nurhaliza', nickname: 'Siti Nur' },
  { uniqueId: 'andi_wijaya99', nickname: 'Andi Wijaya' },
  { uniqueId: 'dewi_lestari', nickname: 'Dewi Lestari' },
  { uniqueId: 'fajar_santoso', nickname: 'Fajar Santoso' },
  { uniqueId: 'putri_amalia', nickname: 'Putri Amalia' },
  { uniqueId: 'bagas_kurniawan', nickname: 'Bagas K' },
  { uniqueId: 'citra_mawar', nickname: 'Citra Mawar' },
  { uniqueId: 'dimas_pratama', nickname: 'Dimas Pratama' },
  { uniqueId: 'nadia_safitri', nickname: 'Nadia Safitri' },
];

function getInitialGameMode(): GameModeState {
  if (typeof window === 'undefined') return 'title';
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' ? 'playing' : 'title';
}

export default function App() {
  const [gameMode, setGameMode] = useState<GameModeState>(getInitialGameMode);
  const [muted, setMuted] = useState(false);
  const [cleanMode, setCleanMode] = useState(false);
  const [autoDemo, setAutoDemo] = useState(false);

  const [counts, setCounts] = useState<CorridorCounts>({
    pengusaha: 0,
    karyawan: 0,
    pns: 0,
  });
  const [totalEntered, setTotalEntered] = useState(0);
  const [activeVisitors, setActiveVisitors] = useState(0);
  const [recentLogs, setRecentLogs] = useState<RecentEntryLog[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimulationState>(createInitialSimulationState());
  const gameModeRef = useRef<GameModeState>(gameMode);
  gameModeRef.current = gameMode;

  const demoIndexRef = useRef(0);
  const lastHudSyncRef = useRef({
    totalEntered: -1,
    activeVisitors: -1,
    pengusaha: -1,
    karyawan: -1,
    pns: -1,
  });

  const syncHudFromSim = useCallback(() => {
    const s = simRef.current;
    const prev = lastHudSyncRef.current;
    if (
      prev.totalEntered !== s.totalEntered ||
      prev.activeVisitors !== s.visitors.length ||
      prev.pengusaha !== s.counts.pengusaha ||
      prev.karyawan !== s.counts.karyawan ||
      prev.pns !== s.counts.pns
    ) {
      lastHudSyncRef.current = {
        totalEntered: s.totalEntered,
        activeVisitors: s.visitors.length,
        pengusaha: s.counts.pengusaha,
        karyawan: s.counts.karyawan,
        pns: s.counts.pns,
      };
      setCounts({ ...s.counts });
      setTotalEntered(s.totalEntered);
      setActiveVisitors(s.visitors.length);
      setRecentLogs([...s.recentLogs]);
    }
  }, []);

  const handleIncomingVisitor = useCallback(
    (visitor: VisitorSpawnInput) => {
      if (gameModeRef.current === 'paused') return;
      spawnVisitor(simRef.current, visitor);
      syncHudFromSim();
    },
    [syncHudFromSim]
  );

  const tiktok = useTikTokLive(handleIncomingVisitor);

  // Sync game state and key counts onto document.body for deterministic verification
  useEffect(() => {
    document.body.dataset.state = gameMode;
    document.body.dataset.totalEntered = String(totalEntered);
    document.body.dataset.activeVisitors = String(activeVisitors);
    document.body.dataset.pengusahaCount = String(counts.pengusaha);
    document.body.dataset.karyawanCount = String(counts.karyawan);
    document.body.dataset.pnsCount = String(counts.pns);
  }, [gameMode, totalEntered, activeVisitors, counts]);

  const startGame = useCallback(() => {
    gameAudio.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setGameMode('playing');
  }, []);

  const togglePause = useCallback(() => {
    setGameMode((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      gameAudio.setMuted(next);
      return next;
    });
  }, []);

  const resetCounters = useCallback(() => {
    simRef.current = createInitialSimulationState();
    lastHudSyncRef.current = {
      totalEntered: -1,
      activeVisitors: -1,
      pengusaha: -1,
      karyawan: -1,
      pns: -1,
    };
    syncHudFromSim();
    setGameMode('playing');
  }, [syncHudFromSim]);

  const backToTitle = useCallback(() => {
    setAutoDemo(false);
    setGameMode('title');
  }, []);

  const spawnDemoVisitor = useCallback(() => {
    gameAudio.unlock();
    const idx = demoIndexRef.current % DEMO_VIEWERS.length;
    demoIndexRef.current += 1;
    const sample = DEMO_VIEWERS[idx];
    spawnVisitor(simRef.current, {
      uniqueId: sample.uniqueId,
      nickname: sample.nickname,
      eventType: 'demo',
    });
    syncHudFromSim();
  }, [syncHudFromSim]);

  const spawnDemoWave = useCallback(() => {
    gameAudio.unlock();
    for (let i = 0; i < 5; i++) {
      window.setTimeout(() => {
        if (gameModeRef.current === 'paused') return;
        const idx = demoIndexRef.current % DEMO_VIEWERS.length;
        demoIndexRef.current += 1;
        const sample = DEMO_VIEWERS[idx];
        spawnVisitor(simRef.current, {
          uniqueId: sample.uniqueId,
          nickname: sample.nickname,
          eventType: 'demo',
        });
        syncHudFromSim();
      }, i * 260);
    }
  }, [syncHudFromSim]);

  // Optional auto-demo timer
  useEffect(() => {
    if (!autoDemo || gameMode !== 'playing') return;
    const interval = window.setInterval(() => {
      spawnDemoVisitor();
    }, 1250);
    return () => window.clearInterval(interval);
  }, [autoDemo, gameMode, spawnDemoVisitor]);

  // Keyboard shortcuts (ignored when typing inside input/textarea)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (gameModeRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (gameModeRef.current === 'playing' || gameModeRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startGame, togglePause, toggleMute]);

  // Single-mount 60 FPS Canvas2D Perspective Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const mode = gameModeRef.current;
      if (mode === 'playing') {
        stepSimulation(simRef.current, rawDt, Math.random, {
          onJump: () => gameAudio.playHop(),
          onCorridorEntered: (corridorId) => gameAudio.playCorridorSurprise(corridorId),
        });
        syncHudFromSim();
      } else if (mode === 'title') {
        // Gentle ambient lighting & NPC breathing on title screen
        stepSimulation(simRef.current, Math.min(rawDt, 0.05) * 0.75, Math.random);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      renderCareerHallFrame(ctx, simRef.current, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [syncHudFromSim]);

  return (
    <main className="min-h-screen w-full bg-[#090B11] text-[#F5EFE2] flex flex-col lg:flex-row items-center justify-center gap-6 p-3 sm:p-5">
      {/* 9:16 Portrait Stage for TikTok Studio */}
      <div className="relative flex items-center justify-center">
        <div
          className="relative w-[min(94vw,430px)] lg:w-auto lg:h-[min(93vh,850px)] aspect-[9/16] rounded-2xl overflow-hidden border border-[#D4AF37]/40 shadow-[0_24px_80px_rgba(0,0,0,0.85)] bg-[#0A0D14]"
        >
          <canvas
            ref={canvasRef}
            data-testid="career-hall-canvas"
            className="block w-full h-full"
          />

          {/* Compact Playing HUD along top safe perimeter (>= 88% viewport unobstructed) */}
          {gameMode !== 'title' && (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#090C14]/85 border border-[#D4AF37]/35">
                <div className="flex items-baseline gap-1">
                  <span className="text-[10px] text-[#6EE7B7] font-semibold">PENGUSAHA</span>
                  <span className="font-mono-tabular text-xs font-bold text-[#FFF8E7]">
                    {counts.pengusaha}
                  </span>
                </div>
                <span className="text-[#4B5563]" aria-hidden="true">·</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-[10px] text-[#93C5FD] font-semibold">KARYAWAN</span>
                  <span className="font-mono-tabular text-xs font-bold text-[#FFF8E7]">
                    {counts.karyawan}
                  </span>
                </div>
                <span className="text-[#4B5563]" aria-hidden="true">·</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-[10px] text-[#FFE07D] font-semibold">PNS</span>
                  <span className="font-mono-tabular text-xs font-bold text-[#FFE07D]">
                    {counts.pns}
                  </span>
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleMute();
                  }}
                  className="w-8 h-8 rounded-lg bg-[#090C14]/85 hover:bg-[#171E2E] border border-[#D4AF37]/35 flex items-center justify-center text-[#F5EFE2] cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Jeda panggung"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    togglePause();
                  }}
                  className="w-8 h-8 rounded-lg bg-[#090C14]/85 hover:bg-[#171E2E] border border-[#D4AF37]/35 flex items-center justify-center text-[#F5EFE2] cursor-pointer"
                >
                  <Pause className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Title Screen Overlay */}
          {gameMode === 'title' && <TitleOverlay onStart={startGame} />}

          {/* Pause Modal */}
          {gameMode === 'paused' && (
            <PauseModal
              counts={counts}
              totalEntered={totalEntered}
              onResume={togglePause}
              onReset={resetCounters}
              onBackToTitle={backToTitle}
            />
          )}
        </div>
      </div>

      {/* Studio Control Console (hidden in Clean Stream Mode for OBS/TikTok Studio crop) */}
      {!cleanMode ? (
        <StudioConsole
          status={tiktok.status}
          busy={tiktok.busy}
          formError={tiktok.formError}
          counts={counts}
          totalEntered={totalEntered}
          activeVisitors={activeVisitors}
          autoDemo={autoDemo}
          recentLogs={recentLogs}
          onConnect={tiktok.connect}
          onDisconnect={tiktok.disconnect}
          onClearError={tiktok.clearFormError}
          onSpawnOne={() => {
            if (gameMode === 'title') startGame();
            spawnDemoVisitor();
          }}
          onSpawnWave={() => {
            if (gameMode === 'title') startGame();
            spawnDemoWave();
          }}
          onToggleAutoDemo={() => {
            if (gameMode === 'title') startGame();
            setAutoDemo((v) => !v);
          }}
          onEnableCleanMode={() => setCleanMode(true)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setCleanMode(false)}
          className="fixed bottom-4 right-4 z-40 px-3.5 py-2 rounded-lg bg-[#121722] hover:bg-[#1C2436] border border-[#D4AF37]/50 text-xs font-semibold text-[#FFF3CF] flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          Tampilkan Panel Studio
        </button>
      )}
    </main>
  );
}
