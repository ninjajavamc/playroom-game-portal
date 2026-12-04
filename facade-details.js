import * as THREE from './vendor/three.module.js';
// Bounded near-camera detail, not six extra meshes for every window in the city.
export function createFacadeDetails(scene,matrices){
  const cells=new Map();
  for(const matrix of matrices){const e=matrix.elements,w={x:e[12],y:e[13],z:e[14],w:e[0],h:e[5],d:e[10]},key=`${Math.floor(w.x/32)},${Math.floor(w.z/32)}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(w);}
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#899393',roughness:.5,metalness:.45}),200*5);mesh.name='near-window-frames';mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);
  const dummy=new THREE.Object3D(),last=new THREE.Vector3(Infinity,Infinity,Infinity);let lastQuality='';
  return {update(eye,quality){
    mesh.visible=quality!=='low';if(!mesh.visible)return;
    if(lastQuality===quality&&last.distanceToSquared(eye)<8*8)return;last.copy(eye);lastQuality=quality;
    const candidates=[];
    for(let x=Math.floor((eye.x-55)/32);x<=Math.floor((eye.x+55)/32);x++)for(let z=Math.floor((eye.z-55)/32);z<=Math.floor((eye.z+55)/32);z++)for(const w of cells.get(`${x},${z}`)||[]){const distance=(w.x-eye.x)**2+(w.z-eye.z)**2+(w.y-eye.y)**2;if(distance<55*55)candidates.push({...w,distance});}
    candidates.sort((a,b)=>a.distance-b.distance);let count=0;
    const box=(x,y,z,w,h,d)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);};
    for(const p of candidates.slice(0,quality==='high'?200:90)){
      const side=p.d>p.w,width=side?p.d:p.w,depth=.11,thickness=.045;
      for(const sign of [-1,1]){
        box(p.x+(side?0:sign*(width/2+.02)),p.y,p.z+(side?sign*(width/2+.02):0),side?depth:thickness,p.h+.1,side?thickness:depth);
        box(p.x,p.y+sign*(p.h/2+.025),p.z,side?depth:width+.12,thickness,side?width+.12:depth);
      }
      box(p.x,p.y,p.z,side?depth:.035,p.h,side?.035:depth);
    }
    mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
  }};
}
