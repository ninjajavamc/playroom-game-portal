import test from 'node:test';
import assert from 'node:assert/strict';
import { blocked, slide, MISSIONS, LIMIT } from './world.js';
const buildings = [{ x: 10, z: 10, w: 8, d: 8 }];
test('Gebäude, Ecken und Kartenrand blockieren Bewegung', () => {
  assert.equal(blocked(10, 10, 1, buildings), true);
  assert.equal(blocked(5.5, 5.5, 1, buildings), true);
  assert.equal(blocked(0, 0, 1, buildings), false);
  assert.equal(blocked(LIMIT, 0, 1, buildings), true);
});
test('An einer Wand entlanggleiten statt hindurchlaufen', () => {
  const pos = { x: 4, z: 10 };
  assert.equal(slide(pos, 2, 1, 1, buildings), true);
  assert.deepEqual(pos, { x: 4, z: 11 });
});
test('Freie Bewegung und erreichbare Missionspunkte', () => {
  const pos = { x: 0, z: 0 };
  assert.equal(slide(pos, 1, 2, .5, buildings), false);
  assert.deepEqual(pos, { x: 1, z: 2 });
  for (const m of MISSIONS) {
    assert.ok(Math.abs(m.x) < LIMIT - 3 && Math.abs(m.z) < LIMIT - 3);
  }
});
