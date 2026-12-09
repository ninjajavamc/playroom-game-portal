import * as THREE from './vendor/three.module.js';
let weave;
function fabric() {
  if(weave)return weave;
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const v=145+((x%4<2)===(y%4<2)?65:0)+((x*13+y*7)%23);data.set([v,v,v,255],(y*size+x)*4);}
  weave=new THREE.DataTexture(data,size,size);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(8,8);weave.needsUpdate=true;return weave;
}
export function styleCharacter(actor,palette) {
  actor.userData.palette={...actor.userData.palette,...palette};
  const materials=new Map();
  actor.traverse(part=>{
    const role=part.userData.personPart;if(!part.isMesh||!palette[role])return;
    if(!materials.has(role)){const m=part.material.clone();m.color.set(palette[role]);materials.set(role,m);}
    part.material=materials.get(role);
  });
}
export function createCharacter(mat, rounded) {
  const actor=new THREE.Group();actor.rotation.order='YXZ';
  const capsule=new THREE.CapsuleGeometry(.5,.75,5,12);capsule.scale(1,1/1.75,1);
  const sphere=new THREE.SphereGeometry(.5,20,16),materials=new Map();
  const roles={'#c49b81':'skin','#303c51':'shirt','#262a36':'pants','#443c35':'hair','#293035':'shoes'};
  function piece(parent,geometry,color,x,y,z,w,h,d) {
    const role=roles[color];
    if(!materials.has(color)){
      const m=new THREE.MeshStandardMaterial({color,roughness:role==='skin'?.64:role==='hair'?.93:.88});
      if(role==='shirt'||role==='pants'){m.bumpMap=fabric();m.bumpScale=.009;}
      materials.set(color,m);
    }
    const mesh=new THREE.Mesh(geometry,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;
    if(role)mesh.userData.personPart=role;parent.add(mesh);return mesh;
  }
  const profile=[new THREE.Vector2(.38,-.5),new THREE.Vector2(.42,-.42),new THREE.Vector2(.47,-.15),new THREE.Vector2(.5,.25),new THREE.Vector2(.45,.4),new THREE.Vector2(.18,.5)];
  const torso=piece(actor,new THREE.LatheGeometry(profile,20),'#303c51',0,1.1,0,.54,.75,.36);
  piece(torso,capsule,'#262a36',0,-.45,0,.86,.24,1.05);
  piece(torso,new THREE.CylinderGeometry(.13,.14,1,16),'#c49b81',0,.6,0,.6,.2,1);
  piece(torso,rounded,'#28303a',0,-.4,.02,.84,.045,1.08);
  piece(torso,rounded,'#a4a8aa',0,-.4,.56,.11,.08,.04);
  for(const side of [-1,1])piece(torso,rounded,'#48566a',side*.19,.22,.46,.25,.018,.025);
  const headGeometry=sphere.clone(),positions=headGeometry.attributes.position;
  for(let i=0;i<positions.count;i++){const y=positions.getY(i);if(y<-.1)positions.setX(i,positions.getX(i)*(1+(y+.1)*.45));}
  headGeometry.computeVertexNormals();
  const head=piece(actor,headGeometry,'#c49b81',0,1.72,0,.24,.29,.26);
  piece(head,new THREE.SphereGeometry(.53,20,12,0,Math.PI*2,0,Math.PI*.52),'#443c35',0,.03,0,1,1,1);
  piece(head,sphere,'#c49b81',0,-.02,.49,.15,.23,.24);
  piece(head,sphere,'#95665c',0,-.23,.437,.2,.04,.045);
  for(const side of [-1,1]){
    piece(head,sphere,'#c49b81',side*.49,-.02,-.02,.15,.24,.2);
    piece(head,sphere,'#dfdfd5',side*.14,.08,.466,.13,.055,.065);
    piece(head,sphere,'#627a6b',side*.14,.08,.494,.055,.052,.013);
    piece(head,sphere,'#20272b',side*.14,.08,.501,.025,.028,.01);
    const brow=piece(head,rounded,'#443c35',side*.14,.145,.464,.14,.026,.032);brow.rotation.z=side*-.08;
  }
  for(const side of [-1,1]){
    const hip=new THREE.Group();hip.position.set(side*.13,.76,0);actor.add(hip);
    piece(hip,capsule,'#262a36',0,-.17,0,.18,.36,.21);
    const knee=new THREE.Group();knee.name='knee';knee.position.y=-.34;hip.add(knee);
    piece(knee,capsule,'#262a36',0,-.17,0,.16,.35,.19);
    const shoe=piece(knee,rounded,'#293035',0,-.41,.07,.21,.12,.31);
    for(let i=0;i<3;i++)piece(shoe,rounded,'#929799',0,.51,-.14+i*.13,.65,.025,.025);
  }
  for(const side of [-1,1]){
    const shoulder=new THREE.Group();shoulder.position.set(side*.25,1.39,0);actor.add(shoulder);
    piece(shoulder,capsule,'#303c51',0,-.15,0,.16,.32,.19);
    const elbow=new THREE.Group();elbow.name='elbow';elbow.position.y=-.3;shoulder.add(elbow);
    piece(elbow,capsule,'#303c51',0,-.13,0,.14,.28,.16);
    const hand=piece(elbow,sphere,'#c49b81',0,-.29,0,.11,.15,.075);
    const thumb=piece(hand,capsule,'#c49b81',side*.43,-.04,.16,.3,.38,.45);thumb.rotation.z=side*.4;
  }
  return actor;
}
export function animateCharacter(actor,{time=0,moving=false,swimming=false,airborne=false,aiming=false}={}) {
  if(actor.userData.rigUpdate){actor.userData.rigUpdate({time,moving,swimming,airborne,aiming,punch:actor.userData.punchTime||0});return;}
  const phase=time*(swimming?7:10),torso=actor.children[0];
  torso.position.y=1.1+(moving&&!airborne&&!swimming?Math.abs(Math.sin(phase))*.018:Math.sin(time*2)*.004);
  for(let i=0;i<2;i++){
    const leg=actor.children[2+i],arm=actor.children[4+i],wave=Math.sin(phase+i*Math.PI);
    leg.rotation.x=airborne?-.25:moving?wave*(swimming?.3:.65):0;
    leg.children[1].rotation.x=airborne?.8:moving?Math.max(0,-wave)*.8:0;
    leg.position.y=.76;
    if(!airborne&&!swimming){const thigh=leg.rotation.x,shin=thigh+leg.children[1].rotation.x,sole=.76-.34*Math.cos(thigh)-.41*Math.cos(shin)-.07*Math.sin(shin)-.06*Math.abs(Math.cos(shin))-.155*Math.abs(Math.sin(shin));leg.position.y+=Math.max(0,-.05-sole);}
    arm.rotation.x=aiming?-1.05:airborne?-.7:swimming?wave*1.6:moving?-wave*.45:.02;
    arm.rotation.z=swimming?(i?-1:1)*.4:(i?-.06:.06);
    arm.children[1].rotation.x=aiming?-.55:swimming?-.4-Math.max(0,wave)*.6:-.12;
  }
}
