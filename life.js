export const HOSPITAL = { x: -48, z: 12 };
export const STATION_SPAWN = { x: 6, z: 4 };
export function hurt(vitals, amount) { vitals.health = Math.max(0, vitals.health - Math.max(0, amount)); }
export function updateVitals(vitals, dt, swimming) {
  vitals.oxygen = swimming ? Math.max(0, vitals.oxygen - dt * 4) : Math.min(100, vitals.oxygen + dt * 15);
  if (swimming && vitals.oxygen <= 0) hurt(vitals, dt * 8);
}
export function respawnData(kind, money) {
  const hospital = kind === 'hospital';
  return { position: hospital ? HOSPITAL : STATION_SPAWN, money: Math.max(0, money - (hospital ? 100 : 150)), health: 100, oxygen: 100 };
}
