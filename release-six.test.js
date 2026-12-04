import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from './vendor/three.module.js';
import { moveVehicle, spatialIndex, terrainHeight, vehicleGroundHeight, moveWalker } from './collision.js';
import { RAMPS, updateJump, damageVehicle } from './systems.js';
import { charVehicle, restoreBurntMaterials } from './wreck.js';
import { shouldSwim } from './water-state.js';
import { SHORE } from './world.js';
import { touchSteering } from './joystick.js';

test('iPad-Lenkung: ruhige Mitte, weniger Ausschlag bei Tempo, symmetrisch',()=>{
  assert.equal(touchSteering(.05,30),0);assert.ok(touchSteering(.2,30)<.025);assert.ok(touchSteering(1,36)<.3);assert.ok(touchSteering(1,5)>touchSteering(1,36));assert.equal(touchSteering(-.7,20),-touchSteering(.7,20));
});
test('Bordstein: Autos können ohne Aufprall auf- und wieder herunterfahren',()=>{
  const index=spatialIndex([{x:24,z:24,w:33,d:33,y:-.025,h:.35,walkable:true}]);
  for(const dt of [1/60,.08]){
    const car={mesh:{position:new THREE.Vector3(3,.1,24),rotation:new THREE.Euler()},yaw:Math.PI/2,speed:36,health:100,elevation:0,pitch:0,verticalSpeed:0,airborne:false};
    const step=direction=>{if(moveVehicle(car,direction*36*dt,0,index,[car]))damageVehicle(car,36);car.groundSurface=vehicleGroundHeight(car,index);updateJump(car,dt);};
    for(let i=0;i<120&&car.mesh.position.x<15;i++)step(1);assert.ok(car.elevation>.18);
    for(let i=0;i<120&&car.mesh.position.x>2;i++)step(-1);for(let i=0;i<60;i++){car.groundSurface=vehicleGroundHeight(car,index);updateJump(car,dt);}
    assert.equal(car.health,100);assert.ok(car.elevation<.001);
  }
});
test('Verkohlte Wracks verlieren Glanz und Scheinwerferlicht, ohne Material anderer Autos zu beschädigen',()=>{
  const original=new THREE.MeshPhysicalMaterial({color:'#eeaa44',roughness:.2,metalness:.8,clearcoat:1}),mesh=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(),original),lamp=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:'white'})),smoke=new THREE.Group();
  const puff=new THREE.Mesh(new THREE.SphereGeometry(),new THREE.MeshBasicMaterial());smoke.add(puff);mesh.add(body,lamp,smoke);
  const car={mesh,body,smoke},smokeMaterial=puff.material;charVehicle(car);
  assert.equal(car.charred,true);assert.equal(body.material.roughness,1);assert.ok(body.material.metalness<.1);assert.equal(lamp.material.emissive.getHex(),0);assert.equal(puff.material,smokeMaterial);assert.equal(original.roughness,.2);
  restoreBurntMaterials(car);assert.equal(body.material,original);assert.equal(car.charred,false);
});
test('Wassersturz: zuerst fallen, dann schwimmen; Schwimmen endet erst am Ufer',()=>{
  const state={position:new THREE.Vector3(SHORE+3,10,0),elevation:9.82,vy:-2,airborne:true},empty=spatialIndex([]);
  assert.equal(shouldSwim(state.position),false);
  for(let i=0;i<180&&!shouldSwim(state.position);i++)moveWalker(state,0,0,1/60,empty);
  assert.equal(shouldSwim(state.position),true);assert.equal(shouldSwim({x:SHORE+2,y:-.6,z:0},true),true);assert.equal(shouldSwim({x:SHORE-1,y:-.7,z:0},true),false);
});
test('Jump Area: voller Anlauf und über 200 Meter freier Flug, Gas halten verursacht keinen Zwangssalto',()=>{
  const ramp=RAMPS.find(r=>r.name==='Jump Area'),index=spatialIndex([{x:480,z:-40,w:18,d:1000,y:.11,h:.04,walkable:true}]);
  const car={mesh:{position:new THREE.Vector3(480,.12,-510),rotation:new THREE.Euler()},yaw:0,speed:48,health:100,elevation:.02,pitch:0,verticalSpeed:0,airborne:false};
  let landing=null;
  for(let i=0;i<1000&&!landing;i++){
    const hit=moveVehicle(car,0,(car.airborne?car.flightZ:car.speed)*.02,index,[car]);assert.equal(hit,false);
    car.groundSurface=vehicleGroundHeight(car,index);updateJump(car,.02,{pitch:1});if(car.landingThisStep)landing={...car.landingThisStep};
  }
  assert.ok(landing.distance>200);assert.equal(landing.wheels,true);assert.equal(car.health,100);assert.ok(Math.abs(car.mesh.position.z)<SHORE-100);assert.ok(ramp.width>=18);
});
test('Volles Tempo über die Rampenfront: auch bei 80-ms-Frames kein falscher Aufprall',()=>{
  const index=spatialIndex([]);
  for(const ramp of RAMPS)for(const speed of [36,48])for(const dt of [1/60,.08]){
    const car={mesh:{position:new THREE.Vector3(ramp.x-Math.sin(ramp.yaw)*(ramp.length/2+6),.1,ramp.z-Math.cos(ramp.yaw)*(ramp.length/2+6)),rotation:new THREE.Euler()},yaw:ramp.yaw,speed,health:100,elevation:0,pitch:0,verticalSpeed:0,airborne:false};
    let launched=false;
    for(let i=0;i<Math.ceil((ramp.length+15)/speed/dt);i++){
      const hit=moveVehicle(car,Math.sin(car.yaw)*speed*dt,Math.cos(car.yaw)*speed*dt,index,[car]);
      if(hit)damageVehicle(car,speed);
      car.groundSurface=terrainHeight(car.mesh.position.x,car.mesh.position.z,index);updateJump(car,dt);
      if(car.airborne){launched=true;break;}
    }
    assert.equal(car.health,100,`Rampe ${ramp.x}/${ramp.z}, Tempo ${speed}, dt ${dt}`);assert.equal(launched,true);
  }
});
