import * as THREE from './vendor/three.module.js';
export function createCharacter(mat, rounded) {
  const actor = new THREE.Group(); actor.rotation.order = 'YXZ';
  const capsule = new THREE.CapsuleGeometry(.5, .75, 4, 10); capsule.scale(1, 1 / 1.75, 1);
  function piece(parent, geometry, color, x, y, z, w, h, d) { const m = new THREE.Mesh(geometry, mat(color)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; parent.add(m); return m; }
  piece(actor, rounded, '#303c51', 0, 1.1, 0, .6, .75, .4);
  const head = piece(actor, new THREE.SphereGeometry(.5, 14, 12), '#c49b81', 0, 1.72, 0, .45, .48, .43);
  piece(head, new THREE.SphereGeometry(.53, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55), '#443c35', 0, .03, 0, 1, 1, 1);
  for (const side of [-1, 1]) {
    piece(head, new THREE.SphereGeometry(.12, 8, 6), '#c49b81', side * .48, 0, 0, 1, 1, 1);
    piece(head, new THREE.SphereGeometry(.045, 6, 4), '#26343b', side * .17, .08, .46, 1, 1, 1);
  }
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * .17, .76, 0); actor.add(hip);
    piece(hip, capsule, '#262a36', 0, -.17, 0, .22, .36, .24);
    const knee = new THREE.Group(); knee.name = 'knee'; knee.position.y = -.34; hip.add(knee);
    piece(knee, capsule, '#262a36', 0, -.17, 0, .2, .35, .22);
    piece(knee, rounded, '#293035', 0, -.41, .07, .24, .12, .38);
  }
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * .38, 1.39, 0); actor.add(shoulder);
    piece(shoulder, capsule, '#777d80', 0, -.15, 0, .2, .32, .22);
    const elbow = new THREE.Group(); elbow.name = 'elbow'; elbow.position.y = -.3; shoulder.add(elbow);
    piece(elbow, capsule, '#777d80', 0, -.13, 0, .17, .28, .18);
    piece(elbow, new THREE.SphereGeometry(.5, 10, 8), '#c49b81', 0, -.29, 0, .17, .18, .16);
  }
  return actor;
}
export function animateCharacter(actor, { time = 0, moving = false, swimming = false, airborne = false, aiming = false } = {}) {
  const phase = time * (swimming ? 7 : 10), torso = actor.children[0];
  torso.position.y = 1.1 + (moving && !airborne && !swimming ? Math.abs(Math.sin(phase)) * .025 : Math.sin(time * 2) * .007);
  for (let i = 0; i < 2; i++) {
    const leg = actor.children[2 + i], arm = actor.children[4 + i], wave = Math.sin(phase + i * Math.PI);
    leg.rotation.x = airborne ? -.25 : moving ? wave * (swimming ? .3 : .65) : 0;
    leg.children[1].rotation.x = airborne ? .8 : moving ? Math.max(0, -wave) * .8 : 0;
    leg.position.y = .76;
    if (!airborne && !swimming) {
      const thigh = leg.rotation.x, shin = thigh + leg.children[1].rotation.x;
      const sole = .76 - .34*Math.cos(thigh) - .41*Math.cos(shin) - .07*Math.sin(shin) - .06*Math.abs(Math.cos(shin)) - .19*Math.abs(Math.sin(shin));
      leg.position.y += Math.max(0, -.05 - sole);
    }
    arm.rotation.x = aiming ? -1.05 : airborne ? -.7 : swimming ? wave * 1.6 : moving ? -wave * .45 : .02;
    arm.rotation.z = swimming ? (i ? -1 : 1) * .4 : (i ? -.06 : .06);
    arm.children[1].rotation.x = aiming ? -.55 : swimming ? -.4 - Math.max(0, wave) * .6 : -.12;
  }
}
