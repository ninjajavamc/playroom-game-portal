export const LIMIT = 360;
export const SHORE = 313;
export function inWater(x, z) { return Math.abs(x) > SHORE || Math.abs(z) > SHORE; }
export const ROADS = Array.from({ length: 13 }, (_, i) => (i - 6) * 48);
export const DISTRICTS = [
  { name: 'Altstadt', x: -144, z: 144 },
  { name: 'Innenstadt', x: 0, z: 0 },
  { name: 'Nordviertel', x: 0, z: -192 },
  { name: 'Hafen', x: 264, z: 144 },
  { name: 'Westpark', x: -192, z: -96 },
];
export const MISSIONS = [
  { name: 'Ab zum Hafen', x: 288, z: 96, text: 'Am Bordstein steht ein Auto. Steig mit E ein und erreiche den goldenen Ring.' },
  { name: 'Ein Paket für Downtown', x: 0, z: -96, text: 'Die nächste Lieferung wartet im Stadtzentrum.' },
  { name: 'Grüne Pause', x: -72, z: -48, text: 'Bring die Lieferung zum Park im Westen.' },
  { name: 'Nachtfahrt', x: -144, z: 96, text: 'Fahre quer durch die Stadt zum westlichen Boulevard.' },
  { name: 'Zurück ins Viertel', x: 0, z: 12, text: 'Letzter Stopp: zurück zum Ausgangspunkt.' },
];
export function blocked(x, z, radius, obstacles) {
  if (Math.abs(x) > LIMIT - radius || Math.abs(z) > LIMIT - radius) return true;
  return obstacles.some(b => {
    const dx = x - Math.max(b.x - b.w / 2, Math.min(x, b.x + b.w / 2));
    const dz = z - Math.max(b.z - b.d / 2, Math.min(z, b.z + b.d / 2));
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
