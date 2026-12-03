import * as THREE from './vendor/three.module.js';

export function addArchitecture(scene, box, mat, buildings, obstacles) {
  const roofGeometry = new THREE.BufferGeometry();
  const a = [-.5, 0, -.5], b = [.5, 0, -.5], c = [0, 1, -.5];
  const d = [-.5, 0, .5], e = [.5, 0, .5], f = [0, 1, .5];
  roofGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    ...a, ...c, ...b, ...d, ...e, ...f,
    ...a, ...d, ...c, ...c, ...d, ...f,
    ...b, ...c, ...e, ...c, ...f, ...e,
  ], 3));
  roofGeometry.computeVertexNormals();
  const roofTransforms = [], dummy = new THREE.Object3D();
  const arch = new THREE.Shape();
  arch.moveTo(-.7, 0); arch.lineTo(-.7, 1.4); arch.bezierCurveTo(-.7, 2.3, .7, 2.3, .7, 1.4); arch.lineTo(.7, 0); arch.closePath();
  const doorGeometry = new THREE.ShapeGeometry(arch, 12);
  const doors = [];
  for (const building of buildings) {
    const { x, z, w, d, h } = building;
    const oldTown = x < -90 && z > 90;
    if (oldTown) {
      dummy.position.set(x, h + .6, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w + 1, 3.8, d + 1); dummy.updateMatrix(); roofTransforms.push(dummy.matrix.clone());
      // Timber framing, deep cornices, chimneys and individual dormer windows.
      box(w + .8, .25, d + .8, x, h + .4, z, '#b8ad96');
      box(.65, 3, .65, x + w * .25, h + 3, z - d * .2, '#716958');
      for (const side of [-1, 1]) {
        const frontZ = z + side * (d / 2 + .09);
        for (const offset of [-w * .42, 0, w * .42]) box(.16, h, .14, x + offset, h / 2 + .4, frontZ, '#5c5145');
        for (let y = 3.6; y < h; y += 3.5) box(w, .14, .14, x, y, frontZ, '#5c5145');
        const door = new THREE.Mesh(doorGeometry, mat('#3c4142')); door.position.set(x, .45, frontZ + side * .06); if (side < 0) door.rotation.y = Math.PI; doors.push(door);
        box(2.2, 1.8, 1.2, x, h + 1.25, z + side * d * .3, '#d4c6a9');
        box(1.1, 1, .06, x, h + 1.4, z + side * (d * .3 + .63), '#425b67');
      }
    } else if (Math.round(x + z) % 3 === 0) {
      // Balcony slabs and railings protrude from the façade, not just painted squares.
      for (let y = 4; y < Math.min(h, 15); y += 3.5) {
        const front = z + d / 2 + .9;
        box(w * .65, .18, 1.7, x, y, front, '#a3a6a0');
        box(w * .65, .09, .09, x, y + 1, front + .8, '#505b63');
        for (let k = -2; k <= 2; k++) box(.07, 1, .07, x + k * w * .14, y + .5, front + .8, '#505b63');
      }
    }
    // Stone lintels and entry stairs break up the ground-floor silhouette.
    box(1.5, .15, .55, x, .5, z + d / 2 + .35, '#a9aaa1');
    box(1.8, .15, .75, x, .25, z + d / 2 + .55, '#a9aaa1');
  }
  if (roofTransforms.length) {
    const roofMaterial = mat('#936a50'); roofMaterial.side = THREE.DoubleSide;
    const roofs = new THREE.InstancedMesh(roofGeometry, roofMaterial, roofTransforms.length);
    roofTransforms.forEach((m, i) => roofs.setMatrixAt(i, m)); scene.add(roofs);
  }
  doors.forEach(door => scene.add(door));
  // An original clock-tower landmark in the old-town park.
  const x = -120, z = 216;
  box(10, 11, 14, x, 5.8, z, '#b4aa91');
  box(5, 22, 5, x, 11.3, z - 2, '#a69b83');
  box(5.8, .5, 5.8, x, 22.5, z - 2, '#d5c6a7');
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9, 8), mat('#546d69'));
  spire.position.set(x, 27.1, z - 2); spire.rotation.y = Math.PI / 8; scene.add(spire);
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const clock = new THREE.Group(); clock.position.set(x, 19, z - 2); clock.rotation.y = angle; scene.add(clock);
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), mat('#e1d7bc', true));
    face.position.z = 2.56; clock.add(face);
    box(.1, 1, .04, 0, .35, 2.6, '#2b3c44', clock);
    box(.7, .1, .04, .3, 0, 2.6, '#2b3c44', clock);
    const entry = new THREE.Mesh(doorGeometry, mat('#3c4142'));
    entry.scale.set(2, 2, 1); entry.position.set(0, -18.6, 9.1); clock.add(entry);
  }
  for (const ox of [-2.4, 2.4]) for (const oz of [-2.4, 2.4]) box(.3, 21, .3, x + ox, 11.4, z - 2 + oz, '#c5b99d');
  for (const y of [5, 10, 15]) box(5.3, .25, 5.3, x, y, z - 2, '#c5b99d');
  // Collider registration happens in the shared box builder.
}
