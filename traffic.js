import * as THREE from './vendor/three.module.js';
import { ROADS } from './world.js?v=realism-3';
import { moveVehicle } from './collision.js?v=realism-3';
export function signalColor(time, x, z, northSouth) {
  const phase = ((time + (Math.round(x / 48) + Math.round(z / 48)) * 1.7) % 32 + 32) % 32;
  const local = northSouth ? phase : (phase + 16) % 32;
  return local < 12 ? 'green' : local < 15 ? 'amber' : 'red';
}
export function createTraffic(scene, box) {
  const signals = [], controlled = (x, z) => [-240, 240, -144, 144, -384, 384].includes(x) || [-240, 240, -144, 144, -384, 384].includes(z);
  for (const x of ROADS) for (const z of ROADS) if (controlled(x, z)) {
    for (const ns of [true, false]) {
      const p = { x: x + (ns ? 6.7 : -8.7), z: z + (ns ? 8.7 : 6.7) };
      box(.14, 4, .14, p.x, 2, p.z, '#364148'); box(.5, 1.45, .35, p.x, 4.1, p.z, '#263038');
      const lights = {};
      for (const [i, color] of ['red', 'amber', 'green'].entries()) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(.14, 6, 6), new THREE.MeshBasicMaterial({ color: '#182126' }));
        lamp.position.set(p.x, 4.55 - i * .42, p.z + .2); scene.add(lamp); lights[color] = lamp;
      }
      signals.push({ x, z, ns, lights });
    }
  }
  let last = -1;
  return {
    updateSignals(time) { if (Math.floor(time * 3) === last) return; last = Math.floor(time * 3); for (const s of signals) { const active = signalColor(time, s.x, s.z, s.ns); for (const color of ['red', 'amber', 'green']) s.lights[color].material.color.set(active === color ? { red: '#f14e4e', amber: '#efb84d', green: '#8edd8e' }[color] : '#182126'); } },
    updateCar(car, dt, time, player, cars, index) {
      const p = car.mesh.position, goal = car.traffic.route[car.traffic.index], dx = goal[0] - p.x, dz = goal[1] - p.z, distance = Math.hypot(dx, dz);
      if (distance < .2) { car.traffic.index = (car.traffic.index + 1) % car.traffic.route.length; return; }
      const vx = dx / distance, vz = dz / distance, ns = Math.abs(vz) > Math.abs(vx); let targetSpeed = 9;
      for (const r of ROADS) {
        const d = (r - (ns ? p.z : p.x)) * Math.sign(ns ? vz : vx);
        const x = ns ? goal[0] : r, z = ns ? r : goal[1];
        if (d >= 6.5 && d < 24 && controlled(x, z) && signalColor(time, x, z, ns) !== 'green') targetSpeed = Math.min(targetSpeed, Math.sqrt(Math.max(0, d - 8) * 7));
      }
      for (const actor of [player, ...cars.filter(c => c !== car).map(c => c.mesh.position)]) {
        const ax = actor.x - p.x, az = actor.z - p.z, ahead = ax * vx + az * vz, side = Math.abs(ax * vz - az * vx);
        if (ahead > 0 && ahead < 14 && side < 2.3) targetSpeed = Math.min(targetSpeed, Math.sqrt(Math.max(0, ahead - 5) * 7));
      }
      if (car.health <= 0) targetSpeed = 0;
      car.speed += (targetSpeed - car.speed) * (1 - Math.exp(-4 * dt));
      car.yaw = Math.atan2(dx, dz); car.mesh.rotation.y = car.yaw;
      const step = Math.min(distance, car.speed * dt);
      if (moveVehicle(car, vx * step, vz * step, index, cars)) car.speed = 0;
    },
  };
}
