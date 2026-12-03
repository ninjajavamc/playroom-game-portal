import test from 'node:test';
import assert from 'node:assert/strict';
import { inWater, SHORE, ROADS } from './world.js';
import { rampSurface, RAMPS, CAR_GROUND_Y, damageVehicle, newLawState, reportCrime, updateLaw, nextPoliceNode, updateJump } from './systems.js';

test('Schäden bis zum Totalschaden, kleine Berührungen bleiben harmlos', () => {
  const car = { health: 100 };
  assert.equal(damageVehicle(car, 3), 0);
  damageVehicle(car, 20); assert.ok(car.health < 60 && car.health > 0);
  damageVehicle(car, 60); assert.equal(car.health, 0);
});
test('Fahndung: Straftat, Flucht, erneute Straftat und Festnahme', () => {
  const law = newLawState(); reportCrime(law); assert.equal(law.heat, 1);
  for (let i = 0; i < 10; i++) updateLaw(law, 1, 100, 10);
  assert.equal(law.heat, 1);
  reportCrime(law, 3); assert.equal(law.heat, 3); assert.equal(law.quiet, 0);
  for (let i = 0; i < 40; i++) updateLaw(law, 1, 100, 10);
  assert.equal(law.heat, 0);
  reportCrime(law); updateLaw(law, 5, 3, 0);
  assert.equal(updateLaw(law, 1, 3, 0), 'busted'); assert.equal(law.heat, 0);
});
test('Keine Festnahme in der Luft oder beim Schwimmen', () => {
  const law = newLawState(); reportCrime(law);
  for (let i = 0; i < 8; i++) assert.equal(updateLaw(law, 1, 2, 0, true), null);
  assert.equal(law.capture, 0);
});
test('Polizei fährt auf Straßenkanten und erreicht das Ziel', () => {
  let node = { x: -144, z: 144 }; const target = { x: 95, z: -140 };
  for (let i = 0; i < 12; i++) {
    const next = nextPoliceNode(node, target);
    assert.ok(ROADS.includes(next.x) && ROADS.includes(next.z));
    assert.ok((next.x === node.x || next.z === node.z));
    assert.ok(Math.abs(next.x - node.x) + Math.abs(next.z - node.z) <= 48);
    node = next;
  }
  assert.deepEqual(node, { x: 96, z: -144 });
});
test('Rampenoberfläche und physischer Sprung mit Landung', () => {
  const ramp = RAMPS[0];
  assert.equal(rampSurface(ramp.x, ramp.z).height, ramp.height / 2);
  assert.equal(rampSurface(30, 30), null);
  const car = { mesh: { position: { x: ramp.x, y: .18, z: ramp.z + ramp.length / 2 - .2 }, rotation: {} }, yaw: 0, speed: 24, elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0 };
  updateJump(car, .016); assert.ok(car.elevation > 3);
  car.mesh.position.z = ramp.z + ramp.length / 2 + .2; updateJump(car, .016); assert.equal(car.airborne, true);
  let highest = car.elevation, landed = 0;
  for (let i = 0; i < 200; i++) { landed = Math.max(landed, updateJump(car, .016)); highest = Math.max(highest, car.elevation); }
  assert.ok(highest > ramp.height); assert.ok(landed > 0);
  assert.equal(car.airborne, false); assert.equal(car.mesh.position.y, CAR_GROUND_Y);
});
test('Wasser beginnt erst außerhalb der Insel', () => {
  assert.equal(inWater(0, SHORE), false);
  assert.equal(inWater(0, SHORE + .1), true);
  assert.equal(inWater(-SHORE - 1, 0), true);
});
