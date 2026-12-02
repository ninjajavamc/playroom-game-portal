import * as THREE from './vendor/three.module.js';
import { LIMIT, SHORE, ROADS, MISSIONS, blocked, slide, inWater } from './world.js';
import { RAMPS, ESCAPE_DISTANCE, damageVehicle, newLawState, reportCrime, updateLaw, nearestRoad, nextPoliceNode, updateJump } from './systems.js';

const $ = selector => document.querySelector(selector);
export function createGame(onQuit) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  $('#viewport').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8a7f96');
  scene.fog = new THREE.Fog('#8a7f96', 75, 255);
  const camera = new THREE.PerspectiveCamera(57, innerWidth / innerHeight, .2, 420);
  scene.add(new THREE.HemisphereLight('#d8c6ff', '#58574d', 2.6));
  const sun = new THREE.DirectionalLight('#ffd4ad', 3.2);
  sun.position.set(-80, 120, -60); scene.add(sun);
  const materials = new Map();
  function mat(color, emissive = false) {
    const key = `${color}-${emissive}`;
    if (!materials.has(key)) materials.set(key, emissive ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
    return materials.get(key);
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  function box(w, h, d, x, y, z, color, parent = scene, emissive = false) {
    const mesh = new THREE.Mesh(cube, mat(color, emissive));
    mesh.scale.set(w, h, d); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  }
  const sea = box(1100, .4, 1100, 0, -1.2, 0, '#35516b');
  const waterRings = new THREE.Group(); scene.add(waterRings);
  for (let i = 0; i < 3; i++) {
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 4, 32), new THREE.MeshBasicMaterial({ color: '#b3e8ec', transparent: true, opacity: .4 }));
    ripple.rotation.x = Math.PI / 2; waterRings.add(ripple);
  }
  waterRings.visible = false;
  const wavePoints = [];
  for (let x = -210; x <= 210; x += 8) for (let z = -210; z <= 210; z += 8) {
    if (inWater(x, z)) wavePoints.push(x - 1.5, -.94, z, x + 1.5, -.94, z);
  }
  const waves = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wavePoints, 3)), new THREE.LineBasicMaterial({ color: '#b2e2f0', transparent: true, opacity: .25 }));
  scene.add(waves);
  box(338, 1, 338, 0, -.55, 0, '#5e6161');
  box(336, .1, 336, 0, .01, 0, '#303744');
  // The road grid and raised blocks leave ample space for driving.
  for (const x of ROADS) {
    box(14, .06, 330, x, .1, 0, '#353945');
    box(330, .06, 14, 0, .1, x, '#353945');
    for (let t = -158; t <= 158; t += 8) {
      if (ROADS.some(r => Math.abs(r - t) < 9)) continue;
      box(.17, .03, 3.5, x, .15, t, '#d7bc83');
      box(3.5, .03, .17, t, .15, x, '#d7bc83');
    }
  }
  let seed = 7943;
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  const obstacles = [], windowMatrices = [];
  const dummy = new THREE.Object3D();
  const colors = ['#666d7c', '#807d86', '#596779', '#8d7e7b', '#4c596b', '#737387'];
  const centers = [-120, -72, -24, 24, 72, 120];
  for (const x of centers) for (const z of centers) {
    box(33, .35, 33, x, .15, z, '#8e8b8b');
    if (x === -72 && z === -24) {
      box(30, .15, 30, x, .4, z, '#536f56');
      box(3, .06, 30, x, .5, z, '#a5977f');
      box(30, .06, 3, x, .5, z, '#a5977f');
      for (let i = 0; i < 10; i++) {
        const tx = x + (random() - .5) * 25, tz = z + (random() - .5) * 25;
        box(.6, 3, .6, tx, 2, tz, '#655c49');
        const tree = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), mat('#3c604b'));
        tree.position.set(tx, 5, tz); scene.add(tree);
      }
      continue;
    }
    for (const ox of [-8, 8]) for (const oz of [-8, 8]) {
      const w = 11 + random() * 3, d = 11 + random() * 3;
      const h = 9 + Math.floor(random() * 8) * 4;
      const bx = x + ox, bz = z + oz;
      obstacles.push({ x: bx, z: bz, w, d });
      box(w, h, d, bx, h / 2 + .4, bz, colors[Math.floor(random() * colors.length)]);
      box(w + .4, .45, d + .4, bx, h + .55, bz, '#a6a0a4');
      box(w * .4, 1.8, d * .4, bx, h + 1.5, bz, '#545967');
      for (let y = 3; y < h - 1; y += 3.5) for (let k = -1; k <= 1; k++) {
        for (const side of [-1, 1]) {
          dummy.position.set(bx + k * 3.1, y, bz + side * (d / 2 + .02));
          dummy.scale.set(1.3, 1.5, .04); dummy.updateMatrix(); windowMatrices.push(dummy.matrix.clone());
          dummy.position.set(bx + side * (w / 2 + .02), y, bz + k * 3.1);
          dummy.scale.set(.04, 1.5, 1.3); dummy.updateMatrix(); windowMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }
  const windows = new THREE.InstancedMesh(cube, mat('#c3b699', true), windowMatrices.length);
  windowMatrices.forEach((m, i) => windows.setMatrixAt(i, m));
  scene.add(windows);
  for (const x of [-144, -48, 48, 144]) for (let z = -130; z < 150; z += 48) {
    box(.22, 6, .22, x + 6, 3, z, '#333d4b');
    box(2, .15, .3, x + 5.2, 6, z, '#555764');
    box(1, .1, .5, x + 4.8, 5.9, z, '#ffdf9a', scene, true);
  }
  // Waterfront warehouses and shipping containers.
  for (let z = -140; z < 150; z += 20) box(8, 3, 11, 157, 1.5, z, z % 40 ? '#a26358' : '#567c82');
  // Solid wedge ramps; the same dimensions drive the jump physics.
  for (const ramp of RAMPS) {
    const w = ramp.width / 2, l = ramp.length / 2, h = ramp.height;
    const geometry = new THREE.BufferGeometry();
    const a = [-w, 0, -l], b = [w, 0, -l], c = [-w, h, l], d = [w, h, l], e = [-w, 0, l], f = [w, 0, l];
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      ...a, ...c, ...b, ...b, ...c, ...d,
      ...a, ...e, ...c, ...b, ...d, ...f,
      ...c, ...e, ...d, ...d, ...e, ...f,
    ], 3));
    geometry.computeVertexNormals();
    const wedge = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: '#d8a34c', side: THREE.DoubleSide }));
    wedge.position.set(ramp.x, .18, ramp.z); wedge.rotation.y = ramp.yaw; scene.add(wedge);
    const sign = new THREE.Group(); sign.position.copy(wedge.position); sign.rotation.y = ramp.yaw; scene.add(sign);
    for (const side of [-1, 1]) {
      box(.15, 3.8, .15, side * (w + .7), 1.9, l, '#3a414a', sign);
      box(.5, .15, 2, side * (w + .7), 3.9, l - .5, '#d9ff70', sign, true);
    }
  }
  const garage = new THREE.Mesh(new THREE.TorusGeometry(5, .1, 8, 48), mat('#6bd7e8', true));
  garage.rotation.x = Math.PI / 2; garage.position.set(0, .22, -48); scene.add(garage);
  function makeCar(x, z, color, yaw = 0) {
    const group = new THREE.Group(); scene.add(group);
    box(2.1, .65, 4.2, 0, .8, 0, color, group);
    box(1.75, .7, 2.05, 0, 1.43, -.15, color, group);
    box(1.65, .48, .04, 0, 1.48, .9, '#90a9bc', group);
    box(1.65, .48, .04, 0, 1.48, -1.2, '#4b657a', group);
    for (const side of [-1, 1]) {
      box(.04, .43, 1.7, side * .89, 1.5, -.15, '#68889b', group);
      for (const wz of [-1.25, 1.25]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .25, 10), mat('#1b2029'));
        wheel.rotation.z = Math.PI / 2; wheel.position.set(side * 1.05, .45, wz); group.add(wheel);
      }
      box(.5, .23, .06, side * .65, .84, 2.13, '#fff0bd', group, true);
      box(.5, .2, .06, side * .65, .84, -2.13, '#ff5c58', group, true);
    }
    group.position.set(x, .18, z); group.rotation.y = yaw;
    const smoke = new THREE.Group(); group.add(smoke); smoke.visible = false;
    const smokeMat = new THREE.MeshBasicMaterial({ color: '#333844', transparent: true, opacity: .6, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), smokeMat);
      smoke.add(puff);
    }
    return { mesh: group, speed: 0, yaw, start: { x, z, yaw }, health: 100, stolen: false,
      elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null, hitCooldown: 0, smoke };
  }
  const cars = [makeCar(-4, 18, '#cd8658'), makeCar(52, -64, '#7697b3', Math.PI), makeCar(-100, 66, '#b8b7a3'), makeCar(92, 116, '#a76b75', Math.PI)];
  const police = [[-96, -96], [144, -48], [-144, 96]].map(([x, z], i) => {
    const car = makeCar(x, z, '#d9dce2');
    box(2.12, .48, 1.8, 0, .83, 0, '#263546', car.mesh);
    box(1.3, .15, .55, 0, 1.88, 0, '#202b36', car.mesh);
    const red = box(.55, .22, .45, -.36, 2.03, 0, '#ff4458', car.mesh, true);
    const blue = box(.55, .22, .45, .36, 2.03, 0, '#569bff', car.mesh, true);
    return { ...car, node: { x, z }, waypoint: { x, z }, red, blue, patrolIndex: i, local: false };
  });
  const person = new THREE.Group(); person.rotation.order = 'YXZ'; scene.add(person);
  box(.6, .75, .4, 0, 1.1, 0, '#303c51', person);
  box(.45, .45, .45, 0, 1.72, 0, '#c49b81', person);
  const legs = [-.17, .17].map(x => box(.22, .65, .25, x, .4, 0, '#262a36', person));
  box(.2, .65, .23, -.43, 1.1, 0, '#777d80', person);
  box(.2, .65, .23, .43, 1.1, 0, '#777d80', person);
  person.position.set(1, .18, 12);
  const pedestrians = [];
  for (let i = 0; i < 48; i++) {
    const x = centers[i % 6], z = centers[Math.floor(i / 6) % 6];
    const route = [[x - 18, z - 18], [x - 18, z + 18], [x + 18, z + 18], [x + 18, z - 18]];
    // A few people start close to the player's street.
    if (i < 4) route.splice(0, 4, [6, 6], [6, 42], [42, 42], [42, 6]);
    const mesh = person.clone(); scene.add(mesh);
    mesh.children[0].material = mat(['#a87869', '#789287', '#9385ae', '#c4ae79'][i % 4]);
    const index = i % 4, p = route[index], next = route[(index + 1) % 4], t = random();
    mesh.position.set(p[0] + (next[0] - p[0]) * t, .18, p[1] + (next[1] - p[1]) * t);
    pedestrians.push({ mesh, route, index: (index + 1) % 4, speed: 1.1 + random() * .8, down: 0, phase: random() * 6 });
  }
  const marker = new THREE.Group(); scene.add(marker);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, .13, 8, 48), mat('#d9ff70', true));
  ring.rotation.x = Math.PI / 2; marker.add(ring);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 16, 8), new THREE.MeshBasicMaterial({ color: '#d9ff70', transparent: true, opacity: .22, depthWrite: false }));
  beacon.position.y = 8; marker.add(beacon);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.7, 1.2, 4), mat('#d9ff70', true));
  arrow.rotation.z = Math.PI; arrow.position.y = 5; marker.add(arrow);

  let running = false, paused = false, frame = 0, last = 0, driving = null, yaw = 0, walkTime = 0;
  let mission = 0, completed = 0, money = 0, toastUntil = 0;
  const law = newLawState();
  let simTime = 0, speeding = 0, recoveryCooldown = 0;
  let swimming = false, waterEscape = null, glassHits = 0, glassTime = 0, glassBroken = false;
  let mouseForward = false;
  const shards = $('.glass-shards');
  for (let i = 0; i < 18; i++) {
    const shard = document.createElement('i');
    shard.style.cssText = `left:${12 + (i % 6) * 14}%;top:${10 + Math.floor(i / 6) * 27}%;--dx:${(i % 6 - 2.5) * 95}px;--dy:${130 + i % 4 * 75}px;--spin:${(i % 2 ? 1 : -1) * (70 + i * 19)}deg;--delay:${i % 3 * .035}s`;
    shards.appendChild(shard);
  }
  try { const save = JSON.parse(localStorage.getItem('playroom-city-v1')); if (save && Number.isSafeInteger(save.completed) && save.completed >= 0 && save.completed < 1000000) { completed = save.completed; money = completed * 250; mission = completed % MISSIONS.length; } } catch { /* Storage is optional. */ }
  const keys = new Set(), map = $('#minimap').getContext('2d');
  const look = new THREE.Vector3(), desired = new THREE.Vector3();
  function updateMission() {
    const m = MISSIONS[mission]; marker.position.set(m.x, .35, m.z);
    $('#mission-title').textContent = m.name;
    $('#mission-text').textContent = m.text;
    $('#mission-number').textContent = String(mission + 1).padStart(2, '0');
    $('#mission-progress').style.width = `${mission / MISSIONS.length * 100}%`;
    $('#money').textContent = `$ ${money.toLocaleString('de-DE')}`;
  }
  updateMission();
  function toast(text, seconds = 4) { $('#toast').textContent = text; $('#toast').classList.add('visible'); toastUntil = performance.now() + seconds * 1000; }
  function beginWaterEscape(car) {
    waterEscape = car; glassHits = 0; glassTime = 0; glassBroken = false;
    car.speed = 0; keys.clear(); mouseForward = false;
    $('#water-overlay').hidden = false;
    $('#water-overlay').classList.remove('hit-one', 'hit-two', 'shattered', 'punch');
    $('#glass-count').textContent = '0 / 3'; $('#break-glass').disabled = false;
    $('#break-glass').focus();
  }
  function breakGlass() {
    if (!waterEscape || glassBroken || paused) return;
    glassHits++;
    $('#glass-count').textContent = `${glassHits} / 3`;
    $('#water-overlay').classList.remove('punch');
    void $('#water-overlay').offsetWidth;
    $('#water-overlay').classList.add('punch', glassHits === 1 ? 'hit-one' : 'hit-two');
    if (glassHits >= 3) {
      glassBroken = true; glassTime = 0;
      $('#water-overlay').classList.add('shattered');
      $('#break-glass').disabled = true;
    }
  }
  $('#break-glass').onclick = breakGlass;
  $('#water-quit').onclick = onQuit;
  function crime(message, severity = 1) {
    reportCrime(law, severity);
    toast(`★ ${message} · Polizei alarmiert!`, 4);
  }
  function impact(car, force, illegal = false) {
    if (car.hitCooldown > 0 || force <= 4) return;
    car.hitCooldown = .7;
    damageVehicle(car, force);
    if (illegal) crime('Gefährlicher Zusammenstoß');
    else toast(car.health <= 0 ? 'Totalschaden! E: aussteigen · F: Pannenhilfe' : `Crash! Fahrzeugzustand: ${Math.ceil(car.health)} %`);
    if (car.health <= 0) car.speed = 0;
  }
  function recover() {
    if (!running || paused || waterEscape || recoveryCooldown > 0) return;
    const car = driving || cars.find(c => c.health < 100 && c.mesh.position.distanceTo(person.position) < 7);
    if (!car) return toast('Pannenhilfe: Geh zu einem beschädigten Auto.');
    if (law.heat) return toast('Während einer Fahndung kommt keine Pannenhilfe. Erst die Polizei abschütteln!');
    if (Math.abs(car.speed) > 1 || car.airborne) return toast('Halte für die Pannenhilfe zuerst an.');
    car.mesh.position.set(0, .18, -48); car.mesh.rotation.set(0, 0, 0);
    Object.assign(car, { health: 100, speed: 0, yaw: 0, elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null, submerged: false });
    swimming = false; person.rotation.x = 0;
    if (driving) yaw = 0;
    else person.position.set(4, .18, -48);
    recoveryCooldown = 10;
    toast('Pannenhilfe: Auto in der blauen Werkstatt repariert.');
  }
  function pause(value) {
    paused = value; keys.clear(); mouseForward = false; $('#pause-overlay').hidden = !paused;
    $('#pause-button').textContent = paused ? '▶ Weiter' : 'Ⅱ Pause';
    if (paused) $('#resume-button').focus();
    else $(waterEscape ? '#break-glass' : '#pause-button').focus();
  }
  function enterExit() {
    if (!running || paused || waterEscape) return;
    if (driving) {
      if (driving.airborne || driving.elevation > .6 || Math.abs(driving.speed) > 4) return toast('Zum Aussteigen erst sicher anhalten.');
      const p = driving.mesh.position;
      const options = [[3, 0], [-3, 0], [0, -4], [0, 4]];
      for (const [dx, dz] of options) {
        const x = p.x + dx, z = p.z + dz;
        if (!blocked(x, z, .5, obstacles)) {
          person.position.set(x, .18, z); person.visible = true; yaw = driving.yaw;
          driving.speed = 0; driving = null; toast('Zu Fuß unterwegs. Mit E steigst du wieder ein.'); return;
        }
      }
      toast('Hier ist es zu eng zum Aussteigen.');
    } else {
      const car = cars.find(c => c.mesh.position.distanceTo(person.position) < 5);
      if (!car) return toast('Geh näher an ein Auto heran und drücke E.');
      if (car.submerged) return toast('Das Auto liegt unter Wasser. Schwimme erst ans Ufer.');
      if (car.health <= 0) return toast('Dieses Auto hat einen Totalschaden. F: Pannenhilfe');
      swimming = false; person.rotation.x = 0;
      driving = car; yaw = car.yaw; person.visible = false;
      if (!car.stolen) { car.stolen = true; crime('Autodiebstahl'); }
      else toast('W / S: Gas und Rückwärts · A / D: Lenken · Leertaste: Bremse');
    }
  }
  function reset() {
    if (!running || paused || waterEscape) return;
    swimming = false; person.rotation.x = 0;
    const target = driving ? driving.mesh.position : person.position;
    target.set(driving ? -4 : 1, .18, driving ? 18 : 12);
    if (driving) {
      Object.assign(driving, { speed: 0, yaw: 0, elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null });
      driving.mesh.rotation.set(0, 0, 0);
    }
    yaw = 0; toast('Wieder sicher auf der Straße.');
  }
  const keyName = key => ({ ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd' })[key] || key.toLowerCase();
  window.addEventListener('keydown', event => {
    if (!running) return;
    const key = keyName(event.key);
    if (['w', 'a', 's', 'd', ' ', 'e', 'r', 'f', 'escape'].includes(key)) event.preventDefault();
    if (event.repeat && ['e', 'r', 'f', 'escape'].includes(key)) return;
    if (waterEscape && key !== 'escape') return;
    if (key === 'escape') pause(!paused);
    else if (key === 'e') enterExit();
    else if (key === 'r') reset();
    else if (key === 'f') recover();
    else if (!paused) keys.add(key);
  });
  window.addEventListener('keyup', e => keys.delete(keyName(e.key)));
  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !running || paused || waterEscape) return;
    e.preventDefault(); mouseForward = true; renderer.domElement.setPointerCapture(e.pointerId);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) renderer.domElement.addEventListener(event, () => { mouseForward = false; });
  window.addEventListener('blur', () => { if (running) pause(true); });
  document.addEventListener('visibilitychange', () => { if (running && document.hidden) pause(true); });
  $('#pause-button').onclick = () => pause(!paused);
  $('#resume-button').onclick = () => pause(false);
  $('#back-button').onclick = $('#quit-button').onclick = onQuit;
  $('#touch-enter').onclick = enterExit;
  $('#touch-repair').onclick = recover;
  document.querySelectorAll('[data-key]').forEach(button => {
    button.onpointerdown = e => { e.preventDefault(); if (!paused && !waterEscape) keys.add(button.dataset.key); button.setPointerCapture(e.pointerId); };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => keys.delete(button.dataset.key);
  });
  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  });
  function drawMap(pos) {
    const scale = 180 / 440, coord = v => 90 + v * scale;
    map.fillStyle = '#35516b'; map.fillRect(0, 0, 180, 180);
    map.fillStyle = '#28333c'; map.fillRect(coord(-SHORE), coord(-SHORE), SHORE * 2 * scale, SHORE * 2 * scale);
    map.strokeStyle = '#53616b'; map.lineWidth = 6;
    for (const r of ROADS) {
      map.beginPath(); map.moveTo(coord(r), coord(-164)); map.lineTo(coord(r), coord(164)); map.stroke();
      map.beginPath(); map.moveTo(coord(-164), coord(r)); map.lineTo(coord(164), coord(r)); map.stroke();
    }
    map.fillStyle = '#c0c6d1';
    cars.forEach(c => { map.fillRect(coord(c.mesh.position.x) - 1, coord(c.mesh.position.z) - 1, 3, 3); });
    map.fillStyle = '#e3ad52';
    RAMPS.forEach(r => map.fillRect(coord(r.x) - 2, coord(r.z) - 2, 4, 4));
    map.fillStyle = '#6bd7e8'; map.fillRect(coord(0) - 3, coord(-48) - 3, 6, 6);
    map.fillStyle = law.heat ? '#ff667b' : '#79a6f6';
    police.forEach(c => { map.beginPath(); map.arc(coord(c.mesh.position.x), coord(c.mesh.position.z), 2.5, 0, Math.PI * 2); map.fill(); });
    map.fillStyle = '#d9ff70'; map.beginPath(); map.arc(coord(MISSIONS[mission].x), coord(MISSIONS[mission].z), 4, 0, Math.PI * 2); map.fill();
    map.save(); map.translate(coord(pos.x), coord(pos.z)); map.rotate(-yaw);
    map.fillStyle = '#fff'; map.beginPath(); map.moveTo(0, 6); map.lineTo(-4, -4); map.lineTo(4, -4); map.closePath(); map.fill(); map.restore();
  }
  let lastHud = 0;
  function animate(now) {
    if (!running) return;
    frame = requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, .04); last = now;
    if (paused) return;
    if (waterEscape) {
      waterEscape.mesh.position.y = Math.max(-3.2, waterEscape.mesh.position.y - dt * .7);
      waterEscape.mesh.rotation.x = Math.min(.25, waterEscape.mesh.rotation.x + dt * .07);
      if (glassBroken) {
        glassTime += dt;
        if (glassTime > 1) {
          const car = waterEscape;
          person.position.set(THREE.MathUtils.clamp(car.mesh.position.x + 3, -LIMIT + 1, LIMIT - 1), -.7, car.mesh.position.z);
          if (!inWater(person.position.x, person.position.z)) person.position.z += Math.sign(car.mesh.position.z) * 2;
          person.visible = true; person.rotation.x = Math.PI / 2;
          car.health = 0; car.submerged = true; driving = null; swimming = true;
          waterEscape = null; $('#water-overlay').hidden = true;
          $('#pause-button').focus(); toast('Scheibe kaputt! Maustaste halten oder ▲: schwimmen. Steuere zum Ufer.', 7);
        }
      }
      renderer.render(scene, camera); return;
    }
    simTime += dt;
    recoveryCooldown = Math.max(0, recoveryCooldown - dt);
    for (const car of cars) {
      car.hitCooldown = Math.max(0, car.hitCooldown - dt);
      if (car.submerged) car.mesh.position.y = Math.max(-3.2, car.mesh.position.y - dt * .7);
      car.smoke.visible = car.health < 40 && !car.submerged;
      car.smoke.children.forEach((puff, i) => {
        const t = (simTime * .6 + i / 4) % 1;
        puff.position.set(Math.sin(simTime + i) * t, 1.3 + t * 4, 1.3);
        puff.scale.setScalar(.3 + t * 1.8);
      });
      car.mesh.children[0].scale.z = 4.2 * (.72 + .28 * car.health / 100);
      car.mesh.children[1].scale.y = .7 * (.8 + .2 * car.health / 100);
    }
    const throttle = Number(keys.has('w') || mouseForward) - Number(keys.has('s'));
    const turn = Number(keys.has('a')) - Number(keys.has('d'));
    const target = driving ? driving.mesh.position : person.position;
    if (driving) {
      if (driving.health > 0) driving.speed += throttle * 15 * dt;
      driving.speed *= Math.exp(-(keys.has(' ') ? 5 : throttle ? .25 : .85) * dt);
      driving.speed = driving.health <= 0 ? 0 : THREE.MathUtils.clamp(driving.speed, -11, 18 + 18 * driving.health / 100);
      yaw += turn * Math.min(Math.abs(driving.speed) / 9, 1) * Math.sign(driving.speed) * 1.75 * dt;
      driving.yaw = yaw; driving.mesh.rotation.y = yaw;
      const velocity = driving.speed;
      const hit = slide(target, Math.sin(yaw) * velocity * dt, Math.cos(yaw) * velocity * dt, 2.25, obstacles);
      if (hit) { impact(driving, Math.abs(velocity)); driving.speed *= .45; }
      const landing = updateJump(driving, dt);
      if (landing > 12) impact(driving, landing * .85);
      if (inWater(target.x, target.z) && driving.elevation < .8) {
        beginWaterEscape(driving); renderer.render(scene, camera); return;
      }
      if (!driving.airborne && driving.elevation < 1) {
        for (const other of [...cars, ...police]) {
          if (other === driving || Math.hypot(target.x - other.mesh.position.x, target.z - other.mesh.position.z) > 3.4) continue;
          const force = Math.abs(driving.speed) + (police.includes(other) ? 5 : 0);
          const dx = target.x - other.mesh.position.x, dz = target.z - other.mesh.position.z, len = Math.hypot(dx, dz) || 1;
          slide(target, dx / len * (3.4 - len + .02), dz / len * (3.4 - len + .02), 2.25, obstacles);
          const freshImpact = driving.hitCooldown <= 0;
          impact(driving, force, force > 7);
          if (freshImpact && cars.includes(other)) damageVehicle(other, force * .5);
          driving.speed *= -.25;
        }
      }
      speeding = Math.abs(driving.speed) > 27 ? speeding + dt : 0;
      if (speeding > 4) { crime('Rücksichtsloses Rasen'); speeding = 0; }
    } else {
      yaw += turn * 2.8 * dt; person.rotation.y = yaw;
      const moveSpeed = swimming ? 3.8 : 6;
      slide(target, Math.sin(yaw) * throttle * moveSpeed * dt, Math.cos(yaw) * throttle * moveSpeed * dt, .5, obstacles);
      const wasSwimming = swimming;
      swimming = inWater(target.x, target.z);
      if (wasSwimming && !swimming) toast('Wieder an Land!');
      person.rotation.x = swimming ? Math.PI / 2 : 0;
      target.y = swimming ? -.7 + Math.sin(simTime * 4) * .1 : .18;
      walkTime += dt * (swimming ? 7 : 11);
      legs.forEach((leg, i) => { leg.rotation.x = throttle ? Math.sin(walkTime + i * Math.PI) * (swimming ? .35 : .5) : 0; });
      for (const [i, arm] of [person.children[4], person.children[5]].entries()) arm.rotation.x = swimming ? Math.sin(walkTime + i * Math.PI) * 1.4 : 0;
    }
    for (const npc of pedestrians) {
      if (npc.down > 0) {
        npc.down -= dt; npc.mesh.rotation.z = Math.PI / 2;
        if (npc.down <= 0) npc.mesh.rotation.z = 0;
        continue;
      }
      const p = npc.mesh.position, goal = npc.route[npc.index];
      const dx = goal[0] - p.x, dz = goal[1] - p.z, distance = Math.hypot(dx, dz);
      const danger = driving && Math.hypot(p.x - target.x, p.z - target.z) < 12 && Math.abs(driving.speed) > 3;
      const step = Math.min(distance, npc.speed * (danger ? 3 : 1) * dt);
      if (distance > .01) { p.x += dx / distance * step; p.z += dz / distance * step; npc.mesh.rotation.y = Math.atan2(dx, dz); }
      if (distance < .2) npc.index = (npc.index + 1) % npc.route.length;
      npc.phase += dt * (danger ? 18 : 7);
      npc.mesh.children[2].rotation.x = Math.sin(npc.phase) * .5;
      npc.mesh.children[3].rotation.x = -Math.sin(npc.phase) * .5;
      if (driving && driving.elevation < 1 && Math.abs(driving.speed) > 3 && Math.hypot(p.x - target.x, p.z - target.z) < 1.8) {
        npc.down = 4; crime('Person angefahren', 2); impact(driving, Math.abs(driving.speed) * .4); driving.speed *= .55;
      }
    }
    let nearestPolice = Infinity;
    for (const cop of police) {
      const p = cop.mesh.position;
      const goal = { x: nearestRoad(target.x), z: nearestRoad(target.z) };
      if (cop.local && (!law.heat || cop.node.x !== goal.x || cop.node.z !== goal.z)) {
        cop.local = false; cop.waypoint = { ...cop.node };
      }
      const shorelineTarget = { x: THREE.MathUtils.clamp(target.x, -162, 162), z: THREE.MathUtils.clamp(target.z, -162, 162) };
      let waypoint = cop.local ? shorelineTarget : cop.waypoint;
      let dx = waypoint.x - p.x, dz = waypoint.z - p.z, distance = Math.hypot(dx, dz);
      if (!cop.local && distance < .3) {
        cop.node = { ...cop.waypoint };
        cop.waypoint = nextPoliceNode(cop.node, law.heat ? target : null, cop.patrolIndex++);
        cop.local = !!law.heat && cop.waypoint.x === cop.node.x && cop.waypoint.z === cop.node.z;
        waypoint = cop.local ? shorelineTarget : cop.waypoint;
        dx = waypoint.x - p.x; dz = waypoint.z - p.z; distance = Math.hypot(dx, dz);
      }
      const step = Math.min(distance, (law.heat ? 20 + law.heat * 3 : 8) * dt);
      if (distance > .2) {
        cop.yaw = Math.atan2(dx, dz); cop.mesh.rotation.y = cop.yaw;
        const chaseDistance = Math.hypot(p.x - target.x, p.z - target.z);
        if (!law.heat || chaseDistance > 3.8) slide(p, dx / distance * step, dz / distance * step, 2.25, obstacles);
      }
      nearestPolice = Math.min(nearestPolice, Math.hypot(p.x - target.x, p.z - target.z));
      cop.red.visible = !!law.heat && Math.sin(simTime * 16) > 0;
      cop.blue.visible = !!law.heat && !cop.red.visible;
    }
    const hadHeat = law.heat;
    if (updateLaw(law, dt, nearestPolice, driving?.speed || 0, (!!driving?.airborne || swimming)) === 'busted') {
      if (driving) { driving.speed = 0; driving = null; }
      person.visible = true; person.position.set(1, .18, 12); yaw = 0; keys.clear(); mouseForward = false;
      swimming = false; person.rotation.x = 0;
      toast('Erwischt! Zurück im Viertel. Deine Aufträge bleiben erhalten.', 6);
      police.forEach(cop => { cop.mesh.position.set(cop.start.x, .18, cop.start.z); cop.node = { x: cop.start.x, z: cop.start.z }; cop.waypoint = { ...cop.node }; cop.local = false; });
    } else if (hadHeat && !law.heat) toast('✓ Entkommen! Die Fahndung wurde aufgehoben.');
    const followDistance = driving ? 15 : 10;
    desired.set(target.x - Math.sin(yaw) * followDistance, (driving ? 10 : 7) + target.y, target.z - Math.cos(yaw) * followDistance);
    camera.position.lerp(desired, 1 - Math.exp(-5 * dt));
    look.set(target.x + Math.sin(yaw) * 4, 1.3 + target.y, target.z + Math.cos(yaw) * 4); camera.lookAt(look);
    waterRings.visible = swimming;
    waterRings.position.set(target.x, -.94, target.z);
    waterRings.children.forEach((ripple, i) => {
      const phase = (simTime * .6 + i / 3) % 1;
      ripple.scale.setScalar(.6 + phase * 2); ripple.material.opacity = (1 - phase) * .4;
    });
    sea.material.color.setHSL(.57, .3, .25 + Math.sin(simTime * .35) * .015);
    waves.position.y = Math.sin(simTime * 1.3) * .025;
    ring.scale.setScalar(1 + Math.sin(now * .003) * .08); arrow.position.y = 4.5 + Math.sin(now * .003) * .45;
    const m = MISSIONS[mission];
    if (Math.hypot(target.x - m.x, target.z - m.z) < 4.6) {
      completed++; money = completed * 250; mission = completed % MISSIONS.length;
      toast(mission === 0 ? '✓ Runde geschafft! + $250 · Eine neue Lieferrunde beginnt.' : '✓ Lieferung angekommen! + $250 · Nächster Auftrag', 5);
      updateMission();
      try { localStorage.setItem('playroom-city-v1', JSON.stringify({ completed })); } catch { /* Continue without saving. */ }
    }
    if (now > toastUntil) $('#toast').classList.remove('visible');
    if (now - lastHud > 90) {
      $('#mode').textContent = driving ? driving.health <= 0 ? 'TOTALSCHADEN' : driving.airborne ? 'SPRUNG!' : 'AM STEUER' : swimming ? 'SCHWIMMEN' : 'ZU FUSS';
      $('#wanted-stars').textContent = '★'.repeat(law.heat) + '☆'.repeat(3 - law.heat);
      $('#wanted-text').textContent = law.capture > .2 ? `FESTNAHME ${Math.min(100, Math.round(law.capture / 3 * 100))} % — WEG HIER!` : law.heat ? nearestPolice > ESCAPE_DISTANCE ? 'VERSTECKT BLEIBEN …' : 'POLIZEI VERFOLGT DICH' : 'KEINE FAHNDUNG';
      $('#wanted').classList.toggle('pursuit', law.heat > 0);
      $('#car-condition').hidden = !driving;
      $('#car-health').textContent = driving ? `${Math.ceil(driving.health)} %` : '';
      $('#car-health-bar').style.width = `${driving?.health || 0}%`;
      $('#car-condition').classList.toggle('critical', !!driving && driving.health < 35);
      $('#speed').innerHTML = `${Math.round(Math.abs(driving ? driving.speed * 3.6 : throttle * (swimming ? 3.8 : 6) * 3.6))} <small>KM/H</small>`;
      drawMap(target); lastHud = now;
    }
    renderer.render(scene, camera);
  }
  return {
    start() {
      if (running) return;
      running = true; pause(false); last = performance.now();
      const p = driving ? driving.mesh.position : person.position;
      camera.position.set(p.x - Math.sin(yaw) * 13, 9, p.z - Math.cos(yaw) * 13);
      toast('Willkommen in der Stadt. Geh zum Auto und drücke E!', 6);
      if (waterEscape) { $('#water-overlay').hidden = false; $('#break-glass').focus(); }
      frame = requestAnimationFrame(animate);
    },
    stop() { running = false; keys.clear(); mouseForward = false; cancelAnimationFrame(frame); $('#toast').classList.remove('visible'); },
  };
}
