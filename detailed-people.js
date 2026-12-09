import * as THREE from './vendor/three.module.js';
let promise;
async function assets(){
  if(promise)return promise;
  promise=(async()=>{
    const base=new URL('./assets/people/',import.meta.url),data=await(await fetch(new URL('head.json',base))).json(),loader=new THREE.TextureLoader();
    const parts=await Promise.all(data.parts.map(async part=>{
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));geometry.setIndex(part.indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
      const map=await loader.loadAsync(new URL(part.color,base).href),normalMap=await loader.loadAsync(new URL(part.normal,base).href);map.colorSpace=THREE.SRGBColorSpace;map.flipY=normalMap.flipY=false;
      return {name:part.name,geometry,material:new THREE.MeshStandardMaterial({map,normalMap,roughness:/Eyes/.test(part.name)?.35:.78,metalness:0,alphaTest:part.alphaTest||0}),skin:/Male/.test(part.name)};
    }));return parts;
  })();return promise;
}
export async function upgradeDetailedHeads(actors,canvas){
  canvas.dataset.faceModel='loading';
  try{
    const parts=await assets(),reference=new THREE.Color('#c49b81');
    for(const actor of actors){
      if(actor.userData.detailedHead||actor.userData.fullBody)continue;
      const root=new THREE.Group();root.name='detailed-face';root.position.y=1.54;
      const skin=new THREE.Color(actor.userData.palette?.skin||'#c49b81'),matched=new THREE.Color('#b78662');
      actor.traverse(part=>{if(part.userData.personPart==='skin'&&part.material?.color)part.material.color.setRGB(skin.r*matched.r/reference.r,skin.g*matched.g/reference.g,skin.b*matched.b/reference.b);});
      for(const part of parts){const material=part.material.clone();if(part.skin){const skin=new THREE.Color(actor.userData.palette?.skin||'#c49b81');material.color.setRGB(skin.r/reference.r,skin.g/reference.g,skin.b/reference.b);}else if(/Eyebrows/.test(part.name))material.color.set(actor.userData.palette?.hair||'#443c35');const mesh=new THREE.Mesh(part.geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);}
      const hairGeometry=new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI*.53),p=hairGeometry.attributes.position;
      for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,Math.max(z>0?.45:-1,p.getY(i))+.025*Math.sin(Math.atan2(z,x)*11));}hairGeometry.computeVertexNormals();
      const hair=new THREE.Mesh(hairGeometry,new THREE.MeshStandardMaterial({color:actor.userData.palette?.hair||'#443c35',roughness:.96}));hair.position.set(0,.145,-.004);hair.scale.set(.098,.11,.096);hair.castShadow=true;root.add(hair);
      actor.add(root);actor.userData.detailedHead=true;actor._detailedFace=root;
    }
    canvas.dataset.faceModel='ready';
  }catch(error){canvas.dataset.faceModel='fallback';promise=null;console.warn('Gesichtsmodell nicht verfügbar; Ersatzfigur bleibt aktiv.',error);}
}
export function updateHeadLOD(actor,viewer){
  if(actor.userData.fullBody){if(actor._detailedFace)actor._detailedFace.visible=false;actor.children[1].visible=false;return;}
  const face=actor._detailedFace;if(!face)return;
  const near=actor.position.distanceToSquared(viewer)<45*45;
  face.visible=near;actor.children[1].visible=!near;
}
