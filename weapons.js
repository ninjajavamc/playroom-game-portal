import * as THREE from './vendor/three.module.js';
import { blocked } from './world.js?v=realism-3';
export const GUN_SHOP = { x: 16, z: -6 };
export const WEAPONS = { pistol: { name: 'Pistole', price: 300, ammo: 18, damage: 45, cooldown: .4 }, carbine: { name: 'Karabiner', price: 900, ammo: 30, damage: 30, cooldown: .14 } };
export function purchase(inventory, type, money) {
  const gun = WEAPONS[type];
  if (!gun) return { ok: false, money, message: 'Unbekannter Artikel.' };
  const cost = inventory.owned[type] ? Math.round(gun.price / 4) : gun.price;
  if (money < cost) return { ok: false, money, message: `Dafür brauchst du $${cost}.` };
  inventory.owned[type] = true; inventory.ammo[type] = Math.min(300, (inventory.ammo[type] || 0) + gun.ammo); inventory.equipped = type;
  return { ok: true, money: money - cost, message: `${gun.name} ausgerüstet · ${inventory.ammo[type]} Schuss` };
}
export function gunModel(type = 'pistol') {
  const group = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#333a3e', metalness: .7, roughness: .4 });
  const grip = new THREE.MeshStandardMaterial({ color: '#60574a', roughness: .8 });
  function part(w, h, d, x, y, z, material = dark) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.castShadow = true; group.add(m); }
  part(.1, .12, type === 'pistol' ? .3 : .65, 0, 0, .1);
  part(.09, .2, .11, 0, -.12, .02, grip);
  if (type !== 'pistol') { part(.1, .11, .26, 0, -.02, -.3, grip); part(.07, .17, .14, 0, -.14, .2); }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, type === 'pistol' ? .13 : .4, 8), dark);
  barrel.rotation.x = Math.PI / 2; barrel.position.z = type === 'pistol' ? .3 : .6; group.add(barrel);
  return group;
}
export function shootRay(origin, direction, people, obstacles, range = 75) {
  let nearest = range, hit = null;
  for (const entity of people) {
    if (!entity.mesh.visible || entity.down > 0) continue;
    const p = entity.mesh.position, dx = origin.x - p.x, dy = origin.y - (p.y + 1), dz = origin.z - p.z;
    const b = dx * direction.x + dy * direction.y + dz * direction.z;
    const c = dx * dx + dy * dy + dz * dz - .62 * .62;
    const discriminant = b * b - c;
    if (discriminant < 0) continue;
    const distance = -b - Math.sqrt(discriminant);
    if (distance > 0 && distance < nearest) { nearest = distance; hit = entity; }
  }
  for (let distance = .5; distance < nearest; distance += .6) {
    const x = origin.x + direction.x * distance, y = origin.y + direction.y * distance, z = origin.z + direction.z * distance;
    if (y < .13 || blocked(x, z, .04, obstacles, y, .06)) { nearest = distance; hit = null; break; }
  }
  return { hit, point: new THREE.Vector3(origin.x + direction.x * nearest, origin.y + direction.y * nearest, origin.z + direction.z * nearest) };
}
export function loadInventory(storage) {
  const inventory = { owned: {}, ammo: {}, equipped: null };
  try {
    const data = JSON.parse(storage.getItem('city-theft-weapons-v1'));
    for (const type of Object.keys(WEAPONS)) if (data?.owned?.[type] === true) { inventory.owned[type] = true; inventory.ammo[type] = Number.isSafeInteger(data.ammo?.[type]) ? Math.max(0, Math.min(300, data.ammo[type])) : 0; }
    if (inventory.owned[data?.equipped]) inventory.equipped = data.equipped;
  } catch { /* Optional local inventory. */ }
  return inventory;
}
