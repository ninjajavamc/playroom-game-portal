import * as THREE from './vendor/three.module.js';
export const COAST_POINTS = [[-300,-250],[-290,-295],[-200,-303],[0,-296],[210,-302],[300,-250],[303,0],[297,220],[265,299],[50,302],[-210,294],[-303,210],[-298,0]];
export function addCoastRoad(scene, material, shore) {
  const scale = shore / 313;
  const curve = new THREE.CatmullRomCurve3(COAST_POINTS.map(([x,z]) => new THREE.Vector3(x * scale, .14, z * scale)), true, 'catmullrom', .25);
  function ribbon(width, colorMaterial, y) {
    const positions = [], indices = [], segments = 256;
    for (let i = 0; i <= segments; i++) {
      const p = curve.getPointAt(i / segments), t = curve.getTangentAt(i / segments), side = new THREE.Vector3(t.z, 0, -t.x).normalize();
      positions.push(p.x + side.x * width / 2, y, p.z + side.z * width / 2, p.x - side.x * width / 2, y, p.z - side.z * width / 2);
      if (i < segments) { const j = i * 2; indices.push(j,j+1,j+2,j+1,j+3,j+2); }
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    const road = new THREE.Mesh(geometry,colorMaterial); road.receiveShadow = true; scene.add(road);
  }
  ribbon(12, material('#8e8b8b'), .11); ribbon(9, material('#3e4348'), .145);
}
