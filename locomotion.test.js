import test from 'node:test';
import assert from 'node:assert/strict';
import { spatialIndex, moveWalker, moveVehicle, jumpWalker, BODY_HEIGHT } from './collision.js';
import { RAMPS } from './systems.js';
function state(x, z, elevation = 0) { return { position: { x, y: .18 + elevation, z }, elevation, vy: 0, airborne: false }; }
const dt = 1 / 60;
test('Bürgersteig mit tatsächlichen 33 × 33 × .35 Maßen: herunter- und hinauflaufen', () => {
  const index = spatialIndex([{ x: 24, z: 24, y: -.025, w: 33, d: 33, h: .35, walkable: true }]);
  const actor = state(7.7, 24, .195);
  for (let i = 0; i < 30; i++) moveWalker(actor, -.06, 0, dt, index);
  assert.ok(actor.position.x < 6.1, 'nicht an der Bordsteinkante hängen bleiben');
  assert.ok(actor.elevation < .01);
  for (let i = 0; i < 35; i++) moveWalker(actor, .06, 0, dt, index);
  assert.ok(actor.position.x > 7.8); assert.ok(Math.abs(actor.elevation - .195) < .001);
});
test('Reale Eingangsstufen: von oberer über untere Stufe auf die Straße', () => {
  const index = spatialIndex([
    { x: 0, z: -.2, y: .425, w: 1.5, d: .55, h: .15, walkable: true },
    { x: 0, z: 0, y: .175, w: 1.8, d: .75, h: .15, walkable: true },
  ]);
  const actor = state(0, -.3, .445);
  for (let i = 0; i < 50; i++) moveWalker(actor, 0, .04, dt, index);
  assert.ok(actor.position.z > 1.4); assert.ok(actor.elevation < .01);
});
test('Auf einer Bank landen und ohne Feststecken herunterlaufen', () => {
  const index = spatialIndex([
    { x: 0, z: 0, y: .605, w: 2, d: .72, h: .09, walkable: true },
    { x: 0, z: .34, y: .8, w: 2, d: .12, h: .7 },
  ]);
  const actor = state(0, -.15, 2.4); actor.airborne = true; actor.vy = -2;
  for (let i = 0; i < 100; i++) moveWalker(actor, 0, 0, dt, index);
  assert.ok(Math.abs(actor.elevation - .565) < .002, 'auf der Sitzfläche stehen, nicht darin');
  for (let i = 0; i < 90; i++) moveWalker(actor, 0, -.04, dt, index);
  assert.ok(actor.position.z < -2); assert.ok(actor.elevation < .01);
});
test('Auch nicht als Stufe markierte feste Oberseiten fangen einen Fall ab', () => {
  const index = spatialIndex([{ x: 0, z: 0, y: .2, h: 1.2, w: 2, d: 2 }]);
  const actor = state(0, 0, 3); actor.airborne = true; actor.vy = -8;
  for (let i = 0; i < 100; i++) moveWalker(actor, 0, 0, dt, index);
  assert.ok(Math.abs(actor.elevation - 1.27) < .002);
});
test('Eine versehentlich überlappte Sitzfläche lässt sich verlassen', () => {
  const index = spatialIndex([{ x: 0, z: 0, y: .605, w: 2, d: .72, h: .09, walkable: true }]);
  const actor = state(0, 0);
  for (let i = 0; i < 60; i++) moveWalker(actor, 0, -.04, dt, index);
  assert.ok(actor.position.z < -1.5);
});
test('Der Kopf geht beim Springen nicht durch eine niedrige Überdachung', () => {
  const index=spatialIndex([{x:0,z:0,y:2.3,h:.2,w:4,d:4}]),actor=state(0,0);
  jumpWalker(actor);let highest=0;
  for(let i=0;i<100;i++){moveWalker(actor,0,0,dt,index);highest=Math.max(highest,actor.elevation);}
  assert.ok(highest+.13+BODY_HEIGHT<=2.301);assert.equal(actor.airborne,false);
});
test('Rampe: niedrige Seiteneinfahrt ist für Auto und Fußgänger blockiert', () => {
  const r = RAMPS[0], index = spatialIndex([]), z = r.z - r.length / 2 + 1;
  const actor = state(r.x + r.width / 2 + 1, z);
  for (let i = 0; i < 80; i++) moveWalker(actor, -.04, 0, dt, index);
  assert.ok(actor.position.x >= r.x + r.width / 2 + .25);
  const car = { mesh: { position: { x: r.x + r.width / 2 + 3, y: .18, z } }, yaw: -Math.PI / 2, elevation: 0, speed: 10 };
  for (let i = 0; i < 80; i++) moveVehicle(car, -.04, 0, index, [car]);
  assert.ok(car.mesh.position.x >= r.x + r.width / 2 + 2.2);
});
