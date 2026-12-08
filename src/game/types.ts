export type GameModeState = 'title' | 'playing' | 'paused';

export type CorridorId = 'pengusaha' | 'karyawan' | 'pns';

export type VisitorPhase = 'HOPPING' | 'WALKING_TO_CORRIDOR' | 'ENTERING_PORTAL' | 'VANISHED';

export type TikTokConnectionPhase = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

export interface TikTokStatus {
  phase: TikTokConnectionPhase;
  uniqueId: string;
  roomId: string | null;
  viewerCount: number;
  message: string;
}

export interface VisitorSpawnInput {
  id?: string;
  uniqueId: string;
  nickname: string;
  avatarUrl?: string;
  eventType?: 'join' | 'chat' | 'gift' | 'like' | 'follow' | 'share' | 'demo';
}

export interface CorridorConfig {
  id: CorridorId;
  name: string;
  shortLabel: string;
  subtitle: string;
  laneX: number; // Normalized [-1, 1] at corridor portal top
  carpetStartX: number; // Normalized [-1, 1] at foreground bottom
  primaryColor: string;
  secondaryColor: string;
  carpetColor: string;
  carpetDeepColor: string;
  trimColor: string;
  glowColor: string;
  balloonColors: string[];
  headlines: string[];
}

export interface NpcActor {
  id: string;
  corridorId: CorridorId;
  name: string;
  role: string;
  avatarUrl: string;
  laneX: number;
  depthZ: number;
  suitColor: string;
  accentColor: string;
  bobPhase: number;
}

export interface VisitorActor {
  id: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  eventType: NonNullable<VisitorSpawnInput['eventType']>;
  phase: VisitorPhase;
  lockedCorridor: CorridorId; // Immutable once assigned: visitor can ONLY enter this corridor
  portalCounted: boolean;
  laneX: number; // Horizontal coordinate in hall space [-1.2, 1.2]
  startLaneX: number;
  depthZ: number; // 0 = foreground entrance, 1 = top corridor portal
  hopTimer: number;
  hopDuration: number;
  hopCycles: number;
  walkDuration: number;
  walkTimer: number;
  portalTimer: number;
  portalDuration: number;
  jumpOffsetY: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
  stridePhase: number;
  suitColor: string;
  rimColor: string;
}

export interface SurpriseBalloon {
  id: string;
  corridorId: CorridorId;
  x: number; // Normalized [0, 1] screen X
  y: number; // Normalized [0, 1] screen Y
  vx: number;
  vy: number;
  radius: number;
  color: string;
  highlightColor: string;
  swayPhase: number;
  swaySpeed: number;
  age: number;
  maxAge: number;
}

export interface SurpriseBanner {
  id: string;
  corridorId: CorridorId;
  username: string;
  headline: string;
  corridorName: string;
  accentColor: string;
  x: number; // Normalized [0, 1] screen X
  y: number; // Normalized [0, 1] screen Y
  age: number;
  maxAge: number;
}

export interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  age: number;
  maxAge: number;
}

export interface RecentEntryLog {
  id: string;
  nickname: string;
  uniqueId: string;
  corridorId: CorridorId;
  corridorName: string;
  headline: string;
  timestamp: number;
}

export interface CorridorCounts {
  pengusaha: number;
  karyawan: number;
  pns: number;
}

export interface SimulationState {
  elapsed: number;
  npcs: NpcActor[];
  visitors: VisitorActor[];
  balloons: SurpriseBalloon[];
  banners: SurpriseBanner[];
  confetti: ConfettiParticle[];
  counts: CorridorCounts;
  corridorPulse: Record<CorridorId, number>; // 0..1 dynamic spotlight flare on carpet/arch
  recentLogs: RecentEntryLog[];
  totalEntered: number;
}

export const CORRIDOR_IDS: readonly CorridorId[] = ['pengusaha', 'karyawan', 'pns'];

export const CORRIDORS: Record<CorridorId, CorridorConfig> = {
  pengusaha: {
    id: 'pengusaha',
    name: 'Lorong Pengusaha',
    shortLabel: 'Pengusaha',
    subtitle: 'Wira Usaha & Bisnis',
    laneX: -0.74,
    carpetStartX: -0.82,
    primaryColor: '#1E9E6E',
    secondaryColor: '#D6A24B',
    carpetColor: '#124D3A',
    carpetDeepColor: '#0A2B20',
    trimColor: '#E5B95C',
    glowColor: '#38D399',
    balloonColors: ['#1E9E6E', '#E5B95C', '#14B8A6', '#F4D58D'],
    headlines: [
      'Selamat! @{name} Resmi Jadi Pengusaha!',
      'Bos Muda @{name} Masuk Lorong Pengusaha!',
      'Sukses Besar! @{name} Pemilik Bisnis!',
    ],
  },
  karyawan: {
    id: 'karyawan',
    name: 'Lorong Karyawan',
    shortLabel: 'Karyawan',
    subtitle: 'Karier Profesional',
    laneX: 0,
    carpetStartX: 0,
    primaryColor: '#3B82F6',
    secondaryColor: '#CBD5E1',
    carpetColor: '#1B3468',
    carpetDeepColor: '#0E1C3D',
    trimColor: '#D6DFEC',
    glowColor: '#60A5FA',
    balloonColors: ['#3B82F6', '#E2E8F0', '#38BDF8', '#93C5FD'],
    headlines: [
      'Mantap! @{name} Karier Cemerlang Karyawan!',
      'Selamat @{name} Gabung Lorong Karyawan!',
      'Profesional Handal! @{name} Siap Berkarya!',
    ],
  },
  pns: {
    id: 'pns',
    name: 'Lorong PNS',
    shortLabel: 'PNS Emas',
    subtitle: 'Abdi Negara Mulia',
    laneX: 0.74,
    carpetStartX: 0.82,
    primaryColor: '#E6B83A',
    secondaryColor: '#FFF1B8',
    carpetColor: '#9E7316',
    carpetDeepColor: '#5C3F07',
    trimColor: '#FFE07D',
    glowColor: '#FACC15',
    balloonColors: ['#F5C542', '#FFE07D', '#D49A1A', '#FFF3C4'],
    headlines: [
      'Berkah Emas! @{name} Resmi Jadi PNS!',
      'Selamat! @{name} Masuk Lorong PNS Emas!',
      'Abdi Negara! @{name} Lolos Jalur Emas!',
    ],
  },
};

export const INITIAL_NPCS: NpcActor[] = [
  {
    id: 'npc-pengusaha',
    corridorId: 'pengusaha',
    name: 'Arif Pratama',
    role: 'Mentor Pengusaha',
    avatarUrl: '/src/assets/images/npc_pengusaha_1796694503002.jpg',
    laneX: -1.0,
    depthZ: 0.66,
    suitColor: '#1C3F35',
    accentColor: '#E5B95C',
    bobPhase: 0,
  },
  {
    id: 'npc-karyawan',
    corridorId: 'karyawan',
    name: 'Nadia Kusuma',
    role: 'Direktur Karier',
    avatarUrl: '/src/assets/images/npc_karyawan_1796694503599.jpg',
    laneX: -0.36,
    depthZ: 0.72,
    suitColor: '#1B3468',
    accentColor: '#E2E8F0',
    bobPhase: 2.1,
  },
  {
    id: 'npc-pns',
    corridorId: 'pns',
    name: 'Budi Prasetyo',
    role: 'Pembina PNS Emas',
    avatarUrl: '/src/assets/images/npc_pns_1796694504668.jpg',
    laneX: 1.0,
    depthZ: 0.66,
    suitColor: '#A67C21',
    accentColor: '#FFE58F',
    bobPhase: 4.2,
  },
];
