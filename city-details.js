import * as THREE from './vendor/three.module.js';

export function facadeTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d1cec6'; ctx.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 9; col++) {
    const shade = 160 + ((row * 13 + col * 7) % 35);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(col * 16 + (row % 2) * 8 + 1, row * 8 + 1, 15, 7);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 5); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function addCityDetails(scene, box, mat, centers, shore, buildings = [], colliders = [], foliage = null) {
  function sign(text, x, y, z, color = '#233b4b', width = 8, rotation = 0, height = width / 8) {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#f2f0de'; ctx.font = 'bold 52px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, 65, 480);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
    mesh.position.set(x, y, z); mesh.rotation.y = rotation; scene.add(mesh);
    const back = mesh.clone(); back.rotation.y += Math.PI;
    back.position.x -= Math.sin(rotation) * .02; back.position.z -= Math.cos(rotation) * .02; scene.add(back);
  }
  // Shopfronts, doors and awnings turn the repetitive blocks into streets.
  const shops = ['CAFÉ', 'BÜCHER', 'MARKT', 'BÄCKEREI', 'CITY BANK', 'APOTHEKE'];
  for (let i = 0; i < centers.length; i++) {
    const x = centers[i];
    for (const z of [-24, 72, -168]) {
      const building = buildings.find(b => b.x === x - 8 && b.z === z + 8);
      if (!building) continue;
      const front = building.z + building.d / 2;
      box(8, 2.4, .08, x - 8, 1.7, front + .05, '#324a56');
      box(1.3, 2.5, .12, x - 8, 1.65, front + .1, '#202d37');
      box(9, .18, 1.7, x - 8, 3.2, front + .7, i % 2 ? '#9a6b55' : '#58776a');
      sign(z === -24 && x === 24 ? 'WAFFENLADEN' : z === -24 && x === 72 ? 'AUTOHAUS' : shops[i % shops.length], x - 8, 3.6, front + .14, i % 2 ? '#7a5145' : '#314b49', 8, 0, .55);
    }
  }
  // Crossings stop at the pavement; no giant floating warning signs.
  for (const x of [-144, -48, 0, 48, 144]) for (const z of [-144, -48, 0, 48, 144]) {
    for (let i = -4; i <= 4; i++) {
      box(.65, .025, 2.5, x + i * 1.15, .16, z + 8.8, '#d4d1c5');
      box(2.5, .025, .65, x + 8.8, .16, z + i * 1.15, '#d4d1c5');
    }
  }
  const treeGeometry = new THREE.SphereGeometry(1, 10, 8);
  for (let x = -264; x <= 264; x += 96) for (let z = -252; z <= 252; z += 96) {
    const tx = x - 18, tz = z;
    box(.45, 3.2, .45, tx+1.8, 1.925, tz, '#635642');
    if(foliage)foliage.tree(tx+1.8,4.4,tz,1.5,2.1,1.6);
    else {const tree=new THREE.Mesh(treeGeometry,mat('#52765b'));tree.position.set(tx+1.8,4.4,tz);tree.scale.set(1.5,2.1,1.6);scene.add(tree);}
    // Benches, waste bins, lamp base and a planted flower bed.
    for (let slat = 0; slat < 4; slat++) box(2, .09, .16, tx + 3, .65, tz - .27 + slat * .18, '#9b7c58');
    for (let slat = 0; slat < 3; slat++) box(2, .16, .08, tx + 3, .95 + slat * .2, tz + .34, '#9b7c58');
    for (const side of [-.75, .75]) { box(.14, .65, .65, tx + 3 + side, .32, tz, '#35434a'); box(.1, .9, .1, tx + 3 + side, .95, tz + .34, '#35434a'); }
    colliders.push({ x: tx + 3, z: tz, y: .605, h: .09, w: 2, d: .72, walkable: true });
    colliders.push({ x: tx + 3, z: tz + .34, y: .87, h: .56, w: 2, d: .12 });
    box(.6, 1, .6, tx + 5, .6, tz, '#506458');
  }
  // A real place to interact with the police, beside the initial square.
  box(1.8, 1.1, 1.8, 7.3, .7, 12, '#24475a');
  box(.12, 2.8, 2.4, 8.3, 1.5, 12, '#496271');
  box(2.4, .18, 2.8, 7.3, 3, 12, '#24475a');
  box(.1, 2.8, .1, 6.2, 1.5, 10.8, '#394b55');
  box(.1, 2.8, .1, 6.2, 1.5, 13.2, '#394b55');
  sign('POLIZEI', 6.15, 2.55, 12, '#244d68', 2.3, -Math.PI / 2);
  const hospital = buildings.find(b => b.kind === 'hospital') || buildings.find(b => b.x === -64 && b.z === 16);
  if (hospital) {
    const wall = hospital.x + hospital.w / 2 + .08;
    sign('KRANKENHAUS', wall, 7.5, hospital.z, '#7b4851', 9, Math.PI / 2);
    box(.08, 2.4, .6, wall, 11.5, hospital.z, '#eee9db'); box(.08, .6, 2.4, wall, 11.5, hospital.z, '#eee9db');
  }
  const policeStation = buildings.find(b => b.kind === 'police');
  if (policeStation) sign('POLIZEI', policeStation.x - policeStation.w / 2 - .08, 8, policeStation.z, '#244d68', 12, -Math.PI / 2);
  const fireStation = buildings.find(b => b.kind === 'fire');
  if (fireStation) {
    const front = fireStation.z - fireStation.d / 2 - .08;
    sign('FEUERWEHR', fireStation.x, 7.5, front, '#8a3d35', 16, Math.PI);
    for (const offset of [-7, 7]) box(8, 4.3, .12, fireStation.x + offset, 2.6, front, '#565f65');
  }
  const workshop = buildings.find(b => b.x === 16 && b.z === -40);
  if (workshop) sign('WERKSTATT', workshop.x - workshop.w / 2 - .08, 3.5, workshop.z, '#2b5961', 7, -Math.PI / 2);
  const hall = buildings.find(b => b.x === 64 && b.z === 16);
  if (hall) sign('RATHAUS', hall.x - hall.w / 2 - .08, 4.5, hall.z, '#4b4d55', 7, -Math.PI / 2);
  // A low waterfront wall with regular openings to the water.
  for (let z = -shore + 10; z < shore; z += 24) {
    if (Math.abs(z) < 14 || Math.abs(z - 144) < 14) continue;
    box(.6, 1.1, 17, shore - 2, .55, z, '#9eaaa9');
  }
}

export function roundedGeometry() {
  const shape = new THREE.Shape(); const a = .42, r = .1;
  shape.moveTo(-a + r, -a); shape.lineTo(a - r, -a); shape.quadraticCurveTo(a, -a, a, -a + r);
  shape.lineTo(a, a - r); shape.quadraticCurveTo(a, a, a - r, a); shape.lineTo(-a + r, a);
  shape.quadraticCurveTo(-a, a, -a, a - r); shape.lineTo(-a, -a + r); shape.quadraticCurveTo(-a, -a, -a + r, -a);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: .84, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3, curveSegments: 5, steps: 1 });
  geometry.center(); geometry.computeVertexNormals(); return geometry;
}
