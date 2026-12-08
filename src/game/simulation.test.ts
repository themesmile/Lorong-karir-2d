import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSimulationState,
  pickRandomCorridor,
  projectHall,
  spawnVisitor,
  stepSimulation,
} from './simulation';
import { CORRIDORS, CORRIDOR_IDS } from './types';

function makeSequenceRng(values: number[]): () => number {
  let idx = 0;
  return () => {
    const val = values[idx % values.length];
    idx += 1;
    return val;
  };
}

test('projectHall produces non-isometric vertical 1-point perspective converging at top', () => {
  const width = 540;
  const height = 960;
  const frontLeft = projectHall(-0.66, 0, width, height);
  const topLeft = projectHall(-0.66, 1, width, height);
  const frontRight = projectHall(0.66, 0, width, height);
  const topRight = projectHall(0.66, 1, width, height);

  // Top corridor is higher on screen (smaller Y) and narrower horizontally than foreground
  assert.ok(topLeft.y < frontLeft.y);
  assert.ok(topLeft.scale < frontLeft.scale);
  assert.ok(topRight.x - topLeft.x < frontRight.x - frontLeft.x);
});

test('pickRandomCorridor chooses uniformly across all 3 corridors with zero prerequisites', () => {
  assert.equal(pickRandomCorridor(() => 0.05), 'pengusaha');
  assert.equal(pickRandomCorridor(() => 0.45), 'karyawan');
  assert.equal(pickRandomCorridor(() => 0.85), 'pns');
});

test('visitor hops first before walking into single locked corridor, triggers surprise balloon, and vanishes', () => {
  const state = createInitialSimulationState();
  // First rng call (0.85) picks 'pns'
  const rng = makeSequenceRng([0.85, 0.2, 0.5, 0.1, 0.7]);
  const visitor = spawnVisitor(state, { uniqueId: 'budi_live', nickname: 'Budi Live' }, rng);

  assert.equal(visitor.phase, 'HOPPING');
  assert.equal(visitor.lockedCorridor, 'pns');

  // Step 0.5s: still hopping joyfully in entrance area
  for (let i = 0; i < 10; i++) {
    stepSimulation(state, 0.05, rng);
  }
  assert.equal(visitor.phase, 'HOPPING');
  assert.equal(state.counts.pns, 0);

  // Step through hop duration until WALKING_TO_CORRIDOR
  for (let i = 0; i < 40; i++) {
    stepSimulation(state, 0.05, rng);
  }
  assert.equal(visitor.phase, 'WALKING_TO_CORRIDOR');
  assert.equal(visitor.lockedCorridor, 'pns');

  // Step until portal entry triggers surprise balloons & vanishes
  let sawEntered = false;
  for (let i = 0; i < 80; i++) {
    stepSimulation(state, 0.05, rng, {
      onCorridorEntered: (corridorId) => {
        sawEntered = true;
        assert.equal(corridorId, 'pns');
      },
    });
  }

  assert.equal(sawEntered, true);
  // Strictly ONLY pns incremented; pengusaha & karyawan remain 0
  assert.equal(state.counts.pns, 1);
  assert.equal(state.counts.pengusaha, 0);
  assert.equal(state.counts.karyawan, 0);
  assert.equal(state.totalEntered, 1);

  // Visitor must have vanished completely and been removed
  assert.equal(state.visitors.length, 0);

  // Balon surprise ucapan and congratulatory banner were spawned
  assert.ok(state.balloons.length > 0);
  assert.equal(state.banners.length, 1);
  assert.equal(state.banners[0].corridorId, 'pns');
  assert.match(state.banners[0].headline, /Budi Live/);
});

test('3 permanent NPCs exist and PNS corridor is styled in gold', () => {
  const state = createInitialSimulationState();
  assert.equal(state.npcs.length, 3);
  assert.deepEqual(
    state.npcs.map((n) => n.corridorId),
    [...CORRIDOR_IDS]
  );
  // Verify PNS primary/trim colors are golden hex hues
  assert.equal(CORRIDORS.pns.shortLabel, 'PNS Emas');
  assert.ok(CORRIDORS.pns.primaryColor.toUpperCase().includes('E6B8'));
});
