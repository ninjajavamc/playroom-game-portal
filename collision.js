import { blocked, inWater, LIMIT } from './world.js?v=variety-7';
import { rampSurface, RAMPS } from './systems.js?v=variety-7';

import { naturalElevation } from './terrain.js?v=variety-7';

export const FOOT_RADIUS = .32, BODY_HEIGHT = 1.95;
const STREET_Y = .13, ROOT_Y = .18, STEP_HEIGHT = .42;
function rectangleContact(x, z, radius, b) {
  const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0);
  const lx = Math.abs((x - b.x) * c - (z - b.z) * s), lz = Math.abs((x - b.x) * s + (z - b.z) * c);
  const distance = Math.hypot(Math.max(0, lx - b.w / 2), Math.max(0, lz - b.d / 2));
  return { touches: b.enabled !== false && distance <= radius + .0001, depth: Math.max(0, radius - distance + (distance === 0 ? Math.min(b.w / 2 - lx, b.d / 2 - lz) : 0)) };
}
function actorSolids(x, z, radius, index, vehicles) {
  const list = index.query ? index.query(x, z, radius) : index;
  return [...list, ...vehicles.filter(c => !c.submerged && Math.abs(c.mesh.position.x - x) < 6 && Math.abs(c.mesh.position.z - z) < 6).map(carCollider)];
}
function actorSupport(x, z, index, vehicles, ceiling, radius = FOOT_RADIUS) {
  let floor = inWater(x,z) ? -1.13 : naturalElevation(x,z);
  for (const [ox, oz] of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]]) {
    const surface = rampSurface(x + ox, z + oz);
    if (surface && surface.height <= ceiling + .001) floor = Math.max(floor, surface.height);
  }
  for (const b of actorSolids(x,z,radius,index,vehicles)) {
    const top = (b.y || 0) + (b.h ?? 100) - STREET_Y;
    if (top <= ceiling + .001 && top >= floor && rectangleContact(x,z,radius,b).touches) floor = top;
  }
  return floor;
}
function actorPenetration(x, z, elevation, index, vehicles) {
  const feet = STREET_Y + elevation + .006;
  let cost = 0;
  for (const b of actorSolids(x,z,FOOT_RADIUS,index,vehicles)) {
    const vertical = Math.min(feet + BODY_HEIGHT, (b.y || 0) + (b.h ?? 100)) - Math.max(feet, b.y || 0);
    if (vertical > .004) { const contact = rectangleContact(x,z,FOOT_RADIUS,b); if (contact.touches) cost += Math.min(vertical, contact.depth); }
  }
  return cost;
}
// Sweep through the low entrance only; solid sides/back cannot be driven through.
export function rampEntryAllowed(fromX, fromZ, toX, toZ, elevation, radius = FOOT_RADIUS, airborne = false) {
  if (Math.hypot(toX-fromX,toZ-fromZ)<.000001) return true;
  for (const r of RAMPS) {
    const local = (x,z) => ({ s: (x-r.x)*Math.cos(r.yaw)-(z-r.z)*Math.sin(r.yaw), f: (x-r.x)*Math.sin(r.yaw)+(z-r.z)*Math.cos(r.yaw) });
    const a=local(fromX,fromZ), b=local(toX,toZ), halfW=r.width/2, halfL=r.length/2;
    if (Math.abs(b.s)>halfW+radius || b.f < -halfL-radius || b.f > halfL+radius) continue;
    const height = Math.max(0, Math.min(1, (b.f+halfL)/r.length))*r.height;
    if (airborne && elevation >= height + .02) continue;
    if (Math.abs(a.s) <= halfW-radius && a.f >= -halfL-radius && a.f <= halfL+radius) continue;
    // Reversing out of an overlap must remain possible.
    if (Math.abs(b.s) >= Math.abs(a.s) && Math.abs(a.s) > halfW-radius) continue;
    if (a.f <= -halfL+radius && b.f <= -halfL+radius && Math.abs(b.s) <= halfW-radius) continue;
    if (a.f < -halfL-radius && b.f >= a.f && Math.abs(b.s) <= halfW-radius) continue;
    if (elevation >= r.height + .05) continue;
    return false;
  }
  return true;
}

export function spatialIndex(items, size = 24, dynamic = []) {
  const cells = new Map();
  for (const b of items) {
    const c = Math.abs(Math.cos(b.yaw || 0)), s = Math.abs(Math.sin(b.yaw || 0));
    const w = (b.w * c + b.d * s) / 2, d = (b.d * c + b.w * s) / 2;
    for (let x = Math.floor((b.x - w) / size); x <= Math.floor((b.x + w) / size); x++) for (let z = Math.floor((b.z - d) / size); z <= Math.floor((b.z + d) / size); z++) {
      const key = `${x},${z}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(b);
    }
  }
  return { items, query(x, z, radius = 1) {
    const found = new Set();
    for (let ix = Math.floor((x - radius) / size); ix <= Math.floor((x + radius) / size); ix++) for (let iz = Math.floor((z - radius) / size); iz <= Math.floor((z + radius) / size); iz++) for (const b of cells.get(`${ix},${iz}`) || []) found.add(b);
    for (const b of dynamic) if (b.enabled !== false && Math.abs(b.x - x) <= Math.max(b.w, b.d) / 2 + radius && Math.abs(b.z - z) <= Math.max(b.w, b.d) / 2 + radius) found.add(b);
    return [...found];
  } };
}
export function carCollider(car) {
  return { x: car.mesh.position.x, z: car.mesh.position.z, y: car.overturned ? .13 + (car.elevation || 0) : car.mesh.position.y + .03 * (car.mesh.scale?.y || 1), h: (car.colliderHeight || 1.58) * (car.mesh.scale?.y || 1), w: 2.15 * (car.mesh.scale?.x || 1), d: 4.7 * (car.mesh.scale?.z || 1), yaw: car.yaw || 0 };
}
export function touchesCar(car, p, radius = .35) { return blocked(p.x, p.z, radius, [carCollider(car)], p.y || .18, 1.6); }
export function terrainHeight(x, z, index) {
  let height = Math.max(naturalElevation(x,z),rampSurface(x,z)?.height||0);
  for (const b of index.query ? index.query(x, z, .1) : index) {
    if (b.walkable && Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2) height = Math.max(height, (b.y || 0) + b.h - .13);
  }
  return height;
}
function solid(x, z, radius, y, height, index, vehicles, ignore) {
  if (blocked(x, z, radius, index, y, height)) return true;
  return vehicles.some(car => car !== ignore && !car.submerged && blocked(x, z, radius, [carCollider(car)], y, height));
}
export function moveWalker(state, dx, dz, dt, index, vehicles = []) {
  const p = state.position; state.elevation ??= Math.max(0,p.y-ROOT_Y); state.vy ??= 0;
  const originalX = p.x, originalZ = p.z;
  let hit = false, impact = 0;
  const steps = Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));
  for (let i=0;i<steps;i++) for (const [axis,delta] of [['x',dx/steps],['z',dz/steps]]) {
    if (!delta) continue;
    const x=p.x+(axis==='x'?delta:0), z=p.z+(axis==='z'?delta:0);
    if (Math.abs(x)>LIMIT-FOOT_RADIUS || Math.abs(z)>LIMIT-FOOT_RADIUS || !rampEntryAllowed(p.x,p.z,x,z,state.elevation,FOOT_RADIUS,state.airborne)) { hit=true; continue; }
    const floor=actorSupport(x,z,index,vehicles,state.elevation+(state.airborne ? .001 : STEP_HEIGHT));
    const candidate=!state.airborne && Math.abs(floor-state.elevation)<=STEP_HEIGHT+.001 ? floor : state.elevation;
    const before=actorPenetration(p.x,p.z,state.elevation,index,vehicles), after=actorPenetration(x,z,candidate,index,vehicles);
    if (after>.0001 && after>before+.00001) { hit=true; continue; }
    p[axis]+=delta;
    if (!state.airborne && Math.abs(floor-state.elevation)<=STEP_HEIGHT+.001) { state.elevation=floor; state.vy=0; }
  }
  let floor=actorSupport(p.x,p.z,index,vehicles,state.elevation+.002);
  if (!state.airborne && state.elevation-floor<=STEP_HEIGHT+.001) { state.elevation=floor; state.vy=0; }
  else {
    state.airborne=true;
    const previous=state.elevation; state.vy-=9.81*dt; let next=previous+state.vy*dt;
    if (state.vy>0) {
      let ceiling=Infinity;
      for (const b of actorSolids(p.x,p.z,FOOT_RADIUS,index,vehicles)) if (b.enabled!==false && rectangleContact(p.x,p.z,FOOT_RADIUS,b).touches && (b.y||0)>=STREET_Y+previous+BODY_HEIGHT-.01) ceiling=Math.min(ceiling,(b.y||0)-STREET_Y-BODY_HEIGHT-.006);
      if (next>ceiling) { next=Math.max(previous,ceiling); state.vy=0; }
    }
    floor=actorSupport(p.x,p.z,index,vehicles,previous+.002);
    if (state.vy<=0 && next<=floor+.001) { impact=-state.vy; next=floor; state.vy=0; state.airborne=false; }
    state.elevation=next;
  }
  p.y=ROOT_Y+state.elevation;
  return { hit, impact, distance: Math.hypot(p.x-originalX,p.z-originalZ) };
}
export function jumpWalker(state) { if (!state.airborne) { state.airborne = true; state.vy = 5.5; return true; } return false; }
function lowVehicleSupport(x,z,radius,index,ceiling) {
  let floor=Math.max(naturalElevation(x,z),rampSurface(x,z)?.height||0);
  for(const b of index.query?index.query(x,z,radius):index){
    const top=(b.y||0)+(b.h??100)-.13;
    if(b.walkable&&top<=ceiling+.001&&top>floor&&rectangleContact(x,z,radius,b).touches)floor=top;
  }
  return floor;
}
export function vehicleGroundHeight(car,index) {
  const p=car.mesh.position,surface=rampSurface(p.x,p.z);if(surface)return surface.height;
  if(inWater(p.x,p.z))return -1.13;
  const natural=naturalElevation(p.x,p.z);if(natural>.001)return natural;
  let floor=0;
  for(const offset of [-1.3,0,1.3])floor=Math.max(floor,lowVehicleSupport(p.x+Math.sin(car.yaw)*offset,p.z+Math.cos(car.yaw)*offset,1.02*(car.mesh.scale?.x||1),index,(car.elevation||0)+.3));
  return floor;
}
export function moveVehicle(car, dx, dz, index, vehicles) {
  const p = car.mesh.position, radius = 1.02 * (car.mesh.scale?.x || 1), steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .3));
  let hit = false;
  function cost(x, z) {
    if (Math.abs(x) > LIMIT - 2.5 || Math.abs(z) > LIMIT - 2.5) return 10000;
    let score = 0;
    for (const offset of [-1.3, 0, 1.3]) {
      const length = offset * (car.mesh.scale?.z || 1);
      const px = x + Math.sin(car.yaw) * length, pz = z + Math.cos(car.yaw) * length;
      const reference = Math.max(car.elevation||0,car.airborne?0:Math.max(naturalElevation(p.x,p.z),rampSurface(p.x,p.z)?.height||0));
      const floor = lowVehicleSupport(px,pz,radius,index,reference+.3);
      const slope = rampSurface(px,pz)?.ramp;
      const riseLimit = slope ? Math.max(.75,(Math.abs(length)+.35)*slope.height/slope.length+.05) : .75;
      if (!car.airborne && floor > reference + riseLimit) return 10000;
      const y = .18 + Math.max(car.elevation || 0, car.airborne ? 0 : floor);
      const nearby = index.query ? index.query(px, pz, radius) : index;
      for (const b of [...nearby, ...vehicles.filter(c => c !== car && !c.submerged && Math.abs(c.mesh.position.x - px) < 7 && Math.abs(c.mesh.position.z - pz) < 7).map(carCollider)]) {
        if (b.enabled === false || y >= (b.y || 0) + (b.h ?? 100) - .005 || y + 1.6 <= (b.y || 0)) continue;
        const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), lx = Math.abs((px - b.x) * c - (pz - b.z) * s), lz = Math.abs((px - b.x) * s + (pz - b.z) * c);
        const distance = Math.hypot(Math.max(0, lx - b.w / 2), Math.max(0, lz - b.d / 2));
        if (distance < radius) score += radius - distance + (distance === 0 ? Math.min(b.w / 2 - lx, b.d / 2 - lz) : 0);
      }
    }
    return score;
  }
  function free(x, z) { return cost(x, z) <= cost(p.x, p.z) + .00001; }
  function entryAllowed(x,z) {
    for (const offset of [-1.3,0,1.3]) {
      const length=offset*(car.mesh.scale?.z||1), ox=Math.sin(car.yaw)*length, oz=Math.cos(car.yaw)*length;
      if (!rampEntryAllowed(p.x+ox,p.z+oz,x+ox,z+oz,car.elevation||0,radius,car.airborne)) return false;
    }
    return true;
  }
  for (let i = 0; i < steps; i++) {
    const beforeRamp = !car.airborne && rampSurface(p.x,p.z);
    if (entryAllowed(p.x+dx/steps,p.z) && free(p.x + dx / steps, p.z)) p.x += dx / steps; else hit = true;
    if (entryAllowed(p.x,p.z+dz/steps) && free(p.x, p.z + dz / steps)) p.z += dz / steps; else hit = true;
    if(beforeRamp&&!rampSurface(p.x,p.z))car.rampDeparture={ramp:beforeRamp.ramp,height:beforeRamp.ramp.height+(beforeRamp.ramp.base||0)};
  }
  return hit;
}
export function clearSight(a, b, index) {
  const length = Math.hypot(a.x - b.x, a.z - b.z), steps = Math.ceil(length);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, .12, index, 1, .6)) return false;
  }
  return true;
}
export function footPath(start, goal, index) {
  const step = 2.5, sx = Math.round(start.x / step), sz = Math.round(start.z / step), gx = Math.round(goal.x / step), gz = Math.round(goal.z / step);
  const nodes = new Map(), open = [];
  const key = (x, z) => `${x},${z}`;
  const first = { x: sx, z: sz, g: 0, f: 0, previous: null }; open.push(first); nodes.set(key(sx, sz), first);
  for (let tries = 0; open.length && tries < 900; tries++) {
    let best = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const current = open.splice(best, 1)[0]; current.closed = true;
    if (Math.hypot(current.x - gx, current.z - gz) <= 1.5) {
      const path = []; for (let n = current; n.previous; n = n.previous) path.unshift({ x: n.x * step, z: n.z * step });
      return path;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = current.x + dx, z = current.z + dz;
      if (Math.abs(x - sx) > 25 || Math.abs(z - sz) > 25 || inWater(x * step, z * step) || blocked(x * step, z * step, .4, index, .4, 1.4)) continue;
      const old = nodes.get(key(x, z)), g = current.g + 1;
      if (old && (old.closed || old.g <= g)) continue;
      const n = old || { x, z }; Object.assign(n, { g, f: g + Math.abs(x - gx) + Math.abs(z - gz), previous: current });
      if (!old) { nodes.set(key(x, z), n); open.push(n); }
    }
  }
  return [];
}
