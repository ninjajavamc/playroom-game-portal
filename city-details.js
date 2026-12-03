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
export function addCityDetails(scene, box, mat, centers, shore) {
  function sign(text, x, y, z, color = '#233b4b', width = 8, rotation = 0) {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#f2f0de'; ctx.font = 'bold 52px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, 65, 480);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map: texture }));
    mesh.position.set(x, y, z); mesh.rotation.y = rotation; scene.add(mesh);
    const back = mesh.clone(); back.rotation.y += Math.PI;
    back.position.x -= Math.sin(rotation) * .02; back.position.z -= Math.cos(rotation) * .02; scene.add(back);
  }
  // Shopfronts, doors and awnings turn the repetitive blocks into streets.
  const shops = ['CAFÉ', 'BÜCHER', 'MARKT', 'BÄCKEREI', 'CITY BANK', 'APOTHEKE'];
  for (let i = 0; i < centers.length; i++) {
    const x = centers[i];
    for (const z of [-24, 72, -168]) {
      box(8, 2.4, .08, x - 8, 1.7, z + 15.1, '#324a56');
      box(1.3, 2.5, .12, x - 8, 1.65, z + 15.2, '#202d37');
      box(9, .18, 1.7, x - 8, 3.2, z + 15.7, i % 2 ? '#9a6b55' : '#58776a');
      sign(shops[i % shops.length], x - 8, 3.85, z + 15.2, i % 2 ? '#7a5145' : '#314b49', 8);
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
    box(.45, 3.2, .45, tx, 1.8, tz, '#635642');
    const tree = new THREE.Mesh(treeGeometry, mat('#52765b')); tree.position.set(tx, 4.4, tz); tree.scale.set(2.1, 2.8, 2.1); scene.add(tree);
    // Benches, waste bins, lamp base and a planted flower bed.
    box(2, .18, .7, tx + 3, .65, tz, '#9b7c58');
    box(2, .75, .12, tx + 3, 1.15, tz + .3, '#9b7c58');
    for (const side of [-.7, .7]) box(.12, .65, .5, tx + 3 + side, .32, tz, '#35434a');
    box(.6, 1, .6, tx + 5, .6, tz, '#506458');
  }
  // A real place to interact with the police, beside the initial square.
  box(1.8, 1.1, 1.8, 7.3, .7, 12, '#24475a');
  box(.12, 2.8, 2.4, 8.3, 1.5, 12, '#496271');
  box(2.4, .18, 2.8, 7.3, 3, 12, '#24475a');
  box(.1, 2.8, .1, 6.2, 1.5, 10.8, '#394b55');
  box(.1, 2.8, .1, 6.2, 1.5, 13.2, '#394b55');
  sign('POLIZEI', 6.15, 2.55, 12, '#244d68', 2.3, -Math.PI / 2);
  sign('KRANKENHAUS', -55.5, 4.5, 12, '#7b4851', 9, Math.PI / 2);
  box(.08, 2.4, .6, -55.4, 7.3, 12, '#eee9db');
  box(.08, .6, 2.4, -55.4, 7.3, 12, '#eee9db');
  sign('WERKSTATT', 8.5, 3.5, -48, '#2b5961', 7, Math.PI / 2);
  box(4, .35, 3, 52, .35, 0, '#a39987');
  sign('RATHAUS', 54, 4.5, 0, '#4b4d55', 7, Math.PI / 2);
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
