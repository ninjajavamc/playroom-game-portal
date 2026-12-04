import * as THREE from './vendor/three.module.js';
import { loadSettings } from './settings.js?v=realism-3';
import { loadPhotoAssets } from './photo-assets.js?v=photo-4';

// Procedural fallbacks start immediately; selected local CC0 photographs load afterwards.
function texture(draw, size = 256) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'); draw(ctx, size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
function noise(ctx, size, base, spread, seed = 127) {
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const shade = base + (seed / 4294967296 - .5) * spread;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = shade; image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}
function worldUV(material, scaleX, scaleY = scaleX) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', `
      #include <worldpos_vertex>
      vec4 surfaceWorld = vec4(transformed, 1.0);
      vec3 surfaceNormal = objectNormal;
      #ifdef USE_INSTANCING
        surfaceWorld = instanceMatrix * surfaceWorld;
        surfaceNormal = mat3(instanceMatrix) * surfaceNormal;
      #endif
      surfaceWorld = modelMatrix * surfaceWorld;
      surfaceNormal = normalize(mat3(modelMatrix) * surfaceNormal);
      vec3 n = abs(surfaceNormal);
      vec2 physicalUv = n.y >= n.x && n.y >= n.z ? surfaceWorld.xz : (n.x > n.z ? surfaceWorld.zy : surfaceWorld.xy);
      physicalUv *= vec2(${scaleX.toFixed(5)}, ${scaleY.toFixed(5)});
      #ifdef USE_MAP
        vMapUv = physicalUv;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv = physicalUv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = physicalUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = physicalUv;
      #endif
    `);
  };
  material.customProgramCacheKey = () => `city-surface-${scaleX}-${scaleY}`;
}
function slopingCabin() {
  const shape = new THREE.Shape();
  shape.moveTo(-.45, -.45); shape.lineTo(-.18, .45); shape.lineTo(.27, .45); shape.lineTo(.45, -.45); shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: .9, bevelEnabled: true, bevelSize: .04, bevelThickness: .05, bevelSegments: 3, steps: 1 });
  geometry.rotateY(Math.PI / 2); geometry.center(); return geometry;
}
function sideGlass() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.03, -.25); shape.lineTo(-.43, .25); shape.lineTo(.6, .25); shape.lineTo(1.03, -.25); shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape); geometry.rotateY(Math.PI / 2); return geometry;
}

export function setupRealism(renderer, scene) {
  const mobile = matchMedia('(pointer:coarse)').matches;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sky = texture((ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#4b78a0'); gradient.addColorStop(.38, '#aac6d6');
    gradient.addColorStop(.51, '#d7d9cc'); gradient.addColorStop(.59, '#929b91'); gradient.addColorStop(1, '#464c46');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 13; i++) {
      const x = (i * 197 + 70) % size, y = 35 + (i * 31) % (size * .3);
      const cloud = ctx.createRadialGradient(x, y, 0, x, y, size * .14);
      cloud.addColorStop(0, '#ffffff35'); cloud.addColorStop(1, '#ffffff00');
      ctx.fillStyle = cloud; ctx.fillRect(0, 0, size, size);
    }
  }, 512);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky; scene.fog = new THREE.Fog('#b9c9ce', 110, 430);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let environment = pmrem.fromEquirectangular(sky); scene.environment = environment.texture;
  scene.environmentIntensity = .65; pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#d9e8f2', '#8b8873', 1.3));
  const sun = new THREE.DirectionalLight('#fff0d6', 3.4);
  sun.castShadow = !mobile; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 320 });
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .055; sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const asphalt = texture((ctx, size) => {
    noise(ctx, size, 149, 48);
    ctx.strokeStyle = '#30302e3a'; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(31, 40); ctx.lineTo(26, 77); ctx.lineTo(42, 105); ctx.stroke();
  });
  const paving = texture((ctx, size) => {
    noise(ctx, size, 197, 15);
    ctx.strokeStyle = '#555c5965'; ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * size / 4, 0); ctx.lineTo(i * size / 4, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * size / 4); ctx.lineTo(size, i * size / 4); ctx.stroke();
    }
  });
  const brick = texture((ctx, size) => {
    noise(ctx, size, 183, 15);
    for (let row = 0; row < 16; row++) for (let col = -1; col <= 8; col++) {
      const shade = 144 + ((row * 17 + col * 13 + 19) % 42);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(col * 32 + row % 2 * 16 + 1, row * 16 + 1, 30, 14);
    }
  });
  const roof = texture((ctx, size) => {
    noise(ctx, size, 163, 26);
    ctx.strokeStyle = '#3a302f80'; ctx.lineWidth = 2;
    for (let row = 0; row < 16; row++) {
      ctx.beginPath(); ctx.moveTo(0, row * 16); ctx.lineTo(size, row * 16); ctx.stroke();
      for (let col = -1; col <= 8; col++) ctx.strokeRect(col * 32 + row % 2 * 16, row * 16, 32, 16);
    }
  });
  const grass = texture((ctx, size) => noise(ctx, size, 161, 67, 557));
  const concrete = texture((ctx, size) => noise(ctx, size, 194, 27, 925));
  const wood = texture((ctx, size) => {
    noise(ctx, size, 167, 30, 731);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(40,25,10,${.04 + i % 4 * .025})`; ctx.fillRect(i * 3.7, 0, 1 + i % 3, size); }
  });
  const water = texture((ctx, size) => {
    noise(ctx, size, 160, 12, 999);
    for (let y = 0; y < size; y += 6) {
      ctx.strokeStyle = '#e0e0e050'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 3) ctx.lineTo(x, y + Math.sin(x * .05 + y * .17) * 3);
      ctx.stroke();
    }
  });
  const windowMap = texture((ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#71818c'); gradient.addColorStop(.5, '#263944'); gradient.addColorStop(1, '#82909a');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#c9c1aa35'; ctx.fillRect(15, 15, 45, size - 30); ctx.fillRect(size - 60, 15, 45, size - 30);
    ctx.strokeStyle = '#bbc2c0'; ctx.lineWidth = 10; ctx.strokeRect(4, 4, size - 8, size - 8);
    ctx.fillStyle = '#9babae'; ctx.fillRect(size / 2 - 3, 0, 6, size); ctx.fillRect(0, size * .27, size, 5);
  });
  const cache = new Map();
  let photographs = null, photoPromise = null;
  function applyPhotograph(result) {
    if (!photographs) return;
    const color = result.userData.surfaceColor, kind = result.userData.surfaceKind;
    let key;
    if (kind === 'facade') key = ['#596779', '#4c596b'].includes(color) ? 'concrete' : 'brick';
    else if (['#41464b', '#3e4348'].includes(color)) key = 'asphalt';
    else if (color === '#8e8b8b') key = 'paving';
    else if (color === '#536f56') key = 'grass';
    else if (kind === 'roof') key = 'roof';
    else if (['#a6a0a4', '#545967', '#b4aa91', '#a69b83', '#c5b99d', '#d5c6a7'].includes(color)) key = 'concrete';
    if (!key) return;
    const photo = photographs.materials[key];
    result.map = photo.color; result.normalMap = photo.normal; result.roughnessMap = photo.roughness; result.bumpMap = null;
    result.normalScale.set(.65, .65); result.roughness = 1;
    result.color.set(key === 'grass' ? '#a4c88a' : '#ffffff');
    if (key === 'brick' || key === 'concrete') result.color.lerp(new THREE.Color(color), .08);
    worldUV(result, 1 / photo.metres[0], 1 / photo.metres[1]);
    result.userData.photoAsset = key; result.needsUpdate = true;
  }
  async function loadPhotographs() {
    if (photoPromise) return photoPromise;
    const quality = loadSettings().quality;
    if (quality === 'low') { renderer.domElement.dataset.photoAssets = 'skipped'; return; }
    renderer.domElement.dataset.photoAssets = 'loading';
    photoPromise = (async () => {
      photographs = await loadPhotoAssets(renderer, quality);
      for (const result of cache.values()) applyPhotograph(result);
      const generator = new THREE.PMREMGenerator(renderer), next = generator.fromEquirectangular(photographs.sky);
      generator.dispose(); environment.dispose(); environment = next;
      scene.background?.dispose(); scene.background = photographs.sky; scene.backgroundIntensity = .8;
      scene.environment = environment.texture; scene.environmentIntensity = .75;
      renderer.domElement.dataset.photoAssets = 'ready';
    })().catch(error => {
      renderer.domElement.dataset.photoAssets = 'fallback';
      console.warn('Fotomaterialien konnten nicht geladen werden; Ersatzmaterialien bleiben aktiv.', error);
      photoPromise = null;
    });
    return photoPromise;
  }
  const facades = new Set(['#666d7c', '#807d86', '#596779', '#8d7e7b', '#4c596b', '#737387']);
  function material(color, emissive = false) {
    const key = `${color}-${emissive}`;
    if (cache.has(key)) return cache.get(key);
    if (emissive) { const result = new THREE.MeshBasicMaterial({ color }); cache.set(key, result); return result; }
    let map = concrete, scaleX = .5, scaleY = .5, kind = 'concrete', bump = .035;
    if (facades.has(color)) { map = brick; scaleX = .5; scaleY = 1; kind = 'facade'; }
    else if (['#41464b', '#3e4348'].includes(color)) { map = asphalt; scaleX = scaleY = .5; kind = 'ground'; bump = .012; }
    else if (color === '#8e8b8b') { map = paving; scaleX = scaleY = 1 / 2.4; kind = 'ground'; bump = .025; }
    else if (['#536f56', '#3c604b', '#52765b'].includes(color)) { map = grass; kind = 'grass'; }
    else if (['#655c49', '#635642', '#9b7c58', '#5c5145'].includes(color)) { map = wood; scaleX = 1; scaleY = .25; kind = 'wood'; }
    else if (color === '#936a50') { map = roof; scaleX = scaleY = .8; kind = 'roof'; }
    const result = new THREE.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: bump, roughness: .88, metalness: 0 });
    if (kind === 'facade') result.color.lerp(new THREE.Color('#d7d4ca'), .22);
    if (color === '#35516b') {
      result.map = null; result.bumpMap = water; result.bumpScale = .13; result.roughness = .19; result.metalness = .28; result.envMapIntensity = 1.1; kind = 'water';
    }
    if (['#c49b81', '#303c51', '#262a36', '#777d80', '#a87869', '#789287', '#9385ae', '#c4ae79', '#443c35', '#26343b', '#293035'].includes(color)) { result.map = null; result.bumpMap = null; result.roughness = .8; }
    if (['#89959b', '#a9b0b4', '#b3b8bd', '#9aa5ae'].includes(color)) { result.metalness = .8; result.roughness = .3; result.map = null; result.bumpMap = null; }
    result.userData.surfaceKind = kind; result.userData.surfaceColor = color;
    worldUV(result, scaleX, scaleY); applyPhotograph(result); cache.set(key, result); return result;
  }
  const windowMaterial = new THREE.MeshStandardMaterial({ color: '#b2bdc3', map: windowMap, roughness: .2, metalness: .32, envMapIntensity: .8 });
  windowMaterial.userData.surfaceKind = 'glass';
  const glassMaterial = new THREE.MeshPhysicalMaterial({ color: '#354957', metalness: .12, roughness: .13, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide });
  const capsule = new THREE.CapsuleGeometry(.5, .75, 4, 10); capsule.scale(1, 1 / 1.75, 1);
  const contactMap = texture((ctx, size) => {
    ctx.clearRect(0, 0, size, size);
    const gradient = ctx.createRadialGradient(size / 2, size / 2, size * .12, size / 2, size / 2, size * .5);
    gradient.addColorStop(0, '#0000009c'); gradient.addColorStop(.5, '#00000065'); gradient.addColorStop(1, '#00000000');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
  }, 64);
  function contactShadow(width, length) {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, length), new THREE.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false, opacity: .7, polygonOffset: true, polygonOffsetFactor: -1 }));
    shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; scene.add(shadow); return shadow;
  }
  function prepareScene() {
    scene.traverse(object => {
      if (!object.isMesh || Array.isArray(object.material)) return;
      const m = object.material;
      if (!m.isMeshStandardMaterial && !m.isMeshLambertMaterial) return;
      const kind = m.userData.surfaceKind;
      object.receiveShadow = kind !== 'water' && kind !== 'glass';
      object.castShadow = !['ground', 'water', 'glass', 'grass'].includes(kind);
      if (kind === 'grass' && object.geometry.type === 'SphereGeometry') object.castShadow = true;
    });
  }
  return {
    material, windowMaterial, glassMaterial, capsuleGeometry: capsule, cabinGeometry: slopingCabin(), sideGlassGeometry: sideGlass(),
    paintMaterial: color => new THREE.MeshPhysicalMaterial({ color, roughness: .27, metalness: .3, clearcoat: .9, clearcoatRoughness: .16, envMapIntensity: .9 }),
    contactShadow, prepareScene, loadPhotographs,
    updateLighting(position) {
      const x = Math.round(position.x / 6) * 6, z = Math.round(position.z / 6) * 6;
      sun.position.set(x - 70, 120, z - 55); sun.target.position.set(x, 0, z);
    },
    applySettings() {
      const settings = loadSettings(); renderer.setPixelRatio(Math.min(devicePixelRatio, settings.quality === 'high' ? 1.7 : settings.quality === 'balanced' ? 1.25 : 1));
      const shadows = settings.quality === 'high' || (settings.quality === 'balanced' && !mobile);
      if (renderer.shadowMap.enabled !== shadows) { renderer.shadowMap.enabled = shadows; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
      sun.castShadow = shadows;
    }, mobile,
  };
}

// Keep the chase camera outside nearby solid buildings rather than looking through walls.
export function clipCamera(origin, desired, colliders) {
  let nearest=1;
  const dx=desired.x-origin.x, dy=desired.y-origin.y, dz=desired.z-origin.z;
  const list=colliders.query ? colliders.query((origin.x+desired.x)/2,(origin.z+desired.z)/2,Math.max(Math.abs(dx),Math.abs(dz))/2+.3) : colliders;
  for (const b of list) {
    if (b.enabled===false) continue;
    const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0);
    const ox=(origin.x-b.x)*c-(origin.z-b.z)*s, oz=(origin.x-b.x)*s+(origin.z-b.z)*c;
    const vx=dx*c-dz*s, vz=dx*s+dz*c;
    let start=0,end=nearest;
    for (const [p,delta,low,high] of [[ox,vx,-b.w/2-.25,b.w/2+.25],[oz,vz,-b.d/2-.25,b.d/2+.25],[origin.y,dy,(b.y||0)-.25,(b.y||0)+(b.h??100)+.25]]) {
      if (Math.abs(delta)<.00001) { if (p<low||p>high) { start=2; break; } }
      else { let t1=(low-p)/delta,t2=(high-p)/delta; if(t1>t2)[t1,t2]=[t2,t1]; start=Math.max(start,t1);end=Math.min(end,t2); }
    }
    if (start<=end&&start>=0&&start<=nearest) nearest=Math.max(0,start-.025);
  }
  desired.set(origin.x+dx*nearest,origin.y+dy*nearest,origin.z+dz*nearest);
  return nearest;
}
