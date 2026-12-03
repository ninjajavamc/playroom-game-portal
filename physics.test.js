import test from 'node:test';
import assert from 'node:assert/strict';
import { spatialIndex, moveWalker, jumpWalker, moveVehicle } from './collision.js';
import { blocked } from './world.js';
import { updateJump, updateLaw, reportCrime, newLawState, RAMPS } from './systems.js';
import { purchase } from './weapons.js';
import { signalColor } from './traffic.js';
const empty = spatialIndex([]);
function car(x = 0, z = 0) { return { mesh: { position: { x, y: .18, z }, rotation: {} }, yaw: 0, elevation: 0, speed: 10, health: 100 }; }
test('Rampen sind begehbare Flächen; hohe Rückseite ist solide', () => {
  const r = RAMPS[0], state = { position: { x: r.x, y: .18, z: r.z - r.length / 2 - .2 }, elevation: 0, vy: 0 };
  for (let i = 0; i < 80; i++) moveWalker(state, 0, .1, .02, empty);
  assert.ok(state.elevation > 1.8);
  const back = { position: { x: r.x, y: .18, z: r.z + r.length / 2 + .4 }, elevation: 0, vy: 0 };
  for (let i = 0; i < 10; i++) moveWalker(back, 0, -.1, .02, empty);
  assert.ok(back.position.z > r.z + r.length / 2);
});
test('Häuser und gedrehte Fahrzeuge blockieren Menschen', () => {
  const index = spatialIndex([{ x: 5, z: 0, w: 2, d: 3, h: 4, y: 0 }]);
  const walker = { position: { x: 0, y: .18, z: 0 }, elevation: 0, vy: 0 };
  for (let i = 0; i < 80; i++) moveWalker(walker, .1, 0, .02, index);
  assert.ok(walker.position.x < 3.8);
  const vehicle = car(0, 0); vehicle.yaw = Math.PI / 2;
  const person = { position: { x: -5, y: .18, z: 0 }, elevation: 0, vy: 0 };
  for (let i = 0; i < 80; i++) moveWalker(person, .1, 0, .02, empty, [vehicle]);
  assert.ok(person.position.x < -2.4);
});
test('Autos überlappen nicht und können nach Kontakt zurücksetzen', () => {
  const first = car(0, 0), second = car(0, 4.2);
  moveVehicle(first, 0, .5, empty, [first, second]); assert.equal(first.mesh.position.z, 0);
  moveVehicle(first, 0, -.8, empty, [first, second]); assert.ok(first.mesh.position.z < -.5);
});
test('Springen folgt Schwerkraft und landet wieder', () => {
  const state = { position: { x: 0, y: .18, z: 0 }, elevation: 0, vy: 0 };
  assert.equal(jumpWalker(state), true); assert.equal(jumpWalker(state), false);
  let highest = 0; for (let i = 0; i < 100; i++) { moveWalker(state, 0, 0, .02, empty); highest = Math.max(highest, state.elevation); }
  assert.ok(highest > 1); assert.equal(state.airborne, false);
});
test('Auch harte Reifenlandungen verursachen keinen Schaden; Dachlandungen schon', () => {
  const wheels = car(); Object.assign(wheels, { airborne: true, verticalSpeed: -25, elevation: .1, pitch: 0, airRoll: 0 });
  updateJump(wheels, .04); assert.equal(wheels.health, 100); assert.equal(wheels.landingThisStep.wheels, true);
  const roof = car(); Object.assign(roof, { airborne: true, verticalSpeed: -15, elevation: .1, pitch: Math.PI, airRoll: 0 });
  updateJump(roof, .04); assert.ok(roof.health < 100); assert.equal(roof.overturned, true);
});
test('Festnahme erfordert einen nahen ausgestiegenen Beamten und sechs Sekunden', () => {
  const law = newLawState(); reportCrime(law);
  assert.equal(updateLaw(law, 10, 2, 0, false, Infinity, 1.7), null);
  assert.equal(law.capture, 0);
  assert.equal(updateLaw(law, 5, 2, 0, false, 1, 1.7), null);
  assert.equal(updateLaw(law, 1, 2, 0, false, 1, 1.7), 'busted');
});
test('Käufe kosten Geld, Ampelphasen widersprechen sich nicht', () => {
  const inventory = { owned: {}, ammo: {}, equipped: null };
  assert.equal(purchase(inventory, 'pistol', 200).ok, false);
  const result = purchase(inventory, 'pistol', 600); assert.equal(result.money, 300); assert.equal(inventory.ammo.pistol, 18);
  for (let t = 0; t < 64; t++) assert.ok(!(signalColor(t, 144, 48, true) === 'green' && signalColor(t, 144, 48, false) === 'green'));
  assert.equal(blocked(5, 0, .3, spatialIndex([{ x: 5, z: 0, y: 3, h: 1, w: 2, d: 2 }]), 0, 1.8), false);
});
