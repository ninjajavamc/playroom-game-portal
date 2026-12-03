import * as THREE from './vendor/three.module.js';
import { ROADS } from './world.js?v=realism-3';
import { moveVehicle } from './collision.js?v=bugfix-5';
export function controlledSignal(x, z) {
  return Math.abs(x) <= 288 && Math.abs(z) <= 288 && ([-240,240,-144,144,0].includes(x) || [-240,240,-144,144,0].includes(z));
}
export function signalColor(time, x, z, northSouth) {
  const phase = ((time + (Math.round(x / 48) + Math.round(z / 48)) * 1.7) % 32 + 32) % 32;
  const local = northSouth ? phase : (phase + 16) % 32;
  return local < 12 ? 'green' : local < 15 ? 'amber' : 'red';
}
export function createTraffic(scene, box) {
  const signals = [], controlled = controlledSignal;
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
    updateCar(car, dt, time, player, cars, index, people = []) {
      const p=car.mesh.position,route=car.traffic.route,goal=route[car.traffic.index],from=route[(car.traffic.index+route.length-1)%route.length];
      const length=Math.hypot(goal[0]-from[0],goal[1]-from[1]),tx=(goal[0]-from[0])/length,tz=(goal[1]-from[1])/length;
      const startX=from[0]-tz*2.6,startZ=from[1]+tx*2.6,endX=goal[0]-tz*2.6,endZ=goal[1]+tx*2.6;
      if(Math.hypot(endX-p.x,endZ-p.z)<.3){car.traffic.index=(car.traffic.index+1)%route.length;return;}
      const ahead=Math.max(0,Math.min(length,(p.x-startX)*tx+(p.z-startZ)*tz+12));
      const dx=startX+tx*ahead-p.x,dz=startZ+tz*ahead-p.z,distance=Math.max(.001,Math.hypot(dx,dz));
      const vx=dx/distance,vz=dz/distance,ns=Math.abs(tz)>.5;let targetSpeed=9,safeTravel=Infinity;
      for (const r of ROADS) {
        const d = (r - (ns ? p.z : p.x)) * Math.sign(ns ? vz : vx);
        const x = ns ? goal[0] : r, z = ns ? r : goal[1];
        if (d >= 6.5 && d < 24 && controlled(x, z) && signalColor(time, x, z, ns) !== 'green') targetSpeed = Math.min(targetSpeed, Math.sqrt(Math.max(0, d - 8) * 7));
      }
      for (const actor of [player, ...people, ...cars.filter(c => c !== car && Math.abs(c.mesh.position.x-p.x)<24 && Math.abs(c.mesh.position.z-p.z)<24).map(c => c.mesh.position)]) {
        if(Math.abs((actor.y||0)-p.y)>2)continue;
        const ax = actor.x - p.x, az = actor.z - p.z, ahead = ax * vx + az * vz, side = Math.abs(ax * vz - az * vx);
        if (ahead > 0 && ahead < 14 && side < 2.3) {
          targetSpeed = Math.min(targetSpeed, Math.sqrt(Math.max(0, ahead - 5) * 7));
          safeTravel=Math.min(safeTravel,Math.max(0,ahead-3.1));
        }
      }
      if (car.health <= 0) targetSpeed = 0;
      car.speed += (targetSpeed - car.speed) * (1 - Math.exp(-4 * dt));
      car.yaw = Math.atan2(dx, dz); car.mesh.rotation.y = car.yaw;
      const step = Math.min(distance, car.speed * dt, safeTravel);
      if(step < car.speed*dt)car.speed=step/Math.max(dt,.001);
      if (moveVehicle(car, vx * step, vz * step, index, cars)) car.speed = 0;
    },
  };
}
