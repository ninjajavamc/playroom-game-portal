import { blocked, inWater, LIMIT } from './world.js?v=realism-3';
import { rampSurface } from './systems.js?v=realism-3';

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
  return { x: car.mesh.position.x, z: car.mesh.position.z, y: .16 + (car.elevation || 0), h: 1.65 * (car.mesh.scale?.y || 1), w: 2.15 * (car.mesh.scale?.x || 1), d: 4.7 * (car.mesh.scale?.z || 1), yaw: car.yaw || 0 };
}
export function touchesCar(car, p, radius = .35) { return blocked(p.x, p.z, radius, [carCollider(car)], p.y || .18, 1.6); }
export function terrainHeight(x, z, index) {
  let height = rampSurface(x, z)?.height || 0;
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
  const p = state.position; state.elevation ??= Math.max(0, p.y - .18); state.vy ??= 0;
  let hit = false;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2));
  for (let i = 0; i < steps; i++) for (const [axis, delta] of [['x', dx / steps], ['z', dz / steps]]) {
    const x = p.x + (axis === 'x' ? delta : 0), z = p.z + (axis === 'z' ? delta : 0);
    const floor = terrainHeight(x, z, index), step = floor - state.elevation;
    const candidate = !state.airborne && step <= .42 && step >= -.42 ? floor : state.elevation;
    if ((step > .42 && (!state.airborne || state.elevation < floor)) || solid(x, z, .32, .18 + candidate, 1.72, index, vehicles)) { hit = true; continue; }
    p[axis] += delta;
    if (!state.airborne && Math.abs(floor - state.elevation) <= .42) { state.elevation = floor; state.vy = 0; }
  }
  const floor = terrainHeight(p.x, p.z, index);
  let impact = 0;
  if (state.airborne || state.elevation > floor + .01) {
    state.airborne = true;
    state.vy -= 9.81 * dt; state.elevation += state.vy * dt;
    if (state.elevation <= floor) { impact = -state.vy; state.elevation = floor; state.vy = 0; state.airborne = false; }
  }
  p.y = .18 + state.elevation;
  return { hit, impact };
}
export function jumpWalker(state) { if (!state.airborne) { state.airborne = true; state.vy = 5.5; return true; } return false; }
export function moveVehicle(car, dx, dz, index, vehicles) {
  const p = car.mesh.position, radius = 1.02 * (car.mesh.scale?.x || 1), steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .3));
  let hit = false;
  function cost(x, z) {
    if (Math.abs(x) > LIMIT - 2.5 || Math.abs(z) > LIMIT - 2.5) return 10000;
    let score = 0;
    for (const offset of [-1.3, 0, 1.3]) {
      const length = offset * (car.mesh.scale?.z || 1);
      const px = x + Math.sin(car.yaw) * length, pz = z + Math.cos(car.yaw) * length;
      const floor = terrainHeight(px, pz, index);
      if (!car.airborne && floor > (car.elevation || 0) + .75) return 10000;
      const y = .18 + Math.max(car.elevation || 0, car.airborne ? 0 : floor);
      const nearby = index.query ? index.query(px, pz, radius) : index;
      for (const b of [...nearby, ...vehicles.filter(c => c !== car && !c.submerged).map(carCollider)]) {
        if (b.enabled === false || y >= (b.y || 0) + (b.h ?? 100) - .005 || y + 1.6 <= (b.y || 0)) continue;
        const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), lx = Math.abs((px - b.x) * c - (pz - b.z) * s), lz = Math.abs((px - b.x) * s + (pz - b.z) * c);
        const distance = Math.hypot(Math.max(0, lx - b.w / 2), Math.max(0, lz - b.d / 2));
        if (distance < radius) score += radius - distance + (distance === 0 ? Math.min(b.w / 2 - lx, b.d / 2 - lz) : 0);
      }
    }
    return score;
  }
  function free(x, z) { return cost(x, z) <= cost(p.x, p.z) + .00001; }
  for (let i = 0; i < steps; i++) {
    if (free(p.x + dx / steps, p.z)) p.x += dx / steps; else hit = true;
    if (free(p.x, p.z + dz / steps)) p.z += dz / steps; else hit = true;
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
