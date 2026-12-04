import { ROADS } from './world.js?v=variety-7';

import { terrainSlope } from './terrain.js?v=variety-7';

export const ESCAPE_DISTANCE = 40;
export const ARREST_SECONDS = 6;
export const CAR_GROUND_Y = .1;
export const RAMPS = [
  { x: 0, z: 210, yaw: 0, width: 11, length: 12, height: 3.2 },
  { x: 48, z: -260, yaw: Math.PI, width: 5.5, length: 12, height: 3.2 },
  { x: -280, z: 144, yaw: Math.PI / 2, width: 5.5, length: 12, height: 3.2 },
  { x: 480, z: -240, yaw: 0, width: 18, length: 38, height: 18, base: .02, name: 'Jump Area' },
];
export function rampSurface(x, z, ramps = RAMPS) {
  for (const ramp of ramps) {
    const dx = x - ramp.x, dz = z - ramp.z;
    const forward = dx * Math.sin(ramp.yaw) + dz * Math.cos(ramp.yaw);
    const side = dx * Math.cos(ramp.yaw) - dz * Math.sin(ramp.yaw);
    if (Math.abs(side) <= ramp.width / 2 && Math.abs(forward) <= ramp.length / 2) {
      return { ramp, height: (forward / ramp.length + .5) * ramp.height + (ramp.base || 0) };
    }
  }
  return null;
}
export function driveVehicle(car, throttle, turn, braking, dt, handbrake = false) {
  if (car.airborne) { car.speed *= Math.exp(-.035 * dt); return; }
  if (car.overturned) { car.speed *= Math.exp(-4 * dt); return; }
  const speed = Math.abs(car.speed);
  const targetSteer = turn * (handbrake ? .65 : .5) / (1 + speed / 25);
  car.steer = (car.steer || 0) + (targetSteer - (car.steer || 0)) * (1 - Math.exp(-7 * dt));
  const reversing = throttle && Math.sign(throttle) !== Math.sign(car.speed) && speed > 1;
  if (car.health > 0) car.speed += throttle * (reversing ? 24 : car.acceleration || 15) * dt;
  const drag = car.airborne ? .12 : braking ? 6 : handbrake ? 1.5 : throttle ? .25 : .85;
  car.speed *= Math.exp(-drag * dt);
  const maxSpeed = (car.maxSpeed || 36) * (.5 + .5 * car.health / 100);
  car.speed = car.health <= 0 ? 0 : Math.max(-11, Math.min(maxSpeed, car.speed));
  const yawRate = car.speed / 2.7 * Math.tan(car.steer);
  car.yaw += Math.max(-1.65, Math.min(1.65, yawRate)) * (car.airborne ? .18 : 1) * dt;
  const drifting = speed > 15 && (handbrake || Math.abs(car.steer) > .25);
  car.slip = (car.slip || 0) + ((drifting ? turn * .55 : 0) - (car.slip || 0)) * (1 - Math.exp(-(drifting ? 2 : 4) * dt));
  car.drifting = Math.abs(car.slip) > .12 && speed > 10;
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
export function updateLaw(law, dt, nearestPolice, speed, airborne = false, nearestOfficer = nearestPolice, arrestRange = 5.5) {
  if (!law.heat) { law.capture = 0; return null; }
  law.quiet += dt;
  if (nearestPolice > ESCAPE_DISTANCE && law.quiet > 12) {
    law.escape += dt;
    if (law.escape >= 8) { law.heat--; law.escape = 0; }
  } else law.escape = 0;
  if (nearestOfficer < arrestRange && Math.abs(speed) < 3 && !airborne) law.capture += dt;
  else law.capture = Math.max(0, law.capture - dt * 2);
  if (law.capture >= ARREST_SECONDS) {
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
export function resetAir(car) {
  Object.assign(car, { airborne: false, elevation: 0, verticalSpeed: 0, pitch: 0, airRoll: 0, pitchVelocity: 0, rollVelocity: 0, overturned: false, lastRamp: null, landingThisStep: null, suspensionPitch: 0, wasBlocked: false, rebounding: false, rampDeparture: null, airPitchInputArmed: false });
  if (car.pivot) car.pivot.rotation.set(0, 0, 0);
}
export function updateJump(car, dt, input = {}) {
  const surface = rampSurface(car.mesh.position.x, car.mesh.position.z);
  car.airRoll ??= 0; car.landingThisStep = null;
  const support = car.groundSurface || 0;
  let departure = car.rampDeparture; car.rampDeparture = null;
  const terrain=terrainSlope(car.mesh.position.x,car.mesh.position.z,car.yaw);
  if(!car.airborne&&!car.overturned&&!surface&&terrain.height>.02&&car.speed*car.speed*terrain.curvature < -10.8){
    departure={height:terrain.height,verticalSpeed:car.speed*terrain.slope};
  }
  let landingImpact = 0;
  if (!car.airborne && !car.overturned) {
    if (surface) {
      car.elevation = surface.height;
      const alignment = Math.cos(car.yaw - surface.ramp.yaw);
      car.pitch = -Math.atan(surface.ramp.height / surface.ramp.length) * alignment;
    } else if (departure || (terrain.height<.001 && car.elevation > support + .1)) {
      car.airborne = true; car.elevation = Math.max(car.elevation, departure?.height || 0);
      const ramp = departure?.ramp || car.lastRamp;
      const forward = ramp ? Math.max(0, car.speed * Math.cos(car.yaw - ramp.yaw)) : 0;
      car.verticalSpeed = departure?.verticalSpeed ?? (ramp ? forward * ramp.height / ramp.length : 0);
      // Rotational impulse at take-off; subsequent motion is angular momentum plus input torque.
      car.pitchVelocity = 0; car.airPitchInputArmed = false;
      car.rollVelocity = (car.steer || 0) * Math.abs(car.speed) * .12;
      car.flightX = Math.sin(car.yaw) * car.speed; car.flightZ = Math.cos(car.yaw) * car.speed;
      car.airPitchTravel = 0; car.airRollTravel = 0; car.launchX = car.mesh.position.x; car.launchZ = car.mesh.position.z;
    } else { car.elevation = support; car.pitch = terrain.height>.001 ? -Math.atan(terrain.slope) : 0; car.airRoll = 0; }
  }
  if (car.airborne) {
    if (!input.pitch) car.airPitchInputArmed = true;
    car.pitchVelocity = ((car.pitchVelocity || 0) - (car.rebounding || !car.airPitchInputArmed ? 0 : input.pitch || 0) * 1.4 * dt) * Math.exp(-.025 * dt);
    car.rollVelocity = ((car.rollVelocity || 0) + (car.rebounding ? 0 : input.roll || 0) * 2.8 * dt) * Math.exp(-.025 * dt);
    car.pitch += car.pitchVelocity * dt; car.airRoll += car.rollVelocity * dt;
    car.airPitchTravel = (car.airPitchTravel || 0) + Math.abs(car.pitchVelocity * dt);
    car.airRollTravel = (car.airRollTravel || 0) + Math.abs(car.rollVelocity * dt);
    car.verticalSpeed -= 9.81 * dt; car.elevation += car.verticalSpeed * dt;
    const floor = surface ? Math.max(surface.height,support) : support;
    if (car.elevation <= floor && car.verticalSpeed < 0) {
      landingImpact = Math.abs(car.verticalSpeed);
      const up = Math.cos(car.pitch) * Math.cos(car.airRoll);
      const wheels = up > .72 && Math.abs(Math.sin(car.pitch)) < .7 && Math.abs(Math.sin(car.airRoll)) < .7;
      const force = Math.max(12, landingImpact * 1.7);
      car.health ??= 100;
      const damage = wheels ? 0 : damageVehicle(car, force);
      const rebound = !!car.rebounding;
      car.landingThisStep = { wheels, rebound, impact: landingImpact, damage, flips: Math.floor((car.airPitchTravel + .25) / (Math.PI * 2)), rolls: Math.floor((car.airRollTravel + .25) / (Math.PI * 2)), distance: Math.hypot(car.mesh.position.x - (car.launchX || 0), car.mesh.position.z - (car.launchZ || 0)) };
      car.overturned = !wheels && up < .25;
      car.elevation = floor; car.verticalSpeed = 0; car.airborne = false;
      if (car.overturned) {
        if (Math.cos(car.airRoll) < .25) { car.airRoll = Math.PI; car.pitch = 0; } else { car.pitch = Math.PI; car.airRoll = 0; }
        car.speed *= .1;
      } else { car.pitch = 0; car.airRoll = 0; }
      car.pitchVelocity = 0; car.rollVelocity = 0;
      car.rebounding = false;
      if (wheels && !rebound && landingImpact > 4.5) {
        car.rebounding = true; car.airborne = true; car.elevation = floor + .012;
        car.verticalSpeed = Math.min(3.2, landingImpact * .2);
        car.flightX = (car.flightX ?? Math.sin(car.yaw) * car.speed) * .96;
        car.flightZ = (car.flightZ ?? Math.cos(car.yaw) * car.speed) * .96;
        car.speed *= .96; car.airPitchTravel = 0; car.airRollTravel = 0;
      }
    }
  }
  car.lastRamp = surface?.ramp || null;
  const scaleY = car.mesh.scale?.y || 1;
  car.mesh.position.y = car.overturned ? .13 + car.elevation - (1.7 - (car.visualTop || 1.58)) * scaleY : CAR_GROUND_Y + car.elevation;
  const visual = car.pivot || car.mesh;
  visual.rotation.x = car.pitch;
  visual.rotation.z = car.airborne || car.overturned ? car.airRoll : (car.roll || 0);
  return landingImpact;
}
