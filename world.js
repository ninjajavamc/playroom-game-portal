export const LIMIT = 648;
export const SHORE = 601;
export function inWater(x, z) { return Math.abs(x) > SHORE || Math.abs(z) > SHORE; }
export const ROADS = Array.from({ length: 17 }, (_, i) => (i - 8) * 48);
export const DISTRICTS = [
  { name: 'Altstadt', x: -210, z: 220 },
  { name: 'Innenstadt', x: 0, z: -95 },
  { name: 'Nordviertel', x: 0, z: -270 },
  { name: 'Hafen', x: 350, z: 190 },
  { name: 'Westpark', x: -250, z: -145 },
  { name: 'Hügelwiesen', x: -485, z: -100 },
  { name: 'Jump Area', x: 480, z: -350 },
];
export const MISSIONS = [
  { name: 'Ab zum Hafen', x: 288, z: 96, text: 'Am Bordstein steht ein Auto. Steig mit E ein und erreiche den goldenen Ring.' },
  { name: 'Ein Paket für Downtown', x: 0, z: -96, text: 'Die nächste Lieferung wartet im Stadtzentrum.' },
  { name: 'Grüne Pause', x: -72, z: -48, text: 'Bring die Lieferung zum Park im Westen.' },
  { name: 'Nachtfahrt', x: -144, z: 96, text: 'Fahre quer durch die Stadt zum westlichen Boulevard.' },
  { name: 'Zurück ins Viertel', x: 0, z: 12, text: 'Letzter Stopp: zurück zum Ausgangspunkt.' },
];
export function blocked(x, z, radius, obstacles, y = 0, height = 1.8) {
  if (Math.abs(x) > LIMIT - radius || Math.abs(z) > LIMIT - radius) return true;
  const nearby = obstacles.query ? obstacles.query(x, z, radius) : obstacles;
  return nearby.some(b => {
    if (b.enabled === false) return false;
    if (y >= (b.y || 0) + (b.h ?? 100) - .005 || y + height <= (b.y || 0)) return false;
    const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0);
    const localX = (x - b.x) * c - (z - b.z) * s, localZ = (x - b.x) * s + (z - b.z) * c;
    const dx = localX - Math.max(-b.w / 2, Math.min(localX, b.w / 2));
    const dz = localZ - Math.max(-b.d / 2, Math.min(localZ, b.d / 2));
    return dx * dx + dz * dz < radius * radius;
  });
}
export function slide(position, dx, dz, radius, obstacles) {
  let hit = false;
  if (!blocked(position.x + dx, position.z, radius, obstacles)) position.x += dx;
  else hit = true;
  if (!blocked(position.x, position.z + dz, radius, obstacles)) position.z += dz;
  else hit = true;
  return hit;
}
