import * as THREE from './vendor/three.module.js';
export function createEffects(scene) {
  const active = [];
  return {
    tracer(from, to, color = '#ffdb8d') {
      const object = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color })); scene.add(object); active.push({ object, age: 0, duration: .09 });
    },
    explode(position) {
      const object = new THREE.Group(); object.position.copy(position); scene.add(object);
      for (let i = 0; i < 12; i++) {
        const particle = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: i % 3 ? '#f79931' : '#ffe3a2', transparent: true, opacity: .9, depthWrite: false }));
        particle.userData.direction = new THREE.Vector3(Math.sin(i * 2.4), .3 + (i % 4) * .3, Math.cos(i * 2.4)); object.add(particle);
      }
      active.push({ object, age: 0, duration: 1.5, explosion: true });
    },
    update(dt) {
      for (let i = active.length - 1; i >= 0; i--) {
        const effect = active[i]; effect.age += dt;
        if (effect.explosion) effect.object.children.forEach((p, index) => {
          p.position.copy(p.userData.direction).multiplyScalar(effect.age * (4 + index % 3)); p.position.y += effect.age;
          p.scale.setScalar(.3 + effect.age * 1.5); p.material.opacity = Math.max(0, .9 - effect.age * .7);
        });
        if (effect.age > effect.duration) { scene.remove(effect.object); effect.object.traverse(child => { child.geometry?.dispose(); if (child.material) child.material.dispose(); }); active.splice(i, 1); }
      }
    },
  };
}
