import * as THREE from './vendor/three.module.js';
import { LIMIT, SHORE, ROADS, DISTRICTS, MISSIONS, blocked, slide, inWater } from './world.js?v=city-theft-2';
import { RAMPS, ESCAPE_DISTANCE, driveVehicle, damageVehicle, newLawState, reportCrime, updateLaw, nearestRoad, nextPoliceNode, updateJump } from './systems.js?v=city-theft-2';

import { facadeTexture, addCityDetails, roundedGeometry } from './city-details.js';
import { POLICE_DESK, EVIDENCE, questGoal, interactPolice, loadProgress } from './quests.js';
import { HOSPITAL, hurt, updateVitals, respawnData } from './life.js';
import { attachGlassInput } from './glass-input.js';
import { addArchitecture } from './architecture.js';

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
  scene.background = new THREE.Color('#b6c8d8');
  scene.fog = new THREE.Fog('#b6c8d8', 120, 430);
  const camera = new THREE.PerspectiveCamera(57, innerWidth / innerHeight, .2, 650);
  scene.add(new THREE.HemisphereLight('#d9eaff', '#767b63', 2.4));
  const sun = new THREE.DirectionalLight('#ffd4ad', 3.2);
  sun.position.set(-80, 120, -60); scene.add(sun);
  const materials = new Map(), brick = facadeTexture();
  const facadeColors = new Set(['#666d7c', '#807d86', '#596779', '#8d7e7b', '#4c596b', '#737387']);
  function mat(color, emissive = false) {
    const key = `${color}-${emissive}`;
    if (!materials.has(key)) materials.set(key, emissive ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color, map: facadeColors.has(color) ? brick : null }));
    return materials.get(key);
  }
  const cube = new THREE.BoxGeometry(1, 1, 1), rounded = roundedGeometry();
  let batching = false;
  const staticBatches = new Map();
  function box(w, h, d, x, y, z, color, parent = scene, emissive = false) {
    const mesh = new THREE.Mesh(cube, mat(color, emissive));
    mesh.scale.set(w, h, d); mesh.position.set(x, y, z);
    if (batching && parent === scene) {
      mesh.updateMatrix();
      if (!staticBatches.has(mesh.material)) staticBatches.set(mesh.material, []);
      staticBatches.get(mesh.material).push(mesh.matrix.clone());
    } else parent.add(mesh);
    return mesh;
  }
  const sea = box(1100, .4, 1100, 0, -1.2, 0, '#35516b');
  const waterRings = new THREE.Group(); scene.add(waterRings);
  for (let i = 0; i < 3; i++) {
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 4, 32), new THREE.MeshBasicMaterial({ color: '#b3e8ec', transparent: true, opacity: .4 }));
    ripple.rotation.x = Math.PI / 2; waterRings.add(ripple);
  }
  waterRings.visible = false;
  const wavePoints = [];
  for (let x = -LIMIT; x <= LIMIT; x += 8) for (let z = -LIMIT; z <= LIMIT; z += 8) {
    if (inWater(x, z)) wavePoints.push(x - 1.5, -.94, z, x + 1.5, -.94, z);
  }
  const waves = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wavePoints, 3)), new THREE.LineBasicMaterial({ color: '#b2e2f0', transparent: true, opacity: .25 }));
  scene.add(waves);
  batching = true;
  box(SHORE * 2, 1, SHORE * 2, 0, -.55, 0, '#5e6161');
  box(SHORE * 2 - 2, .1, SHORE * 2 - 2, 0, .01, 0, '#41464b');
  // The road grid and raised blocks leave ample space for driving.
  for (const x of ROADS) {
    box(14, .06, SHORE * 2 - 8, x, .1, 0, '#3e4348');
    box(SHORE * 2 - 8, .06, 14, 0, .1, x, '#3e4348');
    for (let t = -SHORE + 10; t <= SHORE - 10; t += 8) {
      if (ROADS.some(r => Math.abs(r - t) < 9)) continue;
      box(.17, .03, 3.5, x, .15, t, '#d7bc83');
      box(3.5, .03, .17, t, .15, x, '#d7bc83');
    }
  }
  let seed = 7943;
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  const obstacles = [], windowMatrices = [], buildings = [];
  const dummy = new THREE.Object3D();
  const colors = ['#666d7c', '#807d86', '#596779', '#8d7e7b', '#4c596b', '#737387'];
  const centers = ROADS.slice(0, -1).map(x => x + 24);
  for (const x of centers) for (const z of centers) {
    box(33, .35, 33, x, .15, z, '#8e8b8b');
    if ((x === -72 && z === -24) || (x === -216 && z === -72) || (x === 168 && z === 168) || (x === -120 && z === 216)) {
      box(30, .15, 30, x, .4, z, '#536f56');
      box(3, .06, 30, x, .5, z, '#a5977f');
      box(30, .06, 3, x, .5, z, '#a5977f');
      for (let i = 0; i < 10; i++) {
        const tx = x + (random() - .5) * 25, tz = z + (random() - .5) * 25;
        box(.6, 3, .6, tx, 2, tz, '#655c49');
        const tree = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), mat('#3c604b'));
        tree.position.set(tx, 5, tz); scene.add(tree);
      }
      continue;
    }
    for (const ox of [-8, 8]) for (const oz of [-8, 8]) {
      const w = 11 + random() * 3, d = 11 + random() * 3;
      const downtown = Math.abs(x) < 80 && Math.abs(z) < 80;
      const h = downtown ? 22 + Math.floor(random() * 10) * 4 : 7 + Math.floor(random() * 5) * 3;
      const bx = x + ox, bz = z + oz;
      obstacles.push({ x: bx, z: bz, w, d });
      buildings.push({ x: bx, z: bz, w, d, h });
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
  const windows = new THREE.InstancedMesh(cube, mat('#728795'), windowMatrices.length);
  windowMatrices.forEach((m, i) => windows.setMatrixAt(i, m));
  scene.add(windows);
  for (const x of [-288, -192, -96, 0, 96, 192, 288]) for (let z = -274; z < 290; z += 48) {
    box(.22, 6, .22, x + 6, 3, z, '#333d4b');
    box(2, .15, .3, x + 5.2, 6, z, '#555764');
    box(1, .1, .5, x + 4.8, 5.9, z, '#ffdf9a', scene, true);
  }
  // Waterfront warehouses and shipping containers.
  for (let z = 60; z < 260; z += 20) box(8, 3, 11, SHORE - 12, 1.5, z, z % 40 ? '#a26358' : '#567c82');
  addCityDetails(scene, box, mat, centers, SHORE);
  addArchitecture(scene, box, mat, buildings, obstacles);
  batching = false;
  for (const [material, matrices] of staticBatches) {
    const instances = new THREE.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((matrix, i) => instances.setMatrixAt(i, matrix)); scene.add(instances);
  }
  staticBatches.clear();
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
    // No warning boards or floating ramp signs.
  }
  const garage = new THREE.Mesh(new THREE.TorusGeometry(5, .1, 8, 48), mat('#6bd7e8', true));
  garage.rotation.x = Math.PI / 2; garage.position.set(0, .22, -48); scene.add(garage);
  function makeCar(x, z, color, yaw = 0) {
    const group = new THREE.Group(); scene.add(group);
    const body = box(2.1, .65, 4.2, 0, .8, 0, color, group); body.geometry = rounded;
    body.material = new THREE.MeshStandardMaterial({ color, roughness: .32, metalness: .35 });
    const cabin = box(1.75, .7, 2.05, 0, 1.43, -.15, color, group); cabin.geometry = rounded; cabin.material = body.material;
    const wheels = [];
    box(1.65, .48, .04, 0, 1.48, .9, '#90a9bc', group);
    box(1.65, .48, .04, 0, 1.48, -1.2, '#4b657a', group);
    for (const side of [-1, 1]) {
      box(.04, .43, 1.7, side * .89, 1.5, -.15, '#68889b', group);
      for (const wz of [-1.25, 1.25]) {
        const axle = new THREE.Group(); axle.position.set(side * 1.05, .45, wz); group.add(axle);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .25, 20), mat('#1b2029'));
        wheel.rotation.z = Math.PI / 2; axle.add(wheel);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .265, 12), mat('#9aa5ae'));
        rim.rotation.z = Math.PI / 2; axle.add(rim);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .28, 8), mat('#414b57'));
        hub.rotation.z = Math.PI / 2; axle.add(hub);
        wheels.push({ axle, wheel, rim, front: wz > 0 });
      }
      box(.5, .23, .06, side * .65, .84, 2.13, '#fff0bd', group, true);
      box(.5, .2, .06, side * .65, .84, -2.13, '#ff5c58', group, true);
    }
    for (const side of [-1, 1]) {
      box(.04, .025, 3, side * 1.055, .66, 0, '#89959b', group);
      box(.04, .36, .025, side * 1.055, .86, -.1, '#4b5661', group);
      box(.045, .065, .24, side * 1.07, 1.08, .3, '#b3b8bd', group);
      const mirror = box(.26, .16, .3, side * 1.12, 1.35, .63, color, group); mirror.geometry = rounded;
    }
    box(1.95, .15, .12, 0, .5, 2.14, '#a9b0b4', group);
    box(1.95, .15, .12, 0, .5, -2.14, '#a9b0b4', group);
    box(.8, .22, .04, 0, .85, 2.16, '#232a31', group);
    box(.48, .14, .04, 0, .67, -2.17, '#e6ded1', group);
    group.position.set(x, .18, z); group.rotation.y = yaw;
    const smoke = new THREE.Group(); group.add(smoke); smoke.visible = false;
    const smokeMat = new THREE.MeshBasicMaterial({ color: '#333844', transparent: true, opacity: .6, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), smokeMat);
      smoke.add(puff);
    }
    return { mesh: group, speed: 0, yaw, start: { x, z, yaw }, health: 100, stolen: false,
      elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null, hitCooldown: 0, smoke, wheels, steer: 0, roll: 0 };
  }
  const cars = [makeCar(-4, 18, '#cd8658'), makeCar(52, -64, '#7697b3', Math.PI), makeCar(-100, 66, '#b8b7a3'), makeCar(92, 116, '#a76b75', Math.PI)];
  for (const [x, z] of [[-196, 60], [192, -116], [244, 212], [-240, -172]]) cars.push(makeCar(x, z, '#728a82'));
  const trafficRoute = [[-240, -240], [-240, 240], [240, 240], [240, -240]];
  for (let i = 0; i < 4; i++) {
    const [x, z] = trafficRoute[i];
    const car = makeCar(x, z, ['#aeb4ad', '#557789', '#a96f58', '#7a7296'][i]);
    car.traffic = { route: trafficRoute, index: (i + 1) % 4 }; cars.push(car);
  }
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
  person.children[0].geometry = rounded;
  person.children[1].geometry = new THREE.SphereGeometry(.5, 12, 10);
  person.children[4].geometry = rounded; person.children[5].geometry = rounded;
  person.position.set(1, .18, 12);
  const pedestrians = [];
  for (let i = 0; i < 48; i++) {
    const x = centers[i % centers.length], z = centers[Math.floor(i / centers.length) % centers.length];
    const route = [[x - 18, z - 18], [x - 18, z + 18], [x + 18, z + 18], [x + 18, z - 18]];
    // A few people start close to the player's street.
    if (i < 4) route.splice(0, 4, [6, 6], [6, 42], [42, 42], [42, 6]);
    const mesh = person.clone(); scene.add(mesh);
    mesh.children[0].material = mat(['#a87869', '#789287', '#9385ae', '#c4ae79'][i % 4]);
    const index = i % 4, p = route[index], next = route[(index + 1) % 4], t = random();
    mesh.position.set(p[0] + (next[0] - p[0]) * t, .18, p[1] + (next[1] - p[1]) * t);
    pedestrians.push({ mesh, route, index: (index + 1) % 4, speed: 1.1 + random() * .8, down: 0, phase: random() * 6 });
  }
  const evidenceBag = new THREE.Group(); evidenceBag.position.set(EVIDENCE.x, .2, EVIDENCE.z); scene.add(evidenceBag);
  const bagBody = box(.9, .55, .4, 0, .35, 0, '#9d7953', evidenceBag); bagBody.geometry = rounded;
  const bagHandle = new THREE.Mesh(new THREE.TorusGeometry(.23, .035, 6, 16, Math.PI), mat('#3c4650'));
  bagHandle.position.y = .65; evidenceBag.add(bagHandle); evidenceBag.visible = false;
  const marker = new THREE.Group(); scene.add(marker);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, .13, 8, 48), mat('#d9ff70', true));
  ring.rotation.x = Math.PI / 2; marker.add(ring);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 16, 8), new THREE.MeshBasicMaterial({ color: '#d9ff70', transparent: true, opacity: .22, depthWrite: false }));
  beacon.position.y = 8; marker.add(beacon);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.7, 1.2, 4), mat('#d9ff70', true));
  arrow.rotation.z = Math.PI; arrow.position.y = 5; marker.add(arrow);

  let running = false, paused = false, frame = 0, last = 0, driving = null, yaw = 0, walkTime = 0;
  let mission = 0, completed = 0, money = 0, toastUntil = 0;
  const quest = { stage: 'idle', cooldown: 0 };
  let mapOpen = false;
  const vitals = { health: 100, oxygen: 100 };
  let respawning = null, respawnTimer = 0;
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
  try { ({ completed, money } = loadProgress(localStorage)); mission = completed % MISSIONS.length; } catch { /* Storage is optional. */ }
  const keys = new Set();
  const look = new THREE.Vector3(), desired = new THREE.Vector3();
  function updateMission() {
    const active = quest.stage !== 'idle';
    evidenceBag.visible = quest.stage === 'pickup';
    const m = active ? questGoal(quest) : MISSIONS[mission]; marker.position.set(m.x, .35, m.z);
    $('#mission-title').textContent = active ? quest.stage === 'pickup' ? 'Fundtasche abholen' : 'Zurück zur Polizeiwache' : m.name;
    $('#mission-text').textContent = active ? 'Polizeiauftrag · Am Ziel anhalten und I / Interagieren drücken. Belohnung: $600.' : m.text;
    $('#mission-kind').textContent = active ? 'POLIZEI · AUFTRAG' : 'KURIER · AUFTRAG';
    $('#mission-number').textContent = String(mission + 1).padStart(2, '0');
    $('#mission-progress').style.width = `${mission / MISSIONS.length * 100}%`;
    $('#money').textContent = `$ ${money.toLocaleString('de-DE')}`;
  }
  updateMission();
  function toast(text, seconds = 4) { $('#toast').textContent = text; $('#toast').classList.add('visible'); toastUntil = performance.now() + seconds * 1000; }
  const glassInput = attachGlassInput($('#glass-input'), breakGlass, () => !!waterEscape && !glassBroken && !paused);
  function beginWaterEscape(car) {
    waterEscape = car; glassHits = 0; glassTime = 0; glassBroken = false;
    car.speed = 0; keys.clear(); mouseForward = false;
    $('#water-overlay').hidden = false;
    $('#water-overlay').classList.remove('hit-one', 'hit-two', 'shattered', 'punch');
    $('#glass-count').textContent = '0 / 3'; glassInput.reset();
    $('#glass-input').focus();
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
      $('#glass-input').blur();
    }
  }
  $('#water-quit').onclick = onQuit;
  function beginRespawn(kind) {
    if (respawning) return;
    respawning = kind; respawnTimer = 0; keys.clear(); mouseForward = false;
    if (driving) driving.speed = 0;
    $('#respawn-title').textContent = kind === 'hospital' ? 'Du wirst versorgt.' : 'Festgenommen.';
    $('#respawn-text').textContent = kind === 'hospital' ? 'Der Rettungsdienst bringt dich ins Krankenhaus. Behandlung: bis zu $100.' : 'Die Streife bringt dich zur Polizeiwache. Geldstrafe: bis zu $150.';
    $('#respawn-overlay').hidden = false;
  }
  function finishRespawn() {
    const kind = respawning, result = respawnData(kind, money);
    driving = null; swimming = false; waterEscape = null;
    Object.assign(vitals, { health: result.health, oxygen: result.oxygen });
    person.visible = true; person.position.set(result.position.x, .18, result.position.z); person.rotation.set(0, 0, 0); yaw = 0;
    money = result.money; Object.assign(law, newLawState());
    quest.stage = 'idle'; quest.cooldown = 5; updateMission(); saveProgress();
    police.forEach(cop => { cop.mesh.position.set(cop.start.x, .18, cop.start.z); cop.node = { x: cop.start.x, z: cop.start.z }; cop.waypoint = { ...cop.node }; cop.local = false; });
    $('#respawn-overlay').hidden = true; $('#water-overlay').hidden = true;
    respawning = null; $('#pause-button').focus();
    toast(kind === 'hospital' ? 'Wieder gesund! Du bist am Krankenhaus. Dein Abenteuer geht weiter.' : 'Erwischt! Du bist an der Polizeiwache. Jetzt geht es weiter.', 6);
  }
  function saveProgress() {
    try { localStorage.setItem('playroom-city-v1', JSON.stringify({ completed, money })); } catch { /* Optional storage. */ }
  }
  function interact() {
    if (!running || paused || mapOpen || waterEscape || respawning) return;
    const target = driving ? driving.mesh.position : person.position;
    if (Math.hypot(target.x - HOSPITAL.x, target.z - HOSPITAL.z) < 7) {
      vitals.health = 100; vitals.oxygen = 100; return toast('Krankenhaus: Du bist vollständig versorgt.');
    }
    if (swimming || Math.abs(driving?.speed || 0) > 1) return toast('Zum Interagieren erst sicher anhalten.');
    const result = interactPolice(quest, target, law.heat);
    if (result.type === 'far') return toast('Gehe zum Service-Schalter oder zum markierten Auftragsziel.');
    if (result.type === 'started') cars[0].authorized = true;
    if (result.type === 'reward') { money += result.amount; saveProgress(); }
    if (result.message) toast(result.message, 6);
    updateMission();
  }
  function toggleMap(value = !mapOpen) {
    if (!running || waterEscape || paused || respawning) return;
    mapOpen = value; keys.clear(); mouseForward = false;
    $('#city-map-overlay').hidden = !mapOpen;
    if (mapOpen) {
      drawMap(driving ? driving.mesh.position : person.position, $('#city-map').getContext('2d'), true);
      $('#close-map').focus();
    } else $('#map-button').focus();
  }
  $('#map-button').onclick = () => toggleMap();
  $('#close-map').onclick = () => toggleMap(false);
  $('#touch-interact').onclick = interact;
  function crime(message, severity = 1) {
    if (quest.stage !== 'idle') { quest.stage = 'idle'; quest.cooldown = 10; updateMission(); }
    reportCrime(law, severity);
    toast(`★ ${message} · Polizei alarmiert!`, 4);
  }
  function impact(car, force, illegal = false) {
    if (car.hitCooldown > 0 || force <= 4) return;
    car.hitCooldown = .7;
    damageVehicle(car, force);
    if (car === driving) hurt(vitals, Math.max(0, force - 8) * .85);
    if (illegal) crime('Gefährlicher Zusammenstoß');
    else toast(car.health <= 0 ? 'Totalschaden! E: aussteigen · F: Pannenhilfe' : `Crash! Fahrzeugzustand: ${Math.ceil(car.health)} %`);
    if (car.health <= 0) car.speed = 0;
  }
  function recover() {
    if (!running || paused || mapOpen || waterEscape || respawning || recoveryCooldown > 0) return;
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
    paused = value; keys.clear(); mouseForward = false;
    if (paused) { mapOpen = false; $('#city-map-overlay').hidden = true; }
    $('#pause-overlay').hidden = !paused;
    $('#pause-button').textContent = paused ? '▶ Weiter' : 'Ⅱ Pause';
    if (paused) $('#resume-button').focus();
    else $(waterEscape ? '#glass-input' : '#pause-button').focus();
  }
  function enterExit() {
    if (!running || paused || mapOpen || waterEscape || respawning) return;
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
      driving = car; car.traffic = null; yaw = car.yaw; person.visible = false;
      if (!car.stolen && !car.authorized) { car.stolen = true; crime('Autodiebstahl'); }
      else toast('W / S: Gas und Rückwärts · A / D: Lenken · Leertaste: Bremse');
    }
  }
  function reset() {
    if (!running || paused || mapOpen || waterEscape || respawning) return;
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
    if (['w', 'a', 's', 'd', ' ', 'e', 'r', 'f', 'i', 'm', 'escape'].includes(key)) event.preventDefault();
    if (event.repeat && ['e', 'r', 'f', 'i', 'm', 'escape'].includes(key)) return;
    if ((waterEscape || respawning) && key !== 'escape') return;
    if (key === 'm') { toggleMap(); return; }
    if (mapOpen) { if (key === 'escape') toggleMap(false); return; }
    if (key === 'escape') pause(!paused);
    else if (key === 'e') enterExit();
    else if (key === 'r') reset();
    else if (key === 'f') recover();
    else if (key === 'i') interact();
    else if (!paused) keys.add(key);
  });
  window.addEventListener('keyup', e => keys.delete(keyName(e.key)));
  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !running || paused || mapOpen || waterEscape || respawning) return;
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
    button.onpointerdown = e => { e.preventDefault(); if (!paused && !mapOpen && !waterEscape && !respawning) keys.add(button.dataset.key); button.setPointerCapture(e.pointerId); };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => keys.delete(button.dataset.key);
  });
  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  });
  function drawMap(pos, map = $('#minimap').getContext('2d'), large = false) {
    map.setTransform(map.canvas.width / 180, 0, 0, map.canvas.height / 180, 0, 0);
    const scale = 180 / ((LIMIT + 8) * 2), coord = v => 90 + v * scale;
    map.fillStyle = '#35516b'; map.fillRect(0, 0, 180, 180);
    map.fillStyle = '#28333c'; map.fillRect(coord(-SHORE), coord(-SHORE), SHORE * 2 * scale, SHORE * 2 * scale);
    map.strokeStyle = '#53616b'; map.lineWidth = 2.8;
    for (const r of ROADS) {
      map.beginPath(); map.moveTo(coord(r), coord(-SHORE + 4)); map.lineTo(coord(r), coord(SHORE - 4)); map.stroke();
      map.beginPath(); map.moveTo(coord(-SHORE + 4), coord(r)); map.lineTo(coord(SHORE - 4), coord(r)); map.stroke();
    }
    map.fillStyle = '#c0c6d1';
    cars.forEach(c => { map.fillRect(coord(c.mesh.position.x) - 1, coord(c.mesh.position.z) - 1, 3, 3); });
    map.fillStyle = '#e3ad52';
    RAMPS.forEach(r => map.fillRect(coord(r.x) - 2, coord(r.z) - 2, 4, 4));
    map.fillStyle = '#6bd7e8'; map.fillRect(coord(0) - 3, coord(-48) - 3, 6, 6);
    map.fillStyle = law.heat ? '#ff667b' : '#79a6f6';
    police.forEach(c => { map.beginPath(); map.arc(coord(c.mesh.position.x), coord(c.mesh.position.z), 2.5, 0, Math.PI * 2); map.fill(); });
    map.fillStyle = '#79b9ff'; map.fillRect(coord(POLICE_DESK.x) - 1.5, coord(POLICE_DESK.z) - 1.5, 3, 3);
    map.fillStyle = '#ff9ea9'; map.fillRect(coord(HOSPITAL.x) - 1.5, coord(HOSPITAL.z) - 1.5, 3, 3);
    const goal = quest.stage === 'idle' ? MISSIONS[mission] : questGoal(quest);
    map.fillStyle = '#d9ff70'; map.beginPath(); map.arc(coord(goal.x), coord(goal.z), 3, 0, Math.PI * 2); map.fill();
    if (large) {
      map.font = '3px sans-serif'; map.textAlign = 'center'; map.fillStyle = '#ebf1ef';
      DISTRICTS.forEach(d => map.fillText(d.name.toUpperCase(), coord(d.x), coord(d.z)));
      map.fillStyle = '#a4ceff'; map.fillText('POLIZEI · I', coord(28), coord(24));
      map.fillStyle = '#6bd7e8'; map.fillText('WERKSTATT', coord(28), coord(-55));
      map.fillStyle = '#ffb8c5'; map.fillText('KRANKENHAUS', coord(-65), coord(24));
    }
    map.save(); map.translate(coord(pos.x), coord(pos.z)); map.rotate(-yaw);
    map.fillStyle = '#fff'; map.beginPath(); map.moveTo(0, 6); map.lineTo(-4, -4); map.lineTo(4, -4); map.closePath(); map.fill(); map.restore();
  }
  let lastHud = 0;
  function animate(now) {
    if (!running) return;
    frame = requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, .04); last = now;
    if (paused || mapOpen) return;
    if (respawning) {
      respawnTimer += dt;
      if (respawnTimer > 2) finishRespawn();
      renderer.render(scene, camera); return;
    }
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
    quest.cooldown = Math.max(0, quest.cooldown - dt);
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
      if (car.traffic && car !== driving) {
        const p = car.mesh.position, goal = car.traffic.route[car.traffic.index];
        const dx = goal[0] - p.x, dz = goal[1] - p.z, distance = Math.hypot(dx, dz);
        const player = driving ? driving.mesh.position : person.position;
        const stop = Math.hypot(player.x - p.x, player.z - p.z) < 8;
        car.speed = stop || car.health <= 0 ? 0 : 9;
        const step = Math.min(distance, car.speed * dt);
        if (distance > .01) { p.x += dx / distance * step; p.z += dz / distance * step; car.yaw = Math.atan2(dx, dz); car.mesh.rotation.y = car.yaw; }
        if (distance < .2) car.traffic.index = (car.traffic.index + 1) % car.traffic.route.length;
      }
      for (const wheel of car.wheels) {
        wheel.axle.rotation.y = wheel.front ? car.steer || 0 : 0;
        wheel.wheel.rotation.x += car.speed * dt / .42;
        wheel.rim.rotation.x += car.speed * dt / .42;
      }
    }
    const throttle = Number(keys.has('w') || mouseForward) - Number(keys.has('s'));
    const turn = Number(keys.has('a')) - Number(keys.has('d'));
    const target = driving ? driving.mesh.position : person.position;
    if (driving) {
      driveVehicle(driving, throttle, turn, keys.has(' '), dt);
      yaw = driving.yaw; driving.mesh.rotation.y = yaw; driving.mesh.rotation.z = driving.roll;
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
      const shorelineTarget = { x: THREE.MathUtils.clamp(target.x, -SHORE + 7, SHORE - 7), z: THREE.MathUtils.clamp(target.z, -SHORE + 7, SHORE - 7) };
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
    updateVitals(vitals, dt, swimming);
    if (vitals.health <= 0) { beginRespawn('hospital'); renderer.render(scene, camera); return; }
    const hadHeat = law.heat;
    if (updateLaw(law, dt, nearestPolice, driving?.speed || 0, (!!driving?.airborne || swimming)) === 'busted') {
      beginRespawn('police'); renderer.render(scene, camera); return;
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
    if (quest.stage === 'idle' && Math.hypot(target.x - m.x, target.z - m.z) < 4.6) {
      completed++; money += 250; mission = completed % MISSIONS.length;
      toast(mission === 0 ? '✓ Runde geschafft! + $250 · Eine neue Lieferrunde beginnt.' : '✓ Lieferung angekommen! + $250 · Nächster Auftrag', 5);
      updateMission();
      saveProgress();
    }
    if (now > toastUntil) $('#toast').classList.remove('visible');
    if (now - lastHud > 90) {
      const nearby = questGoal(quest);
      const nearInteraction = Math.hypot(target.x - nearby.x, target.z - nearby.z) < 7;
      const nearHospital = Math.hypot(target.x - HOSPITAL.x, target.z - HOSPITAL.z) < 7;
      $('#interaction-hint').hidden = !nearInteraction && !nearHospital;
      $('#interaction-hint').textContent = nearHospital ? 'I / Interagieren · Krankenhaus · Gesundheit auffüllen' : quest.stage === 'idle' ? 'I / Interagieren · Polizeiauftrag annehmen · $600' : quest.stage === 'pickup' ? 'I / Interagieren · Fundtasche abholen' : 'I / Interagieren · Auftrag abgeben · + $600';
      $('#mode').textContent = driving ? driving.health <= 0 ? 'TOTALSCHADEN' : driving.airborne ? 'SPRUNG!' : 'AM STEUER' : swimming ? 'SCHWIMMEN' : 'ZU FUSS';
      $('#player-health').textContent = `${Math.ceil(vitals.health)} %`;
      $('#oxygen-line').hidden = !swimming;
      $('#player-oxygen').textContent = `${Math.ceil(vitals.oxygen)} %`;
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
      toast('Willkommen in City Theft! I: Polizeiauftrag · M: Stadtkarte · E: Auto', 6);
      if (waterEscape) { $('#water-overlay').hidden = false; $('#glass-input').focus(); }
      frame = requestAnimationFrame(animate);
    },
    stop() { running = false; keys.clear(); mouseForward = false; cancelAnimationFrame(frame); $('#toast').classList.remove('visible'); },
  };
}
