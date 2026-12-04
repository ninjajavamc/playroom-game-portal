import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { charVehicle, restoreBurntMaterials } from './wreck.js?v=meadow-6';

// Car Concept, Eric Chadwick / DGG, CC-BY-4.0. See credits.html.
const modelPromises = new Map();
const paintMaps=new Map();
function kitPaint(model,key,color){
  const cacheKey=key+color;if(paintMaps.has(cacheKey))return paintMaps.get(cacheKey);
  const body=model.getObjectByName('body');if(!body?.geometry?.attributes.uv)return null;
  const g=body.geometry,areas=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<(g.index?.count||g.attributes.position.count);i+=3){const ids=[0,1,2].map(n=>g.index?g.index.getX(i+n):i+n),u=ids.reduce((sum,n)=>sum+g.attributes.uv.getX(n),0)/3,v=ids.reduce((sum,n)=>sum+g.attributes.uv.getY(n),0)/3,tile=`${Math.min(7,Math.floor(u*8))},${Math.min(7,Math.floor(v*8))}`;a.fromBufferAttribute(g.attributes.position,ids[0]);b.fromBufferAttribute(g.attributes.position,ids[1]);c.fromBufferAttribute(g.attributes.position,ids[2]);const area=b.sub(a).cross(c.sub(a)).length();areas.set(tile,(areas.get(tile)||0)+area);}
  const tile=[...areas].sort((a,b)=>b[1]-a[1])[0][0].split(',').map(Number),canvas=document.createElement('canvas'),image=body.material.map.image;canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(tile[0]*canvas.width/8,tile[1]*canvas.height/8,canvas.width/8,canvas.height/8);
  const map=new THREE.CanvasTexture(canvas);map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;paintMaps.set(cacheKey,map);return map;
}
function vehicleAsset(car,quality){if(car.type==='ramp')return 'ramp';if((car.type==='sport'&&quality==='high')||(car.playerOwned&&['sedan','sport','compact'].includes(car.type)))return 'concept';return {sedan:'sedan',compact:'hatchback-sports',sport:'sedan-sports',van:'van',suv:'suv'}[car.type]||'sedan';}
export function dentVehicle(car, force) {
  const part = car.highDetail?.getObjectByName(car.speed < 0 ? 'BodyRearPanelsColor1' : 'BodyHood') || car.highDetail?.getObjectByName('body') || car.body;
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
export async function upgradeDetailedCars(cars, canvas, quality='balanced') {
  canvas.dataset.detailedCar='loading';
  try {
    await Promise.all(cars.filter(c=>!c.highDetail&&!c.removed).map(async car=>{
      const key=vehicleAsset(car,quality);
      if(!modelPromises.has(key))modelPromises.set(key,new GLTFLoader().loadAsync(new URL(key==='concept'?'./assets/car-concept/CarConcept.glb':key==='ramp'?'./assets/sketchfab/ramp-car.glb':`./assets/vehicle-kit/${key}.glb`,import.meta.url).href));
      const gltf=await modelPromises.get(key);
      const model = gltf.scene.clone(true),paint=key==='concept'?null:kitPaint(gltf.scene,key,car.originalPaint);
      model.traverse(object => {
        if (/emblem|license.?plate/i.test(object.name)) object.visible = false;
        if (!object.isMesh) return;
        object.castShadow = true; object.receiveShadow = true;
        object.material = object.material.clone();
        if(key!=='concept'&&key!=='ramp'){if(paint)object.material.map=paint;object.material.roughness=/wheel/i.test(object.name)?.85:.34;object.material.metalness=/wheel/i.test(object.name)?.04:.22;object.material.envMapIntensity=.9;}
        if (object.material.transmission) { object.material.transmission = 0; object.material.transparent = true; object.material.opacity = .42; object.material.depthWrite = false; }
        if (/paint 1/i.test(object.material.name)) object.material.color.setHex(car.originalPaint);
        if (object.material.color) object.material.userData.cityBaseColor = object.material.color.getHex();
      });
      model.updateMatrixWorld(true);
      const front = model.getObjectByName('WheelFrontL')||model.getObjectByName('wheel-front-left'), rear = model.getObjectByName('WheelRearL')||model.getObjectByName('wheel-back-left');
      if (front && rear && new THREE.Box3().setFromObject(front).getCenter(new THREE.Vector3()).z < new THREE.Box3().setFromObject(rear).getCenter(new THREE.Vector3()).z) model.rotation.y = Math.PI;
      model.updateMatrixWorld(true);
      const initial = new THREE.Box3().setFromObject(model), size = initial.getSize(new THREE.Vector3());
      model.scale.setScalar(4.6 / Math.max(size.x, size.z)); model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model), center = bounds.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -.82 - bounds.min.y, -center.z);
      car.visualTop = bounds.max.y - bounds.min.y + .03;
      car.colliderHeight = car.visualTop;
      for (const child of car.pivot.children) if (child !== car.smoke) child.visible = false;
      car.pivot.add(model); car.highDetail = model; car.detailBaseScale = model.scale.clone();car.mesh.userData.vehicleModel=key;
      car.detailWheels=[];
      model.updateWorldMatrix(true,true);
      model.traverse(o=>{if(/^wheel-(front|back)-(left|right)$/.test(o.name)){const box=new THREE.Box3().setFromObject(o);car.detailWheels.push({mesh:o,front:/front/.test(o.name),baseY:o.rotation.y,radius:Math.max(.25,(box.max.y-box.min.y)/2)});}});
      if(car.lightbar){const stripe=car.mesh.getObjectByName('fallback-police-stripe');if(stripe)stripe.visible=false;car.lightbar.position.y=car.visualTop+.065;car.red.position.y=car.blue.position.y=car.visualTop+.23;}
      if(car.exploded)charVehicle(car);
    }));
    canvas.dataset.detailedCar = 'ready';
  } catch (error) { modelPromises.clear(); console.warn('Detailliertes Fahrzeug nicht verfügbar; lokale Ersatzmodelle bleiben aktiv.', error); canvas.dataset.detailedCar = 'fallback'; }
}
