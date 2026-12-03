import * as THREE from './vendor/three.module.js';
export function createProps(scene, box) {
  const lamps = [], colliders = [];
  return {
    colliders,
    lamp(x, z) {
      const mesh = new THREE.Group(); mesh.position.set(x, .15, z); scene.add(mesh);
      box(.22, 6, .22, 0, 3, 0, '#333d4b', mesh);
      box(2, .15, .3, -.8, 6, 0, '#555764', mesh);
      const light = box(1, .1, .5, -1.2, 5.9, 0, '#ffdf9a', mesh, true);
      const collider = { x, z, y: .15, h: 6, w: .32, d: .32, enabled: true };
      colliders.push(collider); lamps.push({ mesh, collider, light, angle: 0, omega: 0, fallen: false, direction: 0 });
    },
    strike(car, dx, dz) {
      if (Math.abs(car.speed) < 7 || car.elevation > 2) return false;
      let hit = false;
      for (const lamp of lamps) {
        if (lamp.fallen || Math.hypot(lamp.collider.x - car.mesh.position.x, lamp.collider.z - car.mesh.position.z) > 5) continue;
        const x = lamp.collider.x - car.mesh.position.x - dx, z = lamp.collider.z - car.mesh.position.z - dz;
        const side = x * Math.cos(car.yaw) - z * Math.sin(car.yaw), ahead = x * Math.sin(car.yaw) + z * Math.cos(car.yaw);
        if (Math.abs(side) < 1.35 && Math.abs(ahead) < 2.7) {
          lamp.fallen = true; lamp.collider.enabled = false; lamp.omega = Math.min(3, Math.abs(car.speed) * .1);
          lamp.direction = Math.atan2(dx, dz); lamp.light.visible = false; car.speed *= .85; hit = true;
        }
      }
      return hit;
    },
    update(dt) {
      for (const lamp of lamps) {
        if (!lamp.fallen) continue;
        if (lamp.angle < Math.PI / 2) {
          lamp.omega += 1.5 * 9.81 / 6 * Math.sin(Math.max(.05, lamp.angle)) * dt;
          lamp.angle = Math.min(Math.PI / 2, lamp.angle + lamp.omega * dt);
          lamp.mesh.rotation.set(Math.cos(lamp.direction) * lamp.angle, 0, -Math.sin(lamp.direction) * lamp.angle);
        }
        if (lamp.angle >= Math.PI / 2 && !lamp.collider.enabled) Object.assign(lamp.collider, { enabled: true, x: lamp.mesh.position.x + Math.sin(lamp.direction) * 3, z: lamp.mesh.position.z + Math.cos(lamp.direction) * 3, y: .12, h: .26, w: .35, d: 6, yaw: lamp.direction, walkable: true });
      }
    },
  };
}
