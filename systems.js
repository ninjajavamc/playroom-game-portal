import { ROADS } from './world.js?v=city-theft-2';

export const ESCAPE_DISTANCE = 40;
export const RAMPS = [
  { x: 0, z: 66, yaw: 0, width: 11, length: 12, height: 3.2 },
  { x: 48, z: -78, yaw: Math.PI, width: 5.5, length: 12, height: 3.2 },
  { x: -76, z: 96, yaw: Math.PI / 2, width: 5.5, length: 12, height: 3.2 },
];
export function rampSurface(x, z, ramps = RAMPS) {
  for (const ramp of ramps) {
    const dx = x - ramp.x, dz = z - ramp.z;
    const forward = dx * Math.sin(ramp.yaw) + dz * Math.cos(ramp.yaw);
    const side = dx * Math.cos(ramp.yaw) - dz * Math.sin(ramp.yaw);
    if (Math.abs(side) <= ramp.width / 2 && Math.abs(forward) <= ramp.length / 2) {
      return { ramp, height: (forward / ramp.length + .5) * ramp.height };
    }
  }
  return null;
}
export function driveVehicle(car, throttle, turn, braking, dt) {
  const speed = Math.abs(car.speed);
  const targetSteer = turn * .5 / (1 + speed / 25);
  car.steer = (car.steer || 0) + (targetSteer - (car.steer || 0)) * (1 - Math.exp(-7 * dt));
  const reversing = throttle && Math.sign(throttle) !== Math.sign(car.speed) && speed > 1;
  if (car.health > 0) car.speed += throttle * (reversing ? 24 : 15) * dt;
  const drag = car.airborne ? .12 : braking ? 6 : throttle ? .25 : .85;
  car.speed *= Math.exp(-drag * dt);
  const maxSpeed = 18 + 18 * car.health / 100;
  car.speed = car.health <= 0 ? 0 : Math.max(-11, Math.min(maxSpeed, car.speed));
  const yawRate = car.speed / 2.7 * Math.tan(car.steer);
  car.yaw += Math.max(-1.65, Math.min(1.65, yawRate)) * (car.airborne ? .18 : 1) * dt;
  car.roll = (car.roll || 0) + (-car.steer * speed * .012 - (car.roll || 0)) * (1 - Math.exp(-5 * dt));
}
export function damageVehicle(car, impact) {
  const damage = Math.max(0, impact - 4) * 2.8;
  car.health = Math.max(0, car.health - damage);
  return damage;
}
// All timers use simulation time, so pausing also pauses police and collision cooldowns.
export function newLawState() { return { heat: 0, quiet: 0, escape: 0, capture: 0 }; }
export function reportCrime(law, severity = 1) {
  law.heat = Math.min(3, law.heat + severity); law.quiet = 0; law.escape = 0;
}
export function updateLaw(law, dt, nearestPolice, speed, airborne = false) {
  if (!law.heat) { law.capture = 0; return null; }
  law.quiet += dt;
  if (nearestPolice > ESCAPE_DISTANCE && law.quiet > 12) {
    law.escape += dt;
    if (law.escape >= 8) { law.heat--; law.escape = 0; }
  } else law.escape = 0;
  if (nearestPolice < 5.5 && Math.abs(speed) < 3 && !airborne) law.capture += dt;
  else law.capture = Math.max(0, law.capture - dt * 2);
  if (law.capture >= 3) {
    Object.assign(law, newLawState()); return 'busted';
  }
  return null;
}
export function nearestRoad(value) { return ROADS.reduce((a, b) => Math.abs(b - value) < Math.abs(a - value) ? b : a); }
export function roadNeighbors(node) {
  const ix = ROADS.indexOf(node.x), iz = ROADS.indexOf(node.z), result = [];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (ROADS[ix + dx] !== undefined && ROADS[iz + dz] !== undefined) result.push({ x: ROADS[ix + dx], z: ROADS[iz + dz] });
  }
  return result;
}
// Choose a grid edge instead of driving straight through buildings.
export function nextPoliceNode(node, target, patrolIndex = 0) {
  const neighbors = roadNeighbors(node);
  if (!target) return neighbors[patrolIndex % neighbors.length];
  const goal = { x: nearestRoad(target.x), z: nearestRoad(target.z) };
  if (node.x === goal.x && node.z === goal.z) return { ...node };
  return neighbors.reduce((best, n) => {
    const distance = p => Math.abs(p.x - goal.x) + Math.abs(p.z - goal.z);
    return distance(n) < distance(best) ? n : best;
  });
}
export function updateJump(car, dt) {
  const surface = rampSurface(car.mesh.position.x, car.mesh.position.z);
  let landingImpact = 0;
  if (!car.airborne) {
    if (surface) {
      car.elevation = surface.height;
      const alignment = Math.cos(car.yaw - surface.ramp.yaw);
      car.pitch = -Math.atan(surface.ramp.height / surface.ramp.length) * alignment;
    } else if (car.elevation > .1) {
      car.airborne = true;
      const ramp = car.lastRamp;
      car.verticalSpeed = ramp ? Math.max(0, car.speed * Math.cos(car.yaw - ramp.yaw)) * ramp.height / ramp.length : 0;
    } else { car.elevation = 0; car.pitch = 0; }
  }
  if (car.airborne) {
    car.verticalSpeed -= 17 * dt;
    car.elevation += car.verticalSpeed * dt;
    car.pitch *= Math.exp(-2 * dt);
    const floor = surface?.height || 0;
    if (car.elevation <= floor && car.verticalSpeed < 0) {
      landingImpact = Math.abs(car.verticalSpeed);
      car.elevation = floor; car.verticalSpeed = 0; car.airborne = false;
    }
  }
  car.lastRamp = surface?.ramp || null;
  car.mesh.position.y = .18 + car.elevation;
  car.mesh.rotation.x = car.pitch;
  return landingImpact;
}
