import * as THREE from './vendor/three.module.js';
let ashTexture;
function ash() {
  if(ashTexture)return ashTexture;
  const size=64,data=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){const x=i%size,y=Math.floor(i/size),grain=Math.sin(x*127.1+y*311.7)*43758.5453,value=130+Math.floor((grain-Math.floor(grain))*125);data.set([value,value,value,255],i*4);}
  ashTexture=new THREE.DataTexture(data,size,size);ashTexture.colorSpace=THREE.SRGBColorSpace;ashTexture.wrapS=ashTexture.wrapT=THREE.RepeatWrapping;ashTexture.repeat.set(3,3);ashTexture.needsUpdate=true;return ashTexture;
}
export function charVehicle(car) {
  const materials=new Map();car.charred=true;
  car.mesh.traverse(part=>{
    if(!part.isMesh||part._cityBurnOriginalMaterial)return;
    for(let p=part;p;p=p.parent)if(p===car.smoke)return;
    part._cityBurnOriginalMaterial=part.material;
    const burn=original=>{
      if(!materials.has(original)){
        const material=new THREE.MeshStandardMaterial({color:'#26211d',map:ash(),bumpMap:ash(),bumpScale:.018,roughness:1,metalness:.025,envMapIntensity:.12});
        material.userData.charred=true;materials.set(original,material);
      }
      return materials.get(original);
    };
    part.material=Array.isArray(part.material)?part.material.map(burn):burn(part.material);
  });
}
export function restoreBurntMaterials(car) {
  const dispose=new Set();car.charred=false;
  car.mesh?.traverse(part=>{
    if(!part._cityBurnOriginalMaterial)return;
    for(const material of Array.isArray(part.material)?part.material:[part.material])dispose.add(material);
    part.material=part._cityBurnOriginalMaterial;delete part._cityBurnOriginalMaterial;
  });
  for(const material of dispose)material.dispose();
}
