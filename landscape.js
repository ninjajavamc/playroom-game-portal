import * as THREE from './vendor/three.module.js';
import { naturalElevation } from './terrain.js?v=variety-7';
export const JUMP_AREA={x:480,z:-40,width:18,length:1000,start:{x:484,z:-510},landing:{x:480,z:120}};
export function createFoliage(scene) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');
  let seed=9107;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<78;i++){
    const x=18+random()*92,y=18+random()*92,v=155+Math.floor(random()*100);
    ctx.save();ctx.translate(x,y);ctx.rotate(random()*Math.PI);ctx.fillStyle=`rgb(${v},${v},${v})`;ctx.beginPath();ctx.ellipse(0,0,5+random()*8,2+random()*3,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({color:'#557b43',map:texture,alphaTest:.45,side:THREE.DoubleSide,roughness:.96});
  const matrices=[],colors=[],dummy=new THREE.Object3D();
  return {
    tree(x,y,z,rx=2.2,ry=2.5,rz=2.2){
      for(let i=0;i<32;i++){
        const angle=random()*Math.PI*2,height=random()*2-1,radial=Math.sqrt(1-height*height)*Math.sqrt(random());
        dummy.position.set(x+Math.cos(angle)*radial*rx,y+height*ry*.8,z+Math.sin(angle)*radial*rz);
        dummy.rotation.set(random()*Math.PI,random()*Math.PI,random()*Math.PI);dummy.scale.set(1.3+random()*.8,1.3+random()*.8,1);dummy.updateMatrix();matrices.push(dummy.matrix.clone());
        colors.push(new THREE.Color().setHSL(.25+random()*.08,.2+random()*.15,.62+random()*.22));
      }
    },
    finish(){
      const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,matrices.length);mesh.name='leaf-canopies';
      matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i]);});mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
    },
  };
}
export function addMeadows(scene,box,material,colliders,foliage,shore) {
  // Original city stays intact; the new outer land is meadow, not more repeated blocks.
  const edge=397,span=shore*2;
  box(shore-edge,.035,span,(shore+edge)/2,.106,0,'#536f56');
  box(shore-edge,.035,span,-(shore+edge)/2,.106,0,'#536f56');
  box(edge*2,.035,shore-edge,0,.106,(shore+edge)/2,'#536f56');
  box(edge*2,.035,shore-edge,0,.106,-(shore+edge)/2,'#536f56');
  const a=JUMP_AREA;box(a.width,.04,a.length,a.x,.13,a.z,'#3e4348');
  colliders.push({x:a.x,z:a.z,w:a.width,d:a.length,y:.11,h:.04,walkable:true});
  for(let z=-525;z<450;z+=18)box(.18,.01,7,a.x,.155,z,'#d7bc83');
  const terrainGeometry=new THREE.PlaneGeometry(128,650,128,325);terrainGeometry.rotateX(-Math.PI/2);
  const vertices=terrainGeometry.attributes.position;for(let i=0;i<vertices.count;i++){const x=vertices.getX(i)-500,z=vertices.getZ(i);vertices.setXYZ(i,x,.13+naturalElevation(x,z),z);}terrainGeometry.computeVertexNormals();
  const hills=new THREE.Mesh(terrainGeometry,material('#536f56'));hills.name='rolling-meadow';hills.receiveShadow=true;scene.add(hills);
  for(let i=0;i<80;i++){
    const east=i%4===0,x=east?553+(i*17%27):-440-(i*29%132),z=-535+(i*137%1070);
    if(!east&&Math.abs(x+500)<16&&Math.abs(z)<310)continue;
    if(Math.min(...Array.from({length:17},(_,j)=>Math.abs(z-(j-8)*48)))<11)continue;
    const h=3.8+(i%4)*.3,ground=naturalElevation(x,z);box(.5,h,.5,x,.13+ground+h/2,z,'#635642');foliage.tree(x,h+1.3+ground,z,2.4,2.8,2.3);
  }
  const foamPositions=[];
  for(let side=0;side<4;side++)for(let t=-shore;t<shore;t+=8){
    const outer=shore+1.5+Math.sin(t*.09)*.8,inner=shore+.05;
    const point=(along,across)=>side<2?[across*(side?1:-1),-.949,along]:[along,-.949,across*(side===2?1:-1)];
    const p0=point(t,inner),p1=point(t,outer),p2=point(t+8,inner),p3=point(t+8,outer);foamPositions.push(...p0,...p1,...p2,...p1,...p3,...p2);
  }
  const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(foamPositions,3));
  const foam=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:'#e4eeea',transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));foam.name='shore-foam';scene.add(foam);
}
