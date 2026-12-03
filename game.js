import * as THREE from './vendor/three.module.js';
import { LIMIT, SHORE, ROADS, DISTRICTS, MISSIONS, blocked, slide, inWater } from './world.js?v=realism-3';
import { RAMPS, ESCAPE_DISTANCE, ARREST_SECONDS, driveVehicle, resetAir, damageVehicle, newLawState, reportCrime, updateLaw, nearestRoad, nextPoliceNode, updateJump } from './systems.js?v=realism-3';

import { addCityDetails, roundedGeometry } from './city-details.js?v=realism-3';
import { POLICE_DESK, EVIDENCE, questGoal, questInfo, interactPolice, loadProgress } from './quests.js?v=realism-3';
import { HOSPITAL, hurt, updateVitals, respawnData } from './life.js';
import { attachGlassInput } from './glass-input.js?v=realism-3';
import { addArchitecture } from './architecture.js?v=realism-3';
import { setupRealism, clipCamera } from './realism.js?v=photo-4';
import { spatialIndex, moveWalker, jumpWalker, moveVehicle, terrainHeight, touchesCar, carCollider } from './collision.js?v=realism-3';
import { createCharacter, animateCharacter } from './character.js?v=realism-3';
import { createProps } from './props.js?v=realism-3';
import { createTraffic } from './traffic.js?v=realism-3';
import { createOfficers } from './police.js?v=realism-3';
import { createEffects } from './effects.js?v=realism-3';
import { createAudio } from './audio.js?v=realism-3';
import { saveScreenshot } from './screenshot.js?v=photo-4';
import { setupJoystick } from './joystick.js?v=realism-3';
import { loadSettings } from './settings.js?v=realism-3';
import { upgradeDetailedCars, dentVehicle, repairVehicleVisual } from './detailed-car.js?v=realism-3';
import { addCoastRoad, COAST_POINTS } from './coast-road.js?v=realism-3';
import { GUN_SHOP, WEAPONS, purchase, loadInventory, gunModel, shootRay } from './weapons.js?v=realism-3';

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
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 650);
  const visuals = setupRealism(renderer, scene);
  const mat = visuals.material;
  const cube = new THREE.BoxGeometry(1, 1, 1), rounded = roundedGeometry();
  let batching = false;
  const staticColliders = [];
  let obstacles = staticColliders;
  const staticBatches = new Map();
  function box(w, h, d, x, y, z, color, parent = scene, emissive = false) {
    const mesh = new THREE.Mesh(cube, mat(color, emissive));
    mesh.scale.set(w, h, d); mesh.position.set(x, y, z);
    if (batching && parent === scene) {
      if (w >= .1 && d >= .1 && w < 60 && d < 60 && h >= .08) staticColliders.push({ x, z, y: y - h / 2, w, d, h, walkable: h <= .4 && y + h / 2 <= .8 });
      mesh.updateMatrix();
      if (!staticBatches.has(mesh.material)) staticBatches.set(mesh.material, []);
      staticBatches.get(mesh.material).push(mesh.matrix.clone());
    } else parent.add(mesh);
    return mesh;
  }
  const props = createProps(scene, box), sound = createAudio(), effects = createEffects(scene);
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
  const waves = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wavePoints, 3)), new THREE.LineBasicMaterial({ color: '#b2e2f0', transparent: true, opacity: .06 }));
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
  const windowMatrices = [], buildings = [];
  const dummy = new THREE.Object3D();
  const colors = ['#666d7c', '#807d86', '#596779', '#8d7e7b', '#4c596b', '#737387'];
  const centers = ROADS.slice(0, -1).map(x => x + 24);
  for (const x of centers) for (const z of centers) {
    box(33, .35, 33, x, .15, z, '#8e8b8b');
    if (z === 24 && [24, 72, -72].includes(x)) {
      const kind = x === 24 ? 'police' : x === 72 ? 'fire' : 'hospital', h = kind === 'hospital' ? 16 : kind === 'police' ? 13 : 9;
      box(28, h, 24, x, h / 2 + .4, z, kind === 'fire' ? '#8d7e7b' : '#807d86');
      box(29, .45, 25, x, h + .55, z, '#a6a0a4'); buildings.push({ x, z, w: 28, d: 24, h, kind });
      for (let y = 3; y < h; y += 3.5) for (let offset = -10; offset <= 10; offset += 4) for (const side of [-1, 1]) {
        dummy.position.set(x + offset, y, z + side * 12.02); dummy.scale.set(2.2, 1.7, .04); dummy.updateMatrix(); windowMatrices.push(dummy.matrix.clone());
      }
      continue;
    }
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
  const windows = new THREE.InstancedMesh(cube, visuals.windowMaterial, windowMatrices.length);
  windowMatrices.forEach((m, i) => {
    windows.setMatrixAt(i, m);
    windows.setColorAt(i, new THREE.Color(i % 11 === 0 ? '#e5d7af' : i % 3 === 0 ? '#9eb3bd' : '#c1cbd0'));
  });
  scene.add(windows);
  for (const x of ROADS.filter((r, i) => i % 2 === 0)) for (let z = ROADS[0] + 18; z < ROADS.at(-1); z += 48) props.lamp(x + 6, z);
  const traffic = createTraffic(scene, box);
  // Waterfront warehouses and shipping containers.
  for (let z = 60; z < 260; z += 20) box(8, 3, 11, SHORE - 12, 1.5, z, z % 40 ? '#a26358' : '#567c82');
  addCityDetails(scene, box, mat, centers, SHORE, buildings, staticColliders);
  addArchitecture(scene, box, mat, buildings, obstacles);
  batching = false;
  for (const [material, matrices] of staticBatches) {
    const instances = new THREE.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((matrix, i) => instances.setMatrixAt(i, matrix)); scene.add(instances);
  }
  staticBatches.clear();
  addCoastRoad(scene, mat, SHORE);
  obstacles = spatialIndex(staticColliders, 24, props.colliders);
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
    const wedge = new THREE.Mesh(geometry, mat('#9c978b'));
    wedge.position.set(ramp.x, .18, ramp.z); wedge.rotation.y = ramp.yaw; scene.add(wedge);
    // No warning boards or floating ramp signs.
  }
  const garage = new THREE.Mesh(new THREE.TorusGeometry(5, .1, 8, 48), mat('#6bd7e8', true));
  garage.rotation.x = Math.PI / 2; garage.position.set(0, .22, -48); scene.add(garage);
  function makeCar(x, z, color, yaw = 0, type = 'sedan') {
    const specs = { compact: ['Kompaktwagen', 29, 13], sedan: ['Stadtlimousine', 36, 15], sport: ['Sportwagen', 48, 19], van: ['Transporter', 26, 10] };
    const spec = specs[type] || specs.sedan;
    const group = new THREE.Group(); group.name = 'vehicle'; group.rotation.order = 'YXZ'; scene.add(group);
    const body = box(2.05, .5, 4.6, 0, .69, 0, color, group); body.geometry = rounded;
    body.material = visuals.paintMaterial(color);
    const cabin = box(1.8, .72, 2.4, 0, 1.2, -.15, color, group); cabin.geometry = visuals.cabinGeometry; cabin.material = body.material;
    const wheels = [];
    const windshield = box(1.62, .83, .025, 0, 1.24, .69, '#405767', group);
    windshield.rotation.x = -.72; windshield.material = visuals.glassMaterial;
    const rearWindow = box(1.61, .7, .025, 0, 1.24, -1.12, '#405767', group);
    rearWindow.rotation.x = .55; rearWindow.material = visuals.glassMaterial;
    for (const side of [-1, 1]) {
      const sideWindow = new THREE.Mesh(visuals.sideGlassGeometry, visuals.glassMaterial);
      sideWindow.position.set(side * .91, 1.22, -.15); group.add(sideWindow);
      box(.05, .5, .065, side * .92, 1.22, -.1, color, group);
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
      box(.5, .23, .06, side * .65, .84, 2.31, '#fff0bd', group, true);
      box(.5, .2, .06, side * .65, .84, -2.31, '#ff5c58', group, true);
    }
    for (const side of [-1, 1]) {
      box(.04, .025, 3, side * 1.055, .66, 0, '#89959b', group);
      box(.04, .36, .025, side * 1.055, .86, -.1, '#4b5661', group);
      box(.045, .065, .24, side * 1.07, 1.08, .3, '#b3b8bd', group);
      const mirror = box(.26, .16, .3, side * 1.12, 1.18, .63, color, group); mirror.geometry = rounded;
    }
    box(1.95, .15, .12, 0, .5, 2.33, '#a9b0b4', group);
    box(1.95, .15, .12, 0, .5, -2.33, '#a9b0b4', group);
    box(.8, .22, .04, 0, .74, 2.35, '#232a31', group);
    box(.48, .14, .04, 0, .67, -2.36, '#e6ded1', group);
    group.position.set(x, .18, z); group.rotation.y = yaw;
    const smoke = new THREE.Group(); group.add(smoke); smoke.visible = false;
    const smokeMat = new THREE.MeshBasicMaterial({ color: '#333844', transparent: true, opacity: .6, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), smokeMat);
      smoke.add(puff);
    }
    const pivot = new THREE.Group(); pivot.position.y = .85;
    for (const child of [...group.children]) { child.position.y -= .85; pivot.add(child); }
    group.add(pivot);
    if (type === 'compact') group.scale.set(.95, .95, .9);
    if (type === 'sport') group.scale.y = .88;
    if (type === 'van') group.scale.set(1.05, 1.18, 1.08);
    return { mesh: group, pivot, body, cabin, originalPaint: body.material.color.getHex(), type, carName: spec[0], maxSpeed: spec[1], acceleration: spec[2], speed: 0, yaw, start: { x, z, yaw }, health: 100, stolen: false,
      elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null, hitCooldown: 0, smoke, wheels, steer: 0, roll: 0, suspensionPitch: 0,
      contact: visuals.contactShadow(2.8, 5.2) };
  }
  const cars = [makeCar(-4, 18, '#cd8658'), makeCar(52, -64, '#7697b3', Math.PI, 'sport'), makeCar(-100, 66, '#b8b7a3', 0, 'compact'), makeCar(92, 116, '#a76b75', Math.PI, 'van')];
  for (const [x, z] of [[-196, 60], [192, -116], [244, 212], [-240, -172]]) cars.push(makeCar(x, z, '#728a82'));
  const trafficRoute = [[-240, -240], [-240, 240], [240, 240], [240, -240]];
  for (let i = 0; i < 4; i++) {
    const [x, z] = trafficRoute[i];
    const car = makeCar(x, z, ['#aeb4ad', '#557789', '#a96f58', '#7a7296'][i]);
    car.traffic = { route: trafficRoute, index: (i + 1) % 4 }; car.hasDriver = true; cars.push(car);
  }
  const police = [[-96, -96], [144, -48], [-144, 96]].map(([x, z], i) => {
    const car = makeCar(x, z, '#d9dce2');
    box(2.12, .48, 1.8, 0, .83, 0, '#263546', car.mesh);
    box(1.3, .15, .55, 0, 1.65, 0, '#202b36', car.mesh);
    const red = box(.55, .22, .45, -.36, 1.79, 0, '#ff4458', car.mesh, true);
    const blue = box(.55, .22, .45, .36, 1.79, 0, '#569bff', car.mesh, true);
    return { ...car, node: { x, z }, waypoint: { x, z }, red, blue, patrolIndex: i, local: false };
  });
  const person = createCharacter(mat, rounded); person.name = 'player'; scene.add(person);
  const civilianTemplate = person.clone();
  person.position.set(1, .18, 12);
  const personContact = visuals.contactShadow(1.15, 1.15);
  const pedestrians = [];
  for (let i = 0; i < 48; i++) {
    const x = centers[i % centers.length], z = centers[Math.floor(i / centers.length) % centers.length];
    const route = [[x - 18, z - 18], [x - 18, z + 18], [x + 18, z + 18], [x + 18, z - 18]];
    // A few people start close to the player's street.
    if (i < 4) route.splice(0, 4, [6, 6], [6, 42], [42, 42], [42, 6]);
    const mesh = civilianTemplate.clone(); mesh.name = `civilian-${i}`; scene.add(mesh);
    mesh.children[0].material = mat(['#a87869', '#789287', '#9385ae', '#c4ae79'][i % 4]);
    const index = i % 4, p = route[index], next = route[(index + 1) % 4], t = random();
    mesh.position.set(p[0] + (next[0] - p[0]) * t, .18, p[1] + (next[1] - p[1]) * t);
    pedestrians.push({ mesh, route, index: (index + 1) % 4, speed: 1.1 + random() * .8, down: 0, health: 100, phase: random() * 6, walker: { position: mesh.position, elevation: 0, vy: 0 } });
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
  let simTime = 0, recoveryCooldown = 0, lastForwardTap = -1000, sprint = false, punchTime = 0, stepSound = 0;
  const walker = { position: person.position, elevation: 0, vy: 0, airborne: false };
  const stick = { x: 0, y: 0, active: false, started: false }, joystick = setupJoystick($('#joystick'), $('#joystick-knob'), stick);
  let stickHeading = 0;
  const officers = createOfficers(scene, police, civilianTemplate, mat, effects, amount => hurt(vitals, amount), damageVehicle, () => sound.effect('shot'));
  const allCars = [...cars, ...police];
  let settings = loadSettings(), detailedRequested = false, shopOpen = false, shopKind = 'weapons', aiming = false;
  let inventory; try { inventory = loadInventory(localStorage); } catch { inventory = { owned: {}, ammo: {}, equipped: null }; }
  const playerWeapon = new THREE.Group(); playerWeapon.name = 'player-weapon'; playerWeapon.position.set(.28, 1.12, .5); person.add(playerWeapon);
  const gunModels = {}; for (const type of Object.keys(WEAPONS)) { gunModels[type] = gunModel(type); playerWeapon.add(gunModels[type]); }
  const CAR_SHOP = { x: 64, z: -6 };
  let swimming = false, waterEscape = null, glassHits = 0, glassTime = 0, glassBroken = false;
  let mouseForward = false, cameraHeading = 0, cameraShake = 0;
  const shards = $('.glass-shards');
  for (let i = 0; i < 18; i++) {
    const shard = document.createElement('i');
    shard.style.cssText = `left:${12 + (i % 6) * 14}%;top:${10 + Math.floor(i / 6) * 27}%;--dx:${(i % 6 - 2.5) * 95}px;--dy:${130 + i % 4 * 75}px;--spin:${(i % 2 ? 1 : -1) * (70 + i * 19)}deg;--delay:${i % 3 * .035}s`;
    shards.appendChild(shard);
  }
  try { ({ completed, money } = loadProgress(localStorage)); mission = completed % MISSIONS.length; } catch { /* Storage is optional. */ }
  visuals.prepareScene();
  const keys = new Set();
  const look = new THREE.Vector3(), desired = new THREE.Vector3(), cameraAnchor = new THREE.Vector3();
  function updateMission() {
    const active = quest.stage !== 'idle';
    evidenceBag.visible = quest.stage === 'pickup' && (quest.jobIndex || 0) < 2;
    const bagGoal = questGoal(quest); evidenceBag.position.set(bagGoal.x, .2, bagGoal.z);
    const m = active ? questGoal(quest) : MISSIONS[mission]; marker.position.set(m.x, .35, m.z);
    $('#mission-title').textContent = active ? quest.stage === 'pickup' ? questInfo(quest).title : 'Zurück zur Polizeiwache' : m.name;
    $('#mission-text').textContent = active ? `${questInfo(quest).instruction} Am Ziel I drücken. $${questInfo(quest).reward}.` : m.text;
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
    glassHits++; sound.effect('glass');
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
    driving = null; swimming = false; waterEscape = null; Object.assign(walker, { elevation: 0, vy: 0, airborne: false }); officers.reset();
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
    if (!driving && Math.hypot(target.x - GUN_SHOP.x, target.z - GUN_SHOP.z) < 5) { openShop('weapons'); return; }
    if (!driving && Math.hypot(target.x - CAR_SHOP.x, target.z - CAR_SHOP.z) < 5) { openShop('cars'); return; }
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
  function saveInventory() { try { localStorage.setItem('city-theft-weapons-v1', JSON.stringify(inventory)); } catch { /* Optional storage. */ } }
  function openShop(kind) {
    shopKind = kind; shopOpen = true; keys.clear(); mouseForward = false; joystick.reset(); sound.stop();
    $('#shop-title').textContent = kind === 'cars' ? 'Autohaus' : 'Waffenladen';
    $('#weapon-products').hidden = kind !== 'weapons'; $('#car-products').hidden = kind !== 'cars';
    $('#shop-money').textContent = `Dein Geld: $${money}`; $('#shop-dialog').showModal();
  }
  $('#shop-dialog').addEventListener('close', () => { shopOpen = false; });
  document.querySelectorAll('[data-weapon]').forEach(button => button.onclick = () => {
    const result = purchase(inventory, button.dataset.weapon, money); if (result.ok) { money = result.money; saveInventory(); saveProgress(); updateMission(); }
    $('#shop-money').textContent = `${result.message} · Geld: $${money}`;
  });
  document.querySelectorAll('[data-car]').forEach(button => button.onclick = () => {
    const type = button.dataset.car, cost = { compact: 600, sedan: 1200, sport: 2400 }[type];
    if (money < cost) { $('#shop-money').textContent = `Nicht genug Geld: $${cost} nötig.`; return; }
    const freeZ = [-18, -30, -42, -60].find(z => allCars.every(c => Math.hypot(c.mesh.position.x - 48, c.mesh.position.z - z) > 6));
    if (freeZ === undefined) { $('#shop-money').textContent = 'Der Parkplatz ist belegt. Erst Platz machen.'; return; }
    const car = makeCar(48, freeZ, '#718b98', 0, type); car.authorized = true; cars.push(car); allCars.push(car);
    money -= cost; saveProgress(); updateMission(); visuals.prepareScene();
    $('#shop-money').textContent = `${car.carName} gekauft. Abholung an der Straße bei 48 / ${freeZ}. Geld: $${money}`;
  });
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
    cameraShake = Math.min(.15, force * .004); sound.effect('crash');
    damageVehicle(car, force); dentVehicle(car, force);
    if (car === driving) hurt(vitals, Math.max(0, force - 8) * .85);
    toast(car.health <= 0 ? 'Totalschaden! E: aussteigen · F: Pannenhilfe' : `Crash! Fahrzeugzustand: ${Math.ceil(car.health)} %`);
    if (car.health <= 0) car.speed = 0;
  }
  function recover() {
    if (!running || paused || mapOpen || waterEscape || respawning || recoveryCooldown > 0) return;
    const car = driving || cars.find(c => c.health < 100 && c.mesh.position.distanceTo(person.position) < 7);
    if (!car) return toast('Pannenhilfe: Geh zu einem beschädigten Auto.');
    if (law.heat) return toast('Während einer Fahndung kommt keine Pannenhilfe. Erst die Polizei abschütteln!');
    if (Math.abs(car.speed) > 1 || car.airborne) return toast('Halte für die Pannenhilfe zuerst an.');
    const freeZ = [-48, -60, -72, -84].find(z => allCars.every(other => other === car || Math.hypot(other.mesh.position.x, other.mesh.position.z - z) > 6));
    if (freeZ === undefined) return toast('Die Werkstatt-Zufahrt ist belegt. Erst Platz machen.');
    car.mesh.position.set(0, .18, freeZ); car.mesh.rotation.set(0, 0, 0);
    Object.assign(car, { health: 100, speed: 0, yaw: 0, elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null, submerged: false });
    resetAir(car); repairVehicleVisual(car); car.exploded = false; car.wreckTimer = 0;
    swimming = false; person.rotation.x = 0;
    if (driving) yaw = 0;
    else { person.position.set(4, .18, freeZ); Object.assign(walker, { elevation: 0, vy: 0, airborne: false }); }
    recoveryCooldown = 10;
    toast('Pannenhilfe: Auto in der blauen Werkstatt repariert.');
  }
  function pause(value) {
    paused = value; keys.clear(); mouseForward = false; joystick.reset(); sound.stop();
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
        const floor = terrainHeight(x, z, obstacles), point = { x, y: .18 + floor, z };
        if (!blocked(x, z, .32, obstacles, point.y, 1.72) && allCars.every(other => !touchesCar(other, point, .32))) {
          person.position.set(x, point.y, z); Object.assign(walker, { elevation: floor, vy: 0, airborne: false }); person.visible = true; yaw = driving.yaw;
          driving.speed = 0; driving = null; toast('Zu Fuß unterwegs. Mit E steigst du wieder ein.'); return;
        }
      }
      toast('Hier ist es zu eng zum Aussteigen.');
    } else {
      const car = cars.find(c => c.mesh.position.distanceTo(person.position) < 5);
      if (!car) return toast('Geh näher an ein Auto heran und drücke E.');
      if (Math.abs(car.speed) > 3) return toast('Das Auto ist zu schnell zum Einsteigen. Warte, bis es anhält.');
      if (car.submerged) return toast('Das Auto liegt unter Wasser. Schwimme erst ans Ufer.');
      if (car.health <= 0) return toast('Dieses Auto hat einen Totalschaden. F: Pannenhilfe');
      swimming = false; person.rotation.x = 0;
      if (car.hasDriver) {
        const mesh = civilianTemplate.clone(); mesh.position.copy(car.mesh.position); mesh.position.x += 3; scene.add(mesh);
        pedestrians.push({ mesh, route: [[mesh.position.x, mesh.position.z + 24], [mesh.position.x, mesh.position.z - 24]], index: 0, speed: 2.5, down: 0, health: 100, phase: 0, walker: { position: mesh.position, elevation: 0, vy: 0 } });
        car.hasDriver = false; crime('Fahrer aus dem Auto geworfen');
      }
      driving = car; car.traffic = null; yaw = car.yaw; person.visible = false;
      toast('W/S: Gas · A/D: Lenken · Shift: Driften · Leertaste: Bremse');
    }
  }
  function reset() {
    if (!running || paused || mapOpen || waterEscape || respawning) return;
    swimming = false; person.rotation.x = 0;
    const target = driving ? driving.mesh.position : person.position;
    const spawn = driving ? [[-4,18],[-4,30],[4,30],[-4,42]].find(([x,z]) => allCars.every(other => other === driving || Math.hypot(other.mesh.position.x-x, other.mesh.position.z-z)>6)) : [1,12];
    if (!spawn) return toast('Der Startbereich ist belegt. Bitte zuerst Platz machen.');
    target.set(spawn[0], .18, spawn[1]);
    if (driving) {
      Object.assign(driving, { speed: 0, yaw: 0, elevation: 0, airborne: false, verticalSpeed: 0, pitch: 0, lastRamp: null });
      driving.mesh.rotation.set(0, 0, 0); resetAir(driving);
    }
    Object.assign(walker, { elevation: 0, vy: 0, airborne: false });
    yaw = 0; toast('Wieder sicher auf der Straße.');
  }
  const keyName = key => ({ ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd' })[key] || key.toLowerCase();
  window.addEventListener('keydown', event => {
    if (!running) return;
    sound.unlock();
    const key = keyName(event.key);
    if (shopOpen) return;
    if (key === 'q') { aiming = !aiming; return; }
    if (key === 'j' && !event.repeat) { attack(); return; }
    if ((key === '1' || key === '2') && !event.repeat) { const type = key === '1' ? 'pistol' : 'carbine'; if (inventory.owned[type]) { inventory.equipped = type; saveInventory(); } return; }
    if (key === 'p') { event.preventDefault(); capture(); return; }
    if (key === 'w' && !event.repeat) { sprint = performance.now() - lastForwardTap < 300; lastForwardTap = performance.now(); }
    if (key === ' ' && !event.repeat && !driving && !swimming && !paused && !mapOpen && !waterEscape) jumpWalker(walker);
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
  window.addEventListener('keyup', e => { const key = keyName(e.key); keys.delete(key); if (key === 'w') sprint = false; });
  function capture() { if (running) { saveScreenshot(renderer, scene, camera, driving ? driving.mesh.position : person.position); } }
  $('#shot-button').onclick = capture;
  function attack() {
    if (!running || paused || mapOpen || respawning || waterEscape || driving || swimming || punchTime > 0) return;
    sound.unlock();
    const type = inventory.equipped;
    if (type && inventory.owned[type]) {
      if ((inventory.ammo[type] || 0) <= 0) return;
      inventory.ammo[type]--; punchTime = WEAPONS[type].cooldown; sound.effect('shot'); saveInventory();
      const origin = new THREE.Vector3(person.position.x, person.position.y + 1.25, person.position.z), direction = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const shot = shootRay(origin, direction, [...pedestrians, ...officers.officers], { query: (x, z, r) => [...obstacles.query(x, z, r), ...allCars.filter(c => !c.submerged).map(carCollider)] }); effects.tracer(origin, shot.point);
      if (shot.hit) { shot.hit.health -= WEAPONS[type].damage; if (shot.hit.health <= 0) shot.hit.down = 60; crime('Person beschossen', 2); }
      return;
    }
    sound.effect('punch'); punchTime = .3;
    for (const target of [...pedestrians, ...officers.officers]) {
      if (!target.mesh.visible || target.down > 0) continue;
      const p = target.mesh.position, dx = p.x - person.position.x, dz = p.z - person.position.z;
      if (Math.hypot(dx, dz) < 1.9 && dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0) { target.health = (target.health || 100) - 25; if (target.health <= 0) target.down = 60; crime('Person angegriffen', 2); break; }
    }
  }
  $('#touch-attack').onclick = attack;
  $('#touch-aim').onclick = () => { aiming = !aiming; };
  $('#weapon-switch').onclick = () => { const owned = Object.keys(WEAPONS).filter(type => inventory.owned[type]); if (owned.length) { inventory.equipped = owned[(owned.indexOf(inventory.equipped) + 1) % owned.length]; saveInventory(); } };
  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !running || paused || mapOpen || waterEscape || respawning) return;
    e.preventDefault(); sound.unlock(); if (driving) mouseForward = true; else attack(); renderer.domElement.setPointerCapture(e.pointerId);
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
    button.onpointerdown = e => { e.preventDefault(); sound.unlock(); if (!paused && !mapOpen && !waterEscape && !respawning) { keys.add(button.dataset.key); if (button.dataset.key === ' ' && !driving && !swimming) jumpWalker(walker); } button.setPointerCapture(e.pointerId); };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => keys.delete(button.dataset.key);
  });
  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  });
  function drawMap(pos, map = $('#minimap').getContext('2d'), large = false) {
    map.setTransform(map.canvas.width / 180, 0, 0, map.canvas.height / 180, 0, 0);
    const scale = 180 / ((large ? LIMIT + 8 : 105) * 2), cx = v => 90 + (v - (large ? 0 : pos.x)) * scale, cz = v => 90 + (v - (large ? 0 : pos.z)) * scale;
    map.fillStyle = '#294956'; map.fillRect(0, 0, 180, 180);
    map.fillStyle = '#25343a'; map.fillRect(cx(-SHORE), cz(-SHORE), SHORE * 2 * scale, SHORE * 2 * scale);
    map.strokeStyle = '#63757d'; map.lineWidth = 11 * scale;
    for (const r of ROADS) {
      map.beginPath(); map.moveTo(cx(r), cz(-SHORE + 4)); map.lineTo(cx(r), cz(SHORE - 4)); map.stroke();
      map.beginPath(); map.moveTo(cx(-SHORE + 4), cz(r)); map.lineTo(cx(SHORE - 4), cz(r)); map.stroke();
    }
    map.lineWidth = 7 * scale; map.strokeStyle = '#9b9e8d'; map.beginPath();
    COAST_POINTS.forEach(([x,z], i) => { if (!i) map.moveTo(cx(x * SHORE / 313), cz(z * SHORE / 313)); else map.lineTo(cx(x * SHORE / 313), cz(z * SHORE / 313)); }); map.closePath(); map.stroke();
    map.fillStyle = '#52745b'; for (const [x,z] of [[-72,-24],[-216,-72],[168,168],[-120,216]]) map.fillRect(cx(x - 15), cz(z - 15), 30 * scale, 30 * scale);
    map.fillStyle = '#b6c1c5'; cars.forEach(c => map.fillRect(cx(c.mesh.position.x) - .8, cz(c.mesh.position.z) - .8, 1.6, 1.6));
    map.fillStyle = '#e4ad55'; RAMPS.forEach(r => map.fillRect(cx(r.x) - 1.8, cz(r.z) - 1.8, 3.6, 3.6));
    let poi = 0;
    for (const [name, point, color] of [['Polizei',POLICE_DESK,'#7ebeff'],['Krankenhaus',HOSPITAL,'#ffb0bd'],['Waffen',GUN_SHOP,'#e1ba7a'],['Autohaus',CAR_SHOP,'#b3d5ab'],['Werkstatt',{x:0,z:-48},'#6bd7e8']]) {
      const x = cx(point.x), z = cz(point.z); map.fillStyle = color; map.beginPath(); map.arc(x,z,large ? 1.3 : 2.5,0,Math.PI*2); map.fill();
      if (large) { map.font = '2.4px sans-serif'; map.textAlign = 'center'; map.fillStyle = '#10212b'; map.fillText(String(++poi), x, z + .8); }
    }
    map.fillStyle = law.heat ? '#ff667b' : '#79a6f6'; police.forEach(c => { map.beginPath(); map.arc(cx(c.mesh.position.x),cz(c.mesh.position.z),large ? 1 : 2,0,Math.PI*2); map.fill(); });
    const goal = quest.stage === 'idle' ? MISSIONS[mission] : questGoal(quest);
    map.fillStyle = '#d9ff70'; map.beginPath(); map.arc(Math.max(5,Math.min(175,cx(goal.x))),Math.max(5,Math.min(175,cz(goal.z))),large ? 2 : 3,0,Math.PI*2); map.fill();
    if (large) { map.font = '3.4px sans-serif'; map.textAlign = 'center'; map.fillStyle = '#dbe6dd'; map.strokeStyle = '#15232c'; map.lineWidth = 1.5; for (const d of DISTRICTS) { map.strokeText(d.name.toUpperCase(),cx(d.x),cz(d.z)); map.fillText(d.name.toUpperCase(),cx(d.x),cz(d.z)); } }
    map.save(); map.translate(cx(pos.x),cz(pos.z)); map.rotate(-yaw); map.fillStyle = '#fff'; map.beginPath(); map.moveTo(0,4); map.lineTo(-2.8,-3); map.lineTo(2.8,-3); map.closePath(); map.fill(); map.restore();
  }
  let lastHud = 0;
  function animate(now) {
    if (!running) return;
    frame = requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, .08); last = now;
    if (paused || mapOpen || shopOpen) return;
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
    props.update(dt); effects.update(dt); traffic.updateSignals(simTime); punchTime = Math.max(0, punchTime - dt);
    for (const car of allCars) {
      car.hitCooldown = Math.max(0, car.hitCooldown - dt);
      if (car.submerged) car.mesh.position.y = Math.max(-3.2, car.mesh.position.y - dt * .7);
      car.smoke.visible = car.health < 40 && !car.submerged;
      car.smoke.children.forEach((puff, i) => {
        const t = (simTime * .6 + i / 4) % 1;
        puff.position.set(Math.sin(simTime + i) * t, 1.3 + t * 4, 1.3); puff.scale.setScalar(.3 + t * 1.8);
      });
      car.body.scale.z = 4.6 * (.83 + .17 * car.health / 100);
      car.cabin.scale.y = .72 * (.9 + .1 * car.health / 100);
      if (car.highDetail) car.highDetail.scale.z = car.detailBaseScale.z * (.9 + .1 * car.health / 100);
      if (car.health <= 0 && !car.submerged && !car.exploded) {
        car.wreckTimer = (car.wreckTimer || 0) + dt;
        if (car.wreckTimer >= 8) {
          car.exploded = true; effects.explode(car.mesh.position); sound.effect('explosion'); car.body.material.color.set('#20272a');
          car.highDetail?.traverse(o => { if (o.isMesh && o.material?.color) o.material.color.multiplyScalar(.2); });
          const player = driving ? driving.mesh.position : person.position;
          const distance = player.distanceTo(car.mesh.position); if (distance < 12) hurt(vitals, 160 * (1 - distance / 12));
          for (const other of allCars) if (other !== car) { const d = other.mesh.position.distanceTo(car.mesh.position); if (d < 12) damageVehicle(other, 30 * (1 - d / 12)); }
          for (const npc of [...pedestrians, ...officers.officers]) if (npc.mesh.visible && npc.mesh.position.distanceTo(car.mesh.position) < 9) { npc.health = 0; npc.down = 60; }
        }
      }
      if (car.traffic && car !== driving) traffic.updateCar(car, dt, simTime, driving ? driving.mesh.position : person.position, allCars, obstacles);
      for (const wheel of car.wheels) {
        wheel.axle.rotation.y = wheel.front ? car.steer || 0 : 0; wheel.wheel.rotation.x += car.speed * dt / .42; wheel.rim.rotation.x += car.speed * dt / .42;
      }
    }
    const throttle = stick.active ? -stick.y : Number(keys.has('w') || mouseForward) - Number(keys.has('s'));
    const turn = stick.active ? -stick.x : Number(keys.has('a')) - Number(keys.has('d'));
    if (stick.started) { stickHeading = cameraHeading; stick.started = false; }
    const target = driving ? driving.mesh.position : person.position;
    if (driving) {
      const previousSpeed = driving.speed;
      driveVehicle(driving, throttle, turn, keys.has(' '), dt, keys.has('shift'));
      const pitchTarget = THREE.MathUtils.clamp(-(driving.speed - previousSpeed) / Math.max(dt, .001) * .004, -.075, .1);
      driving.suspensionPitch += (pitchTarget - driving.suspensionPitch) * (1 - Math.exp(-7 * dt));
      yaw = driving.yaw; driving.mesh.rotation.set(0, yaw, 0);
      const velocity = driving.speed, travelYaw = yaw - (driving.slip || 0);
      const dx = (driving.airborne ? driving.flightX || 0 : Math.sin(travelYaw) * velocity) * dt;
      const dz = (driving.airborne ? driving.flightZ || 0 : Math.cos(travelYaw) * velocity) * dt;
      props.strike(driving, dx, dz);
      const hit = moveVehicle(driving, dx, dz, obstacles, allCars);
      if (hit) { if (!driving.wasBlocked) impact(driving, Math.abs(velocity)); driving.speed *= .25; if (driving.airborne) { driving.flightX *= -.15; driving.flightZ *= -.15; } }
      driving.wasBlocked = hit;
      driving.groundSurface = terrainHeight(target.x, target.z, obstacles);
      const landing = updateJump(driving, dt, { pitch: Number(keys.has('w')) - Number(keys.has('s')), roll: turn });
      if (!driving.airborne && !driving.overturned) driving.pivot.rotation.x += driving.suspensionPitch;
      if (landing > 0) {
        const result = driving.landingThisStep;
        if (!result.wheels) { hurt(vitals, Math.max(0, result.damage * .25)); sound.effect('crash'); toast('Harte Landung. R: Auto aufrichten.'); }
        else {
          const reward = result.distance > 18 ? 100 + (result.flips + result.rolls) * 150 : 0;
          if (reward) { money += reward; saveProgress(); updateMission(); }
          toast(`Saubere Reifenlandung · kein Schaden${reward ? ` · + $${reward}` : ''}`);
        }
      }
      if (inWater(target.x, target.z) && driving.elevation < .8) {
        beginWaterEscape(driving); renderer.render(scene, camera); return;
      }
      // No automatic wanted level for speeding or metal-only crashes.
    } else {
      let amount = throttle;
      if (stick.active && Math.hypot(stick.x, stick.y) > .08) { yaw = stickHeading + Math.atan2(-stick.x, -stick.y); amount = Math.min(1, Math.hypot(stick.x, stick.y)); }
      else yaw += turn * 2.8 * dt;
      person.rotation.y = yaw;
      const moveSpeed = swimming ? 3.8 : stick.active || sprint || keys.has('shift') ? 6.5 : 3.8;
      const dx = Math.sin(yaw) * amount * moveSpeed * dt, dz = Math.cos(yaw) * amount * moveSpeed * dt;
      if (swimming) { slide(target, dx, dz, .32, obstacles); Object.assign(walker, { elevation: 0, vy: 0, airborne: false }); }
      else { const moved = moveWalker(walker, dx, dz, dt, obstacles, allCars); if (moved.impact > 8) hurt(vitals, (moved.impact - 8) * 3); }
      const wasSwimming = swimming; swimming = inWater(target.x, target.z);
      if (wasSwimming && !swimming) { toast('Wieder an Land!'); walker.elevation = 0; }
      person.rotation.x = swimming ? Math.PI / 2 : 0;
      if (swimming) target.y = -.7 + Math.sin(simTime * 4) * .1;
      walkTime += dt * (Math.abs(amount) > .1 ? moveSpeed / 3.8 : 1);
      animateCharacter(person, { time: walkTime, moving: Math.abs(amount) > .1, swimming, airborne: walker.airborne, aiming: !!inventory.equipped });
      if (punchTime > 0) { person.children[4].rotation.x = -1.6; person.children[4].children[1].rotation.x = -.3; }
      stepSound -= dt; if (Math.abs(amount) > .1 && !walker.airborne && stepSound <= 0) { sound.effect(swimming ? 'water' : 'step'); stepSound = swimming ? .55 : .32; }
    }
    for (const npc of pedestrians) {
      if (npc.down > 0) {
        npc.down -= dt; npc.mesh.rotation.z = Math.PI / 2; npc.mesh.position.y = Math.max(.45, npc.mesh.position.y);
        if (npc.down <= 0) {
          if (npc.mesh.position.distanceTo(target) < 50) npc.down = 1;
          else { npc.mesh.rotation.z = 0; npc.health = 100; npc.mesh.position.set(npc.route[0][0], .18, npc.route[0][1]); npc.walker.elevation = 0; }
        }
        continue;
      }
      const p = npc.mesh.position, goal = npc.route[npc.index];
      const dx = goal[0] - p.x, dz = goal[1] - p.z, distance = Math.hypot(dx, dz);
      const danger = driving && Math.hypot(p.x - target.x, p.z - target.z) < 12 && Math.abs(driving.speed) > 3;
      const step = Math.min(distance, npc.speed * (danger ? 3 : 1) * dt);
      if (distance > .01) { const moved = moveWalker(npc.walker, dx / distance * step, dz / distance * step, dt, obstacles, allCars); npc.mesh.rotation.y = Math.atan2(dx, dz); if (moved.hit) npc.index = (npc.index + 1) % npc.route.length; }
      if (distance < .2) npc.index = (npc.index + 1) % npc.route.length;
      npc.phase += dt * (danger ? 2 : 1); animateCharacter(npc.mesh, { time: npc.phase, moving: distance > .2 });
      if (driving && driving.elevation < 1 && Math.abs(driving.speed) > 3 && touchesCar(driving, p, .4)) {
        npc.health = 0; npc.down = 60; crime('Person angefahren', 2); driving.speed *= .8;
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
      const step = Math.min(distance, (law.heat ? 16 + law.heat * 2 : 8) * dt);
      if (distance > .2 && !cop.officer.out && cop.health > 0) {
        const crowded = allCars.some(other => other !== cop && other.mesh.position.distanceTo(p) < 5.2);
        if (!crowded) { cop.yaw = Math.atan2(dx, dz); cop.mesh.rotation.y = cop.yaw; cop.speed = step / Math.max(dt, .001); moveVehicle(cop, dx / distance * step, dz / distance * step, obstacles, allCars); }
      }
      nearestPolice = Math.min(nearestPolice, Math.hypot(p.x - target.x, p.z - target.z));
      cop.red.visible = !!law.heat && Math.sin(simTime * 16) > 0;
      cop.blue.visible = !!law.heat && !cop.red.visible;
    }
    const nearestOfficer = officers.update(dt, target, law.heat, driving, obstacles, allCars, simTime);
    nearestPolice = Math.min(nearestPolice, nearestOfficer);
    sound.update(driving ? driving.speed : null, law.heat, nearestPolice, simTime, true);
    updateVitals(vitals, dt, swimming);
    if (vitals.health <= 0) { beginRespawn('hospital'); renderer.render(scene, camera); return; }
    const hadHeat = law.heat;
    if (updateLaw(law, dt, nearestPolice, driving?.speed || 0, (!!driving?.airborne || swimming), nearestOfficer, driving ? 2.9 : 1.7) === 'busted') {
      beginRespawn('police'); renderer.render(scene, camera); return;
    } else if (hadHeat && !law.heat) toast('✓ Entkommen! Die Fahndung wurde aufgehoben.');
    const speedFraction = Math.min(1, Math.abs(driving?.speed || 0) / 36);
    const turnDelta = Math.atan2(Math.sin(yaw - cameraHeading), Math.cos(yaw - cameraHeading));
    cameraHeading += turnDelta * (1 - Math.exp(-6 * dt));
    const followDistance = driving ? 8.5 + speedFraction * 1.8 : aiming && inventory.equipped ? 2.8 : 5;
    cameraAnchor.set(target.x, target.y + 1.35, target.z);
    desired.set(target.x - Math.sin(cameraHeading) * followDistance, target.y + (driving ? 3.8 + speedFraction * .4 : aiming && inventory.equipped ? 1.7 : 3.1), target.z - Math.cos(cameraHeading) * followDistance);
    clipCamera(cameraAnchor, desired, buildings);
    camera.position.lerp(desired, 1 - Math.exp(-6 * dt));
    clipCamera(cameraAnchor, camera.position, buildings);
    if (settings.motion && !matchMedia('(prefers-reduced-motion:reduce)').matches) camera.position.y += Math.sin(now * .07) * cameraShake;
    cameraShake *= Math.exp(-10 * dt);
    const fov = 58 + (settings.motion ? speedFraction * 6 : 0);
    if (Math.abs(camera.fov - fov) > .01) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-3 * dt)); camera.updateProjectionMatrix(); }
    look.set(target.x + Math.sin(yaw) * (driving ? 3 : aiming ? 20 : 1.2), 1.35 + target.y, target.z + Math.cos(yaw) * (driving ? 3 : aiming ? 20 : 1.2)); camera.lookAt(look);
    visuals.updateLighting(target);
    playerWeapon.visible = !!inventory.equipped && !driving && !swimming;
    for (const type of Object.keys(gunModels)) gunModels[type].visible = type === inventory.equipped;
    $('#reticle').hidden = !aiming || !inventory.equipped || !!driving;
    for (const car of [...cars, ...police]) {
      const p = car.mesh.position;
      car.contact.visible = !car.submerged && !inWater(p.x, p.z);
      const onSidewalk = Math.min(...ROADS.map(r => Math.abs(r - p.x))) > 7 && Math.min(...ROADS.map(r => Math.abs(r - p.z))) > 7;
      car.contact.position.set(p.x, onSidewalk ? .34 : .165, p.z); car.contact.rotation.z = car.yaw;
      car.contact.material.opacity = .7 / (1 + car.elevation);
    }
    personContact.visible = person.visible && !swimming;
    const onSidewalk = Math.min(...ROADS.map(r => Math.abs(r - person.position.x))) > 7 && Math.min(...ROADS.map(r => Math.abs(r - person.position.z))) > 7;
    personContact.position.set(person.position.x, onSidewalk ? .34 : .165, person.position.z);
    waterRings.visible = swimming;
    waterRings.position.set(target.x, -.94, target.z);
    waterRings.children.forEach((ripple, i) => {
      const phase = (simTime * .6 + i / 3) % 1;
      ripple.scale.setScalar(.6 + phase * 2); ripple.material.opacity = (1 - phase) * .4;
    });
    sea.material.color.setHSL(.54, .25, .24 + Math.sin(simTime * .35) * .01);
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
      $('#mode').textContent = driving ? driving.health <= 0 ? 'TOTALSCHADEN' : driving.overturned ? 'UMGEKIPPT' : driving.airborne ? 'SPRUNG!' : driving.drifting ? 'DRIFT' : 'AM STEUER' : swimming ? 'SCHWIMMEN' : walker.airborne ? 'SPRINGEN' : 'ZU FUSS';
      $('#weapon-panel').hidden = !inventory.equipped;
      $('#touch-aim').hidden = !inventory.equipped || !!driving;
      $('#weapon-name').textContent = inventory.equipped ? WEAPONS[inventory.equipped].name : '';
      $('#weapon-ammo').textContent = inventory.ammo[inventory.equipped] || 0;
      $('#car-name').textContent = driving ? driving.health <= 0 && !driving.exploded ? `Brand: ${Math.max(0, 8 - (driving.wreckTimer || 0)).toFixed(1)} s – aussteigen!` : driving.carName : '';
      $('#stunt-panel').hidden = !driving?.airborne;
      $('#stunt-rotation').textContent = driving ? `${Math.floor((driving.airPitchTravel || 0) / (Math.PI * 2))} SALTOS · ${Math.floor((driving.airRollTravel || 0) / (Math.PI * 2))} ROLLEN` : '';
      $('#stunt-height').textContent = `${(driving?.elevation || 0).toFixed(1)} m`;
      $('#arrest-panel').hidden = law.capture <= .1;
      $('#arrest-progress').value = law.capture / ARREST_SECONDS;
      $('#arrest-time').textContent = `${Math.max(0, ARREST_SECONDS - law.capture).toFixed(1)} s`;
      $('#player-health').textContent = `${Math.ceil(vitals.health)} %`;
      $('#oxygen-line').hidden = !swimming;
      $('#player-oxygen').textContent = `${Math.ceil(vitals.oxygen)} %`;
      $('#wanted-stars').textContent = '★'.repeat(law.heat) + '☆'.repeat(3 - law.heat);
      $('#wanted-text').textContent = law.capture > .2 ? `FESTNAHME ${Math.min(100, Math.round(law.capture / ARREST_SECONDS * 100))} % — WEG HIER!` : law.heat ? nearestPolice > ESCAPE_DISTANCE ? 'VERSTECKT BLEIBEN …' : 'POLIZEI VERFOLGT DICH' : 'KEINE FAHNDUNG';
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
      running = true; settings = loadSettings(); visuals.applySettings(); visuals.loadPhotographs(); sound.setVolume(settings.volume ?? .45); sound.unlock();
      $('#game').classList.toggle('minimal-hud', !settings.help);
      if (!detailedRequested && settings.quality !== 'low') { detailedRequested = true; upgradeDetailedCars(settings.quality === 'balanced' ? cars.slice(0, 1) : cars, renderer.domElement); }
      pause(false); last = performance.now();
      const p = driving ? driving.mesh.position : person.position;
      cameraHeading = yaw;
      camera.position.set(p.x - Math.sin(yaw) * 6, p.y + 3.8, p.z - Math.cos(yaw) * 6);
      visuals.updateLighting(p);
      toast('Willkommen in City Theft! I: Polizeiauftrag · M: Stadtkarte · E: Auto', 6);
      if (waterEscape) { $('#water-overlay').hidden = false; $('#glass-input').focus(); }
      frame = requestAnimationFrame(animate);
    },
    stop() { running = false; sound.stop(); joystick.reset(); keys.clear(); mouseForward = false; cancelAnimationFrame(frame); $('#toast').classList.remove('visible'); },
  };
}
