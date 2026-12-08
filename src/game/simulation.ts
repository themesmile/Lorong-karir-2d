import {
  CORRIDORS,
  CORRIDOR_IDS,
  CorridorId,
  INITIAL_NPCS,
  SimulationState,
  SurpriseBalloon,
  SurpriseBanner,
  VisitorActor,
  VisitorSpawnInput,
} from './types';

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
}

const VISITOR_PALETTE = [
  { suit: '#E05A47', rim: '#FFE3B3' },
  { suit: '#26A69A', rim: '#D7FFF7' },
  { suit: '#D97706', rim: '#FEF3C7' },
  { suit: '#7C3AED', rim: '#EDE9FE' },
  { suit: '#EC4899', rim: '#FCE7F3' },
  { suit: '#0284C7', rim: '#E0F2FE' },
];

const MAX_ACTIVE_VISITORS = 28;
const MAX_BALLOONS = 36;
const MAX_BANNERS = 8;
const MAX_CONFETTI = 160;

/**
 * 1-point architectural perspective projection (portrait hall, NOT isometric).
 * - depthZ = 0 -> foreground floor entrance (y ~ 90% height, full scale)
 * - depthZ = 1 -> upper corridor portal threshold (y ~ 29% height, scaled smaller)
 */
export function projectHall(
  laneX: number,
  depthZ: number,
  width: number,
  height: number
): ProjectedPoint {
  const vpX = width * 0.5;
  const bottomY = height * 0.905;
  const topY = height * 0.285;

  // Non-linear perspective foreshortening so the carpet feels long and deep
  const zClamped = Math.max(-0.25, Math.min(1.15, depthZ));
  const foreshortened = 1 - Math.pow(Math.max(0.05, 1 - zClamped * 0.72), 1.15);
  const scale = 1.06 - zClamped * 0.56;

  const y = bottomY - (bottomY - topY) * ((zClamped + foreshortened * 0.12) / 1.12);
  const spreadHalf = width * 0.44 * (1 - zClamped * 0.36);
  const x = vpX + laneX * spreadHalf;

  return { x, y, scale: Math.max(0.32, scale) };
}

export function createInitialSimulationState(): SimulationState {
  return {
    elapsed: 0,
    npcs: INITIAL_NPCS.map((npc) => ({ ...npc })),
    visitors: [],
    balloons: [],
    banners: [],
    confetti: [],
    counts: {
      pengusaha: 0,
      karyawan: 0,
      pns: 0,
    },
    corridorPulse: {
      pengusaha: 0,
      karyawan: 0,
      pns: 0,
    },
    recentLogs: [],
    totalEntered: 0,
  };
}

/**
 * Picks one of the 3 career corridors uniformly at random with zero prerequisites.
 */
export function pickRandomCorridor(rng: () => number = Math.random): CorridorId {
  const idx = Math.min(CORRIDOR_IDS.length - 1, Math.floor(rng() * CORRIDOR_IDS.length));
  return CORRIDOR_IDS[idx];
}

export interface SpawnEvents {
  onJump?: () => void;
  onCorridorEntered?: (corridorId: CorridorId, visitor: VisitorActor) => void;
}

export function spawnVisitor(
  state: SimulationState,
  input: VisitorSpawnInput,
  rng: () => number = Math.random
): VisitorActor {
  const lockedCorridor = pickRandomCorridor(rng);
  const palette = VISITOR_PALETTE[Math.floor(rng() * VISITOR_PALETTE.length)];
  const startLaneX = (rng() - 0.5) * 0.72;
  const id = input.id || `vis-${Date.now()}-${Math.floor(rng() * 1_000_000)}`;

  const visitor: VisitorActor = {
    id,
    uniqueId: input.uniqueId.replace(/^@+/, ''),
    nickname: input.nickname || input.uniqueId || 'Penonton',
    avatarUrl: input.avatarUrl || '',
    eventType: input.eventType || 'join',
    phase: 'HOPPING',
    lockedCorridor,
    portalCounted: false,
    laneX: startLaneX,
    startLaneX,
    depthZ: 0.03,
    hopTimer: 0,
    hopDuration: 1.45 + rng() * 0.35, // ~3-4 joyful jumps before entering carpet
    hopCycles: 3 + Math.floor(rng() * 2),
    walkDuration: 2.35 + rng() * 0.45,
    walkTimer: 0,
    portalTimer: 0,
    portalDuration: 0.42,
    jumpOffsetY: 0,
    scaleX: 1,
    scaleY: 1,
    alpha: 1,
    stridePhase: rng() * Math.PI * 2,
    suitColor: palette.suit,
    rimColor: palette.rim,
  };

  // Cap active visitors gracefully to keep 60 FPS smooth
  if (state.visitors.length >= MAX_ACTIVE_VISITORS) {
    state.visitors.shift();
  }
  state.visitors.push(visitor);
  return visitor;
}

function triggerSurpriseCelebration(
  state: SimulationState,
  visitor: VisitorActor,
  rng: () => number
) {
  const corridor = CORRIDORS[visitor.lockedCorridor];
  const portalScreen = projectHall(corridor.laneX, 0.98, 1, 1);

  // Spawn 5-6 luxury surprise balloons rising from the corridor archway
  const balloonCount = 6;
  for (let i = 0; i < balloonCount; i++) {
    const color = corridor.balloonColors[i % corridor.balloonColors.length];
    const balloon: SurpriseBalloon = {
      id: `bal-${visitor.id}-${i}`,
      corridorId: corridor.id,
      x: portalScreen.x + (rng() - 0.5) * 0.14,
      y: portalScreen.y + 0.02 + rng() * 0.04,
      vx: (rng() - 0.5) * 0.045,
      vy: -(0.12 + rng() * 0.07),
      radius: 0.022 + rng() * 0.01,
      color,
      highlightColor: '#FFF9E6',
      swayPhase: rng() * Math.PI * 2,
      swaySpeed: 2.5 + rng() * 2,
      age: 0,
      maxAge: 2.4 + rng() * 0.6,
    };
    if (state.balloons.length >= MAX_BALLOONS) state.balloons.shift();
    state.balloons.push(balloon);
  }

  // Spawn congratulatory speech balloon banner ("Balon Surprise Ucapan")
  const template = corridor.headlines[Math.floor(rng() * corridor.headlines.length)];
  const displayName = visitor.nickname.length > 16
    ? `${visitor.nickname.slice(0, 15)}…`
    : visitor.nickname;
  const headline = template.replace('{name}', displayName);

  const clampedX = Math.max(0.27, Math.min(0.73, portalScreen.x));
  const verticalStagger = (state.banners.length % 3) * 0.064;
  const banner: SurpriseBanner = {
    id: `ban-${visitor.id}`,
    corridorId: corridor.id,
    username: `@${visitor.uniqueId}`,
    headline,
    corridorName: corridor.name,
    accentColor: corridor.primaryColor,
    x: clampedX,
    y: portalScreen.y - 0.02 - verticalStagger,
    age: 0,
    maxAge: 2.8,
  };
  if (state.banners.length >= MAX_BANNERS) state.banners.shift();
  state.banners.push(banner);

  // Confetti burst
  for (let i = 0; i < 18; i++) {
    const angle = -Math.PI * 0.9 + rng() * Math.PI * 0.8;
    const speed = 0.08 + rng() * 0.16;
    const particle = {
      x: portalScreen.x + (rng() - 0.5) * 0.04,
      y: portalScreen.y,
      vx: Math.cos(angle) * speed * 0.65,
      vy: Math.sin(angle) * speed - 0.05,
      size: 3 + rng() * 4,
      color: corridor.balloonColors[i % corridor.balloonColors.length],
      rotation: rng() * Math.PI * 2,
      vRot: (rng() - 0.5) * 9,
      age: 0,
      maxAge: 1.2 + rng() * 0.7,
    };
    if (state.confetti.length >= MAX_CONFETTI) state.confetti.shift();
    state.confetti.push(particle);
  }

  // Boost corridor carpet & archway spotlight flare
  state.corridorPulse[corridor.id] = 1;

  // Record entry log
  state.recentLogs.unshift({
    id: visitor.id,
    nickname: visitor.nickname,
    uniqueId: visitor.uniqueId,
    corridorId: corridor.id,
    corridorName: corridor.name,
    headline,
    timestamp: Date.now(),
  });
  if (state.recentLogs.length > 20) {
    state.recentLogs.length = 20;
  }
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function stepSimulation(
  state: SimulationState,
  rawDt: number,
  rng: () => number = Math.random,
  events?: SpawnEvents
): void {
  const dt = Math.max(0, Math.min(rawDt, 0.05));
  state.elapsed += dt;

  // Decay corridor carpet dynamic light pulses
  for (const id of CORRIDOR_IDS) {
    state.corridorPulse[id] = Math.max(0, state.corridorPulse[id] - dt * 0.75);
  }

  // Gentle idle motion for the 3 permanent NPCs
  for (const npc of state.npcs) {
    npc.bobPhase += dt * 2.2;
  }

  // Update visitors
  for (const visitor of state.visitors) {
    const targetCorridor = CORRIDORS[visitor.lockedCorridor];

    if (visitor.phase === 'HOPPING') {
      const prevCycle = Math.floor((visitor.hopTimer / visitor.hopDuration) * visitor.hopCycles);
      visitor.hopTimer += dt;
      const progress = Math.min(1, visitor.hopTimer / visitor.hopDuration);
      const currentCycleFloat = progress * visitor.hopCycles;
      const currentCycle = Math.floor(currentCycleFloat);
      const localPhase = currentCycleFloat - currentCycle;

      if (currentCycle > prevCycle && currentCycle < visitor.hopCycles) {
        events?.onJump?.();
      }

      // Lively parabolic jump with squash & stretch
      const arc = Math.sin(localPhase * Math.PI);
      visitor.jumpOffsetY = arc * 28;
      visitor.scaleX = arc > 0.15 ? 0.92 : 1.12;
      visitor.scaleY = arc > 0.15 ? 1.12 : 0.86;

      // Move slightly inward from entrance onto carpet alignment while hopping
      const entryLerp = easeInOutCubic(progress);
      visitor.depthZ = 0.03 + entryLerp * 0.14;
      visitor.laneX =
        visitor.startLaneX + (targetCorridor.carpetStartX - visitor.startLaneX) * (entryLerp * 0.65);

      if (progress >= 1) {
        visitor.phase = 'WALKING_TO_CORRIDOR';
        visitor.startLaneX = visitor.laneX;
        visitor.jumpOffsetY = 0;
        visitor.scaleX = 1;
        visitor.scaleY = 1;
      }
    } else if (visitor.phase === 'WALKING_TO_CORRIDOR') {
      visitor.walkTimer += dt;
      const progress = Math.min(1, visitor.walkTimer / visitor.walkDuration);
      const eased = easeInOutCubic(progress);

      // Walk strictly down ONLY the locked corridor's carpet lane to its portal
      const startDepth = 0.17;
      const endDepth = 0.97;
      visitor.depthZ = startDepth + (endDepth - startDepth) * progress;

      // Converge quickly onto the exact carpet path and stay locked on it
      const laneConverge = Math.min(1, progress * 2.2);
      visitor.laneX =
        visitor.startLaneX + (targetCorridor.laneX - visitor.startLaneX) * easeInOutCubic(laneConverge);

      // Gentle joyful stride bounce synced to progress
      visitor.stridePhase += dt * 11;
      visitor.jumpOffsetY = Math.abs(Math.sin(visitor.stridePhase)) * 7;
      visitor.scaleX = 1 + Math.sin(visitor.stridePhase * 2) * 0.03;
      visitor.scaleY = 1 - Math.sin(visitor.stridePhase * 2) * 0.03;

      // Brighten the locked corridor carpet dynamically as visitor walks up it
      state.corridorPulse[visitor.lockedCorridor] = Math.max(
        state.corridorPulse[visitor.lockedCorridor],
        0.35 + eased * 0.35
      );

      if (progress >= 1) {
        visitor.phase = 'ENTERING_PORTAL';
        visitor.portalTimer = 0;
        visitor.jumpOffsetY = 0;

        // Guarded single-entry increment: strictly one corridor, never double-counted
        if (!visitor.portalCounted) {
          visitor.portalCounted = true;
          state.counts[visitor.lockedCorridor] += 1;
          state.totalEntered += 1;
          triggerSurpriseCelebration(state, visitor, rng);
          events?.onCorridorEntered?.(visitor.lockedCorridor, visitor);
        }
      }
    } else if (visitor.phase === 'ENTERING_PORTAL') {
      visitor.portalTimer += dt;
      const progress = Math.min(1, visitor.portalTimer / visitor.portalDuration);
      visitor.depthZ = 0.97 + progress * 0.08;
      visitor.laneX = targetCorridor.laneX;
      visitor.alpha = Math.max(0, 1 - progress);
      visitor.scaleX = Math.max(0.4, 1 - progress * 0.55);
      visitor.scaleY = Math.max(0.4, 1 - progress * 0.55);

      if (progress >= 1) {
        visitor.phase = 'VANISHED';
        visitor.alpha = 0;
      }
    }
  }

  // Remove vanished visitors immediately so they never linger or enter another corridor
  if (state.visitors.some((v) => v.phase === 'VANISHED')) {
    state.visitors = state.visitors.filter((v) => v.phase !== 'VANISHED');
  }

  // Update surprise balloons
  for (const balloon of state.balloons) {
    balloon.age += dt;
    balloon.swayPhase += dt * balloon.swaySpeed;
    balloon.x += (balloon.vx + Math.sin(balloon.swayPhase) * 0.025) * dt;
    balloon.y += balloon.vy * dt;
  }
  state.balloons = state.balloons.filter((b) => b.age < b.maxAge);

  // Update surprise congratulatory banners
  for (const banner of state.banners) {
    banner.age += dt;
    banner.y -= dt * 0.032;
  }
  state.banners = state.banners.filter((b) => b.age < b.maxAge);

  // Update confetti particles
  for (const p of state.confetti) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 0.24 * dt; // Gravity
    p.rotation += p.vRot * dt;
  }
  state.confetti = state.confetti.filter((p) => p.age < p.maxAge);
}
