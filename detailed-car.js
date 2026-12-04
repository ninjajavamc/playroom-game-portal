import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { charVehicle, restoreBurntMaterials } from './wreck.js?v=meadow-6';

// Car Concept, Eric Chadwick / DGG, CC-BY-4.0. See credits.html.
let modelPromise = null;
export function dentVehicle(car, force) {
  const part = car.highDetail?.getObjectByName(car.speed < 0 ? 'BodyRearPanelsColor1' : 'BodyHood') || car.body;
  if (!part?.geometry?.attributes.position) return;
  if (!part.userData.ownDentGeometry) { part._cityOriginalGeometry = part.geometry; part.geometry = part.geometry.clone(); part.userData.ownDentGeometry = true; }
  const positions = part.geometry.attributes.position;
  part.geometry.computeBoundingBox(); const box = part.geometry.boundingBox, span = Math.max(.01, box.max.z - box.min.z);
  const depth = Math.min(.18, force * .004);
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i), weight = .3 + .7 * Math.max(0, (z - box.min.z) / span);
    positions.setY(i, positions.getY(i) - depth * weight); positions.setX(i, positions.getX(i) + Math.sin(z * 17) * depth * .08);
  }
  positions.needsUpdate = true; part.geometry.computeVertexNormals(); part.geometry.computeBoundingSphere();
}
export function repairVehicleVisual(car) {
  car.blastApplied = false; restoreBurntMaterials(car);
  const parts = [car.body]; car.highDetail?.traverse(o => { if (o.isMesh) parts.push(o); });
  for (const part of parts) {
    if (part._cityOriginalGeometry) { part.geometry.dispose(); part.geometry = part._cityOriginalGeometry; part._cityOriginalGeometry = null; part.userData.ownDentGeometry = false; }
    if (Number.isInteger(part.material?.userData.cityBaseColor)) part.material.color.setHex(part.material.userData.cityBaseColor);
  }
  if (Number.isInteger(car.originalPaint)) car.body.material.color.setHex(car.originalPaint);
}
export async function upgradeDetailedCars(cars, canvas) {
  try {
    modelPromise ||= new GLTFLoader().loadAsync(new URL('./assets/car-concept/CarConcept.glb', import.meta.url).href);
    const gltf = await modelPromise;
    for (const car of cars.filter((c, i) => !c.highDetail && !c.removed && (i === 0 || c.type === 'sport'))) {
      const model = gltf.scene.clone(true);
      model.traverse(object => {
        if (/emblem|license.?plate/i.test(object.name)) object.visible = false;
        if (!object.isMesh) return;
        object.castShadow = true; object.receiveShadow = true;
        object.material = object.material.clone();
        if (object.material.transmission) { object.material.transmission = 0; object.material.transparent = true; object.material.opacity = .42; object.material.depthWrite = false; }
        if (/paint 1/i.test(object.material.name)) object.material.color.setHex(car.originalPaint);
        if (object.material.color) object.material.userData.cityBaseColor = object.material.color.getHex();
      });
      model.updateMatrixWorld(true);
      const front = model.getObjectByName('WheelFrontL'), rear = model.getObjectByName('WheelRearL');
      if (front && rear && new THREE.Box3().setFromObject(front).getCenter(new THREE.Vector3()).z < new THREE.Box3().setFromObject(rear).getCenter(new THREE.Vector3()).z) model.rotation.y = Math.PI;
      model.updateMatrixWorld(true);
      const initial = new THREE.Box3().setFromObject(model), size = initial.getSize(new THREE.Vector3());
      model.scale.setScalar(4.6 / Math.max(size.x, size.z)); model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model), center = bounds.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -.82 - bounds.min.y, -center.z);
      car.visualTop = bounds.max.y - bounds.min.y + .03;
      car.colliderHeight = car.visualTop;
      for (const child of car.pivot.children) if (child !== car.smoke) child.visible = false;
      car.pivot.add(model); car.highDetail = model; car.detailBaseScale = model.scale.clone();
      if(car.exploded)charVehicle(car);
    }
    canvas.dataset.detailedCar = 'ready';
  } catch (error) { modelPromise = null; console.warn('Detailliertes Fahrzeug nicht verfügbar; lokale Ersatzmodelle bleiben aktiv.', error); canvas.dataset.detailedCar = 'fallback'; }
}
