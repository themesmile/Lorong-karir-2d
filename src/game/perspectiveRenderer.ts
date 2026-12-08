import { projectHall } from './simulation';
import {
  CORRIDORS,
  CORRIDOR_IDS,
  NpcActor,
  SimulationState,
  SurpriseBalloon,
  SurpriseBanner,
  VisitorActor,
} from './types';

export const LOGICAL_WIDTH = 540;
export const LOGICAL_HEIGHT = 960;

const imageCache = new Map<string, HTMLImageElement | 'loading' | 'failed'>();

let cachedBackdrop: HTMLCanvasElement | null = null;
let cachedBackdropW = 0;
let cachedBackdropH = 0;

function getCachedImage(url: string): HTMLImageElement | null {
  if (!url) return null;
  const cached = imageCache.get(url);
  if (cached === 'loading' || cached === 'failed') return null;
  if (cached) return cached;

  imageCache.set(url, 'loading');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    imageCache.set(url, img);
  };
  img.onerror = () => {
    imageCache.set(url, 'failed');
  };
  img.src = url;
  return null;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function renderStaticHallBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Rich dark obsidian & smoked mahogany luxury hall (never white)
  const wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  wallGrad.addColorStop(0, '#07090F');
  wallGrad.addColorStop(0.55, '#111623');
  wallGrad.addColorStop(1, '#191E2D');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h);

  const backLeft = w * 0.065;
  const backRight = w * 0.935;
  const backTop = h * 0.135;
  const backBottom = h * 0.305;

  // Left side architectural wall
  const leftWallGrad = ctx.createLinearGradient(0, 0, backLeft, 0);
  leftWallGrad.addColorStop(0, '#0C0F18');
  leftWallGrad.addColorStop(1, '#181E2C');
  ctx.fillStyle = leftWallGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(backLeft, backTop);
  ctx.lineTo(backLeft, backBottom);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Right side architectural wall
  const rightWallGrad = ctx.createLinearGradient(w, 0, backRight, 0);
  rightWallGrad.addColorStop(0, '#0C0F18');
  rightWallGrad.addColorStop(1, '#181E2C');
  ctx.fillStyle = rightWallGrad;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(backRight, backTop);
  ctx.lineTo(backRight, backBottom);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Vaulted coffered ceiling with gold perspective ribs
  const ceilingGrad = ctx.createLinearGradient(0, 0, 0, backTop);
  ceilingGrad.addColorStop(0, '#06080D');
  ceilingGrad.addColorStop(1, '#151B29');
  ctx.fillStyle = ceilingGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(backRight, backTop);
  ctx.lineTo(backLeft, backTop);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(218, 178, 92, 0.32)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(w * t, 0);
    ctx.lineTo(backLeft + (backRight - backLeft) * t, backTop);
    ctx.stroke();
  }

  // Grand cornice molding
  const corniceGrad = ctx.createLinearGradient(backLeft, backTop, backRight, backTop);
  corniceGrad.addColorStop(0, '#6E5019');
  corniceGrad.addColorStop(0.5, '#E4BD62');
  corniceGrad.addColorStop(1, '#6E5019');
  ctx.fillStyle = corniceGrad;
  ctx.fillRect(backLeft - 10, backTop - 6, backRight - backLeft + 20, 7);

  // Perspective Dark Veined Marble Floor
  const floorGrad = ctx.createLinearGradient(0, backBottom, 0, h);
  floorGrad.addColorStop(0, '#141926');
  floorGrad.addColorStop(0.45, '#0F131E');
  floorGrad.addColorStop(1, '#080B12');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(backLeft, backBottom);
  ctx.lineTo(backRight, backBottom);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Subtle brass-inlaid perspective floor tile grid
  ctx.strokeStyle = 'rgba(216, 178, 96, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 11; i++) {
    const z = i / 11;
    const pL = projectHall(-1.08, z, w, h);
    const pR = projectHall(1.08, z, w, h);
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y);
    ctx.lineTo(pR.x, pR.y);
    ctx.stroke();
  }
  for (let lx = -1; lx <= 1; lx += 0.25) {
    const f = projectHall(lx, -0.05, w, h);
    const b = projectHall(lx, 1.0, w, h);
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Static Long Perspective Carpets Base (extends seamlessly to bottom edge)
  const zStart = -0.20;
  const zEnd = 1.0;
  for (const id of CORRIDOR_IDS) {
    const cfg = CORRIDORS[id];
    const isPns = id === 'pns';
    const frontCenter = projectHall(cfg.carpetStartX, zStart, w, h);
    const backCenter = projectHall(cfg.laneX, zEnd, w, h);
    const halfWidthFront = w * 0.122;
    const halfWidthBack = w * 0.06;

    const carpetGrad = ctx.createLinearGradient(frontCenter.x, frontCenter.y, backCenter.x, backCenter.y);
    carpetGrad.addColorStop(0, cfg.carpetDeepColor);
    carpetGrad.addColorStop(0.55, cfg.carpetColor);
    carpetGrad.addColorStop(1, isPns ? '#E3B234' : cfg.primaryColor);

    ctx.beginPath();
    ctx.moveTo(frontCenter.x - halfWidthFront, frontCenter.y);
    ctx.lineTo(backCenter.x - halfWidthBack, backCenter.y);
    ctx.lineTo(backCenter.x + halfWidthBack, backCenter.y);
    ctx.lineTo(frontCenter.x + halfWidthFront, frontCenter.y);
    ctx.closePath();
    ctx.fillStyle = carpetGrad;
    ctx.fill();

    // Woven metallic border
    ctx.strokeStyle = isPns ? '#FFF2B2' : cfg.trimColor;
    ctx.lineWidth = isPns ? 3.2 : 2.3;
    ctx.beginPath();
    ctx.moveTo(frontCenter.x - halfWidthFront, frontCenter.y);
    ctx.lineTo(backCenter.x - halfWidthBack, backCenter.y);
    ctx.moveTo(frontCenter.x + halfWidthFront, frontCenter.y);
    ctx.lineTo(backCenter.x + halfWidthBack, backCenter.y);
    ctx.stroke();

    // Inner filigree pinstripe
    ctx.strokeStyle = isPns ? 'rgba(255, 250, 224, 0.55)' : 'rgba(255, 240, 196, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(frontCenter.x - halfWidthFront * 0.8, frontCenter.y);
    ctx.lineTo(backCenter.x - halfWidthBack * 0.8, backCenter.y);
    ctx.moveTo(frontCenter.x + halfWidthFront * 0.8, frontCenter.y);
    ctx.lineTo(backCenter.x + halfWidthBack * 0.8, backCenter.y);
    ctx.stroke();
  }

  // Static Side Marble Colonnades
  const columnDepths = [0.28, 0.65];
  for (const z of columnDepths) {
    for (const side of [-1, 1]) {
      const base = projectHall(side * 1.04, z, w, h);
      const colW = 18 + (1 - z) * 14;
      const colH = 260 * base.scale;
      const x = base.x - colW * 0.5;
      const topY = base.y - colH;

      const colGrad = ctx.createLinearGradient(x, topY, x + colW, topY);
      colGrad.addColorStop(0, '#0C0F18');
      colGrad.addColorStop(0.35, '#252C3D');
      colGrad.addColorStop(0.65, '#171C28');
      colGrad.addColorStop(1, '#090B12');
      ctx.fillStyle = colGrad;
      ctx.fillRect(x, topY, colW, colH);

      ctx.fillStyle = '#C99E3A';
      ctx.fillRect(x - 3, base.y - 8 * base.scale, colW + 6, 8 * base.scale);
      ctx.fillRect(x - 3, topY, colW + 6, 7 * base.scale);
    }
  }
}

function ensureBackdropCanvas(w: number, h: number): HTMLCanvasElement {
  if (!cachedBackdrop || cachedBackdropW !== w || cachedBackdropH !== h) {
    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const octx = offscreen.getContext('2d');
    if (octx) {
      renderStaticHallBackdrop(octx, w, h);
    }
    cachedBackdrop = offscreen;
    cachedBackdropW = w;
    cachedBackdropH = h;
  }
  return cachedBackdrop;
}

function drawDynamicCarpetLighting(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: SimulationState
) {
  const zStart = -0.20;
  const zEnd = 1.0;
  const halfWidthFront = w * 0.122;
  const halfWidthBack = w * 0.06;

  for (const id of CORRIDOR_IDS) {
    const cfg = CORRIDORS[id];
    const pulse = state.corridorPulse[id];
    const isPns = id === 'pns';

    const frontCenter = projectHall(cfg.carpetStartX, zStart, w, h);
    const backCenter = projectHall(cfg.laneX, zEnd, w, h);

    // 1. Traveling luminous sheen band along the carpet trapezoid (clip-free for 60fps speed)
    const waveOffset = id === 'pengusaha' ? 0 : id === 'karyawan' ? 0.33 : 0.66;
    const waveT = (state.elapsed * 0.36 + waveOffset) % 1.0;
    const zBandA = Math.max(zStart, -0.1 + waveT * 1.05 - 0.08);
    const zBandB = Math.min(zEnd, zBandA + 0.14);
    const pA = projectHall(
      cfg.carpetStartX + (cfg.laneX - cfg.carpetStartX) * Math.max(0, zBandA),
      zBandA,
      w,
      h
    );
    const pB = projectHall(
      cfg.carpetStartX + (cfg.laneX - cfg.carpetStartX) * Math.max(0, zBandB),
      zBandB,
      w,
      h
    );
    const wA = halfWidthFront + (halfWidthBack - halfWidthFront) * Math.max(0, (zBandA - zStart) / (zEnd - zStart));
    const wB = halfWidthFront + (halfWidthBack - halfWidthFront) * Math.max(0, (zBandB - zStart) / (zEnd - zStart));

    ctx.fillStyle = isPns
      ? `rgba(255, 234, 140, ${0.22 + pulse * 0.22})`
      : `rgba(255, 240, 200, ${0.14 + pulse * 0.2})`;
    ctx.beginPath();
    ctx.moveTo(pA.x - wA * 0.92, pA.y);
    ctx.lineTo(pB.x - wB * 0.92, pB.y);
    ctx.lineTo(pB.x + wB * 0.92, pB.y);
    ctx.lineTo(pA.x + wA * 0.92, pA.y);
    ctx.closePath();
    ctx.fill();

    // Reactive carpet pulse bloom
    if (pulse > 0.02) {
      ctx.fillStyle = isPns
        ? `rgba(255, 224, 110, ${pulse * 0.22})`
        : `${cfg.glowColor}${Math.round(pulse * 42)
            .toString(16)
            .padStart(2, '0')}`;
      ctx.beginPath();
      ctx.moveTo(frontCenter.x - halfWidthFront, frontCenter.y);
      ctx.lineTo(backCenter.x - halfWidthBack, backCenter.y);
      ctx.lineTo(backCenter.x + halfWidthBack, backCenter.y);
      ctx.lineTo(frontCenter.x + halfWidthFront, frontCenter.y);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Sweeping overhead volumetric spotlight cone onto each carpet
    const swayX =
      Math.sin(state.elapsed * 0.85 + (id === 'pns' ? 2.1 : id === 'karyawan' ? 1.0 : 0)) * 16;
    const spotOriginX = backCenter.x + swayX * 0.3;
    const spotOriginY = h * 0.08;
    ctx.fillStyle = isPns
      ? `rgba(255, 220, 110, ${0.075 + pulse * 0.08})`
      : `rgba(255, 234, 185, ${0.045 + pulse * 0.07})`;
    ctx.beginPath();
    ctx.moveTo(spotOriginX - 10, spotOriginY);
    ctx.lineTo(spotOriginX + 10, spotOriginY);
    ctx.lineTo(frontCenter.x + halfWidthFront * 1.15 + swayX, frontCenter.y);
    ctx.lineTo(frontCenter.x - halfWidthFront * 1.15 + swayX, frontCenter.y);
    ctx.closePath();
    ctx.fill();

    // 3. Pulsing warm brass floor uplights along the carpet borders
    for (let step = 1; step <= 5; step++) {
      const z = step / 5.4;
      const pCenter = projectHall(
        cfg.carpetStartX + (cfg.laneX - cfg.carpetStartX) * z,
        z,
        w,
        h
      );
      const halfW = halfWidthFront + (halfWidthBack - halfWidthFront) * z;
      const glow =
        0.55 +
        Math.sin(state.elapsed * 3.1 + step * 0.9 + (isPns ? 1 : 0)) * 0.25 +
        pulse * 0.3;
      const r = 2.4 + (1 - z) * 1.8;

      for (const side of [-1, 1]) {
        const sx = pCenter.x + side * (halfW + 4);
        const sy = pCenter.y;
        ctx.fillStyle = isPns
          ? `rgba(255, 232, 130, ${0.26 * glow})`
          : `rgba(255, 224, 150, ${0.2 * glow})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isPns ? '#FFF4B8' : '#F6D776';
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawChandeliers(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number) {
  const spots = [
    { x: w * 0.24, y: h * 0.085, scale: 0.8, offset: 0 },
    { x: w * 0.5, y: h * 0.058, scale: 0.96, offset: 0.9 },
    { x: w * 0.76, y: h * 0.085, scale: 0.8, offset: 1.7 },
  ];

  for (const s of spots) {
    const pulse = 0.88 + Math.sin(elapsed * 2.2 + s.offset) * 0.12;
    ctx.save();
    ctx.fillStyle = `rgba(255, 220, 135, ${0.13 * pulse})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y + 8 * s.scale, 52 * s.scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2 * s.scale;
    ctx.beginPath();
    ctx.moveTo(s.x, 0);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();

    ctx.fillStyle = '#F7DC88';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 6 * s.scale, 22 * s.scale, 5.5 * s.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5D1';
    for (let i = -3; i <= 3; i++) {
      const ox = s.x + i * 6.5 * s.scale;
      const oy = s.y + 5 * s.scale + Math.abs(i) * 1.2 * s.scale;
      ctx.beginPath();
      ctx.arc(ox, oy, 2 * s.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawGoldCrownCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = '#FFE47A';
  ctx.strokeStyle = '#7C540A';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 4);
  ctx.lineTo(cx - 13, cy - 5);
  ctx.lineTo(cx - 5, cy);
  ctx.lineTo(cx, cy - 8);
  ctx.lineTo(cx + 5, cy);
  ctx.lineTo(cx + 13, cy - 5);
  ctx.lineTo(cx + 11, cy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCorridorArchways(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: SimulationState
) {
  for (const id of CORRIDOR_IDS) {
    const cfg = CORRIDORS[id];
    const pulse = state.corridorPulse[id];
    const center = projectHall(cfg.laneX, 1.0, w, h);
    const isPns = id === 'pns';

    const archW = w * 0.205;
    const archH = h * 0.138;
    const archX = center.x - archW * 0.5;
    const archBottomY = center.y + 4;
    const archTopY = archBottomY - archH;

    ctx.save();

    // Soft portal ambient aura
    ctx.fillStyle = isPns
      ? `rgba(255, 224, 115, ${0.18 + pulse * 0.22})`
      : `${cfg.glowColor}${Math.round((0.14 + pulse * 0.2) * 255)
          .toString(16)
          .padStart(2, '0')}`;
    ctx.beginPath();
    ctx.arc(center.x, archBottomY - archH * 0.45, archW * (0.72 + pulse * 0.25), 0, Math.PI * 2);
    ctx.fill();

    // Portal doorway interior
    ctx.beginPath();
    ctx.moveTo(archX + 7, archBottomY);
    ctx.lineTo(archX + 7, archTopY + archW * 0.38);
    ctx.arc(center.x, archTopY + archW * 0.38, archW * 0.5 - 7, Math.PI, 0, false);
    ctx.lineTo(archX + archW - 7, archBottomY);
    ctx.closePath();

    const portalGrad = ctx.createLinearGradient(center.x, archTopY, center.x, archBottomY);
    if (isPns) {
      portalGrad.addColorStop(0, '#FFF6C8');
      portalGrad.addColorStop(0.45, '#EAB93E');
      portalGrad.addColorStop(1, '#5D4007');
    } else if (id === 'pengusaha') {
      portalGrad.addColorStop(0, '#A7F3D0');
      portalGrad.addColorStop(0.45, '#125F46');
      portalGrad.addColorStop(1, '#072219');
    } else {
      portalGrad.addColorStop(0, '#BFDBFE');
      portalGrad.addColorStop(0.45, '#1D3E7A');
      portalGrad.addColorStop(1, '#09152E');
    }
    ctx.fillStyle = portalGrad;
    ctx.fill();

    // Inner corridor perspective lines
    ctx.strokeStyle = isPns ? 'rgba(255, 248, 210, 0.55)' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(archX + 12, archBottomY);
    ctx.lineTo(center.x - archW * 0.14, archBottomY - archH * 0.46);
    ctx.lineTo(center.x + archW * 0.14, archBottomY - archH * 0.46);
    ctx.lineTo(archX + archW - 12, archBottomY);
    ctx.stroke();

    // Ornate archway border
    ctx.strokeStyle = isPns ? '#FFE07D' : cfg.trimColor;
    ctx.lineWidth = isPns ? 6.5 : 5;
    ctx.beginPath();
    ctx.moveTo(archX + 5, archBottomY);
    ctx.lineTo(archX + 5, archTopY + archW * 0.38);
    ctx.arc(center.x, archTopY + archW * 0.38, archW * 0.5 - 5, Math.PI, 0, false);
    ctx.lineTo(archX + archW - 5, archBottomY);
    ctx.stroke();

    if (isPns) {
      drawGoldCrownCrest(ctx, center.x, archTopY - 6);
    }

    // Engraved Luxury Corridor Plaque with clean gap between archways
    const plaqueW = archW * 0.92;
    const plaqueH = 22;
    const plaqueX = center.x - plaqueW * 0.5;
    const plaqueY = archTopY - 26;

    roundRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 6);
    if (isPns) {
      ctx.fillStyle = '#E3B438';
      ctx.fill();
      ctx.strokeStyle = '#FFF8D6';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0D121D';
      ctx.fill();
      ctx.strokeStyle = cfg.trimColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.font = '700 10.5px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isPns ? '#1B1304' : '#FFF7E2';
    ctx.fillText(cfg.shortLabel.toUpperCase(), center.x, plaqueY + plaqueH * 0.53);

    // Live Count badge etched cleanly under archway base
    const count = state.counts[id];
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = isPns ? '#FFF4C2' : '#DCE6F5';
    ctx.strokeStyle = '#07090F';
    ctx.lineWidth = 3;
    ctx.strokeText(`${count} masuk`, center.x, archBottomY - 12);
    ctx.fillText(`${count} masuk`, center.x, archBottomY - 12);

    ctx.restore();
  }
}

function drawAvatarCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  avatarUrl: string,
  fallbackText: string,
  bgColor: string,
  ringColor: string
) {
  ctx.save();

  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#07090F';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius + 1.6, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 0.4, 0, Math.PI * 2);
  ctx.clip();

  const img = getCachedImage(avatarUrl);
  if (img) {
    ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = bgColor;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = '#FFF8E7';
    ctx.font = `700 ${Math.max(10, Math.round(radius * 0.9))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initial = (fallbackText.trim()[0] || 'T').toUpperCase();
    ctx.fillText(initial, cx, cy + 1);
  }

  ctx.restore();
}

function drawNpcActor(ctx: CanvasRenderingContext2D, w: number, h: number, npc: NpcActor) {
  const pos = projectHall(npc.laneX, npc.depthZ, w, h);
  const cfg = CORRIDORS[npc.corridorId];
  const bob = Math.sin(npc.bobPhase) * 2.5;
  const s = pos.scale * 1.18;

  ctx.save();
  ctx.translate(pos.x, pos.y);

  // Brass pedestal aura ring on marble floor beside carpet
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 24 * s, 7.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = cfg.trimColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 2, 22 * s, 6.5 * s, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(0, bob);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#07090F';
  ctx.lineWidth = 3.6;
  roundRectPath(ctx, -13 * s, -34 * s, 26 * s, 28 * s, 8 * s);
  ctx.stroke();

  ctx.fillStyle = npc.suitColor;
  ctx.fill();

  ctx.strokeStyle = npc.accentColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Lapel accent
  ctx.fillStyle = npc.accentColor;
  ctx.beginPath();
  ctx.moveTo(-4.5 * s, -32 * s);
  ctx.lineTo(4.5 * s, -32 * s);
  ctx.lineTo(0, -19 * s);
  ctx.closePath();
  ctx.fill();

  // Prominent realistic portrait avatar
  drawAvatarCircle(
    ctx,
    0,
    -54 * s,
    20.5 * s,
    npc.avatarUrl,
    npc.name,
    npc.suitColor,
    npc.accentColor
  );

  // High-contrast NPC name label
  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.strokeStyle = '#06080D';
  ctx.lineWidth = 3.5;
  ctx.strokeText(npc.name, 0, 10 * s);
  ctx.fillStyle = '#FFF6DE';
  ctx.fillText(npc.name, 0, 10 * s);

  ctx.restore();
}

function drawVisitorActor(ctx: CanvasRenderingContext2D, w: number, h: number, visitor: VisitorActor) {
  const pos = projectHall(visitor.laneX, visitor.depthZ, w, h);
  const cfg = CORRIDORS[visitor.lockedCorridor];
  const s = pos.scale;
  const jumpScale = 1 - Math.min(0.42, visitor.jumpOffsetY / 75);

  ctx.save();
  ctx.globalAlpha = visitor.alpha;
  ctx.translate(pos.x, pos.y);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 18 * s * jumpScale, 6 * s * jumpScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (visitor.phase === 'HOPPING') {
    ctx.strokeStyle = cfg.glowColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 23 * s, 7.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, -visitor.jumpOffsetY * s);
  ctx.scale(visitor.scaleX, visitor.scaleY);

  const stride = visitor.phase === 'WALKING_TO_CORRIDOR' ? Math.sin(visitor.stridePhase) * 4 * s : 0;
  ctx.strokeStyle = '#07090F';
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5 * s, -8 * s);
  ctx.lineTo(-5 * s, -stride);
  ctx.moveTo(5 * s, -8 * s);
  ctx.lineTo(5 * s, stride);
  ctx.stroke();

  ctx.strokeStyle = '#FFF3D6';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-5 * s, -8 * s);
  ctx.lineTo(-5 * s, -stride);
  ctx.moveTo(5 * s, -8 * s);
  ctx.lineTo(5 * s, stride);
  ctx.stroke();

  ctx.strokeStyle = '#07090F';
  ctx.lineWidth = 4;
  roundRectPath(ctx, -11.5 * s, -30 * s, 23 * s, 23 * s, 8 * s);
  ctx.stroke();

  ctx.fillStyle = visitor.suitColor;
  ctx.fill();

  ctx.strokeStyle = visitor.rimColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const armRaise = visitor.phase === 'HOPPING' ? -12 * s : Math.sin(visitor.stridePhase) * 4 * s;
  ctx.strokeStyle = '#07090F';
  ctx.lineWidth = 4.5 * s;
  ctx.beginPath();
  ctx.moveTo(-11 * s, -24 * s);
  ctx.lineTo(-18 * s, -18 * s + armRaise);
  ctx.moveTo(11 * s, -24 * s);
  ctx.lineTo(18 * s, -18 * s + armRaise);
  ctx.stroke();

  ctx.strokeStyle = visitor.rimColor;
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(-11 * s, -24 * s);
  ctx.lineTo(-18 * s, -18 * s + armRaise);
  ctx.moveTo(11 * s, -24 * s);
  ctx.lineTo(18 * s, -18 * s + armRaise);
  ctx.stroke();

  drawAvatarCircle(
    ctx,
    0,
    -45 * s,
    15 * s,
    visitor.avatarUrl,
    visitor.nickname,
    visitor.suitColor,
    visitor.rimColor
  );

  const label = visitor.nickname.length > 14 ? `${visitor.nickname.slice(0, 13)}…` : visitor.nickname;
  ctx.font = `700 ${Math.max(10, Math.round(11.5 * s))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.strokeStyle = '#05070B';
  ctx.lineWidth = 3.8;
  ctx.strokeText(`@${label}`, 0, -64 * s);
  ctx.fillStyle = '#FFF9E8';
  ctx.fillText(`@${label}`, 0, -64 * s);

  ctx.restore();
}

function drawSurpriseBalloon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  balloon: SurpriseBalloon
) {
  const bx = balloon.x * w;
  const by = balloon.y * h;
  const rx = balloon.radius * w;
  const ry = rx * 1.24;

  const fade =
    balloon.age > balloon.maxAge * 0.72
      ? Math.max(0, 1 - (balloon.age - balloon.maxAge * 0.72) / (balloon.maxAge * 0.28))
      : 1;
  const popScale = Math.min(1, balloon.age / 0.16);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(bx, by);
  ctx.scale(popScale, popScale);

  ctx.strokeStyle = 'rgba(255, 232, 168, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, ry);
  ctx.quadraticCurveTo(
    Math.sin(balloon.swayPhase) * 6,
    ry + 12,
    -Math.sin(balloon.swayPhase) * 4,
    ry + 24
  );
  ctx.stroke();

  // Fast glossy two-tone balloon fill (no radial gradient allocation per frame)
  ctx.fillStyle = balloon.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(10, 12, 18, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Specular highlight oval
  ctx.fillStyle = balloon.highlightColor;
  ctx.globalAlpha = fade * 0.65;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.32, -ry * 0.32, rx * 0.26, ry * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSurpriseBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  banner: SurpriseBanner
) {
  const bx = banner.x * w;
  const by = banner.y * h;
  const cfg = CORRIDORS[banner.corridorId];

  const enterT = Math.min(1, banner.age / 0.22);
  const scale = 0.7 + 0.3 * Math.sin(enterT * Math.PI * 0.5);
  const fade =
    banner.age > banner.maxAge * 0.75
      ? Math.max(0, 1 - (banner.age - banner.maxAge * 0.75) / (banner.maxAge * 0.25))
      : 1;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(bx, by);
  ctx.scale(scale, scale);

  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  const textWidth = ctx.measureText(banner.headline).width;
  const boxW = Math.min(w * 0.72, Math.max(182, textWidth + 30));
  const boxH = 44;

  // Fast crisp drop shadow offset (avoids expensive shadowBlur pass)
  roundRectPath(ctx, -boxW * 0.5 + 2, -boxH + 4, boxW, boxH, 10);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();

  roundRectPath(ctx, -boxW * 0.5, -boxH, boxW, boxH, 10);
  ctx.fillStyle = '#111623';
  ctx.fill();

  ctx.strokeStyle = banner.corridorId === 'pns' ? '#FFE07D' : cfg.trimColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#111623';
  ctx.beginPath();
  ctx.moveTo(-7, -1);
  ctx.lineTo(7, -1);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();

  ctx.font = '700 9.5px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = banner.corridorId === 'pns' ? '#FFE07D' : cfg.glowColor;
  ctx.fillText(`BALON SURPRISE · ${banner.corridorName.toUpperCase()}`, 0, -boxH + 13);

  ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFF9EA';
  ctx.fillText(banner.headline, 0, -boxH + 30, boxW - 18);

  ctx.restore();
}

export function renderCareerHallFrame(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  width: number = LOGICAL_WIDTH,
  height: number = LOGICAL_HEIGHT
) {
  ctx.clearRect(0, 0, width, height);

  // 1. Blit pre-rendered luxury architectural backdrop & long carpets
  const backdrop = ensureBackdropCanvas(width, height);
  ctx.drawImage(backdrop, 0, 0);

  // 2. Dynamic lighting effects on the carpet corridors & chandeliers
  drawDynamicCarpetLighting(ctx, width, height, state);
  drawChandeliers(ctx, width, height, state.elapsed);

  // 3. Three grand upper corridors (Pengusaha, Karyawan, PNS Emas)
  drawCorridorArchways(ctx, width, height, state);

  // 4. Sort actors (3 NPCs + active visitors) back-to-front by depthZ
  type DrawableActor =
    | { kind: 'npc'; depthZ: number; data: NpcActor }
    | { kind: 'visitor'; depthZ: number; data: VisitorActor };

  const actors: DrawableActor[] = [
    ...state.npcs.map((npc) => ({ kind: 'npc' as const, depthZ: npc.depthZ, data: npc })),
    ...state.visitors.map((vis) => ({ kind: 'visitor' as const, depthZ: vis.depthZ, data: vis })),
  ];
  actors.sort((a, b) => b.depthZ - a.depthZ);

  for (const actor of actors) {
    if (actor.kind === 'npc') {
      drawNpcActor(ctx, width, height, actor.data);
    } else {
      drawVisitorActor(ctx, width, height, actor.data);
    }
  }

  // 5. Confetti particles
  for (const p of state.confetti) {
    const fade = 1 - p.age / p.maxAge;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(p.x * width, p.y * height);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
    ctx.restore();
  }

  // 6. Balon Surprise Ucapan
  for (const balloon of state.balloons) {
    drawSurpriseBalloon(ctx, width, height, balloon);
  }
  for (const banner of state.banners) {
    drawSurpriseBanner(ctx, width, height, banner);
  }
}
