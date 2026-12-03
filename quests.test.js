import test from 'node:test';
import assert from 'node:assert/strict';
import { interactPolice, POLICE_DESK, EVIDENCE, POLICE_REWARD, loadProgress } from './quests.js';
import { hurt, updateVitals, respawnData, HOSPITAL, STATION_SPAWN } from './life.js';
import { driveVehicle } from './systems.js';
test('Polizeiauftrag: abholen, zurückbringen, Geld genau einmal auszahlen', () => {
  const quest = { stage: 'idle', cooldown: 0 };
  assert.equal(interactPolice(quest, POLICE_DESK, 1).type, 'blocked');
  assert.equal(interactPolice(quest, POLICE_DESK, 0).type, 'started');
  assert.equal(interactPolice(quest, POLICE_DESK, 0).type, 'far');
  assert.equal(interactPolice(quest, EVIDENCE, 0).type, 'picked-up');
  assert.equal(interactPolice(quest, POLICE_DESK, 0).amount, POLICE_REWARD);
  assert.equal(interactPolice(quest, POLICE_DESK, 0).type, 'blocked');
});
test('Geld von Polizeiaufträgen bleibt nach Neuladen erhalten', () => {
  assert.deepEqual(loadProgress({ getItem: () => JSON.stringify({ completed: 2, money: 1100 }) }), { completed: 2, money: 1100 });
  assert.equal(loadProgress({ getItem: () => JSON.stringify({ completed: 2 }) }).money, 500);
  assert.deepEqual(loadProgress({ getItem: () => 'kaputt' }), { completed: 0, money: 0 });
});
test('Gesundheit, Erschöpfung im Wasser und Wiederbelebung', () => {
  const vitals = { health: 100, oxygen: 100 };
  hurt(vitals, 35); assert.equal(vitals.health, 65);
  for (let i = 0; i < 40; i++) updateVitals(vitals, 1, true);
  assert.equal(vitals.health, 0); assert.equal(vitals.oxygen, 0);
  const hospital = respawnData('hospital', 650);
  assert.deepEqual(hospital.position, HOSPITAL); assert.equal(hospital.health, 100); assert.equal(hospital.money, 550);
  const police = respawnData('police', 20);
  assert.deepEqual(police.position, STATION_SPAWN); assert.equal(police.money, 0);
});
test('Fahrphysik: sanfte Lenkung, Rückwärtsfahrt und Bremsen', () => {
  const car = { health: 100, speed: 0, yaw: 0, airborne: false };
  for (let i = 0; i < 120; i++) driveVehicle(car, 1, 0, false, 1 / 60);
  assert.ok(car.speed > 15); assert.equal(car.yaw, 0);
  driveVehicle(car, 1, 1, false, 1 / 60); assert.ok(car.steer > 0 && car.steer < .2);
  const yaw = car.yaw; assert.ok(yaw > 0);
  for (let i = 0; i < 90; i++) driveVehicle(car, 0, 0, true, 1 / 60);
  assert.ok(car.speed < .1);
  for (let i = 0; i < 60; i++) driveVehicle(car, -1, 0, false, 1 / 60);
  assert.ok(car.speed < 0 && car.speed >= -11);
});
