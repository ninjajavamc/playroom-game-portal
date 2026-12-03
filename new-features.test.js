import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from './vendor/three.module.js';
import { buildRoadRoute, routeDistance, mapPoint } from './navigation.js';
import { isLocalDeveloper } from './developer-access.js';
import { clipCamera } from './realism.js';
import { spatialIndex, BODY_HEIGHT } from './collision.js';
import { createCharacter, animateCharacter } from './character.js';
import { updateJump, CAR_GROUND_Y } from './systems.js';
import { bindVehicleAttachments, updateVehicleAttachments, stuntReward } from './vehicle-presentation.js';
import { applyBlast } from './explosion.js';
import { controlledSignal, createTraffic } from './traffic.js';

test('Lokales Entwicklerprofil: kein öffentlicher Owner-Login und keine Hostname-Tricks', () => {
  assert.equal(isLocalDeveloper('http://127.0.0.1:3002/?dev=1'),true);
  assert.equal(isLocalDeveloper('http://localhost:3001/?dev=1'),true);
  for(const url of ['http://localhost:3000/','https://ninjajavamc.github.io/playroom-game-portal/?dev=1','https://localhost.evil.example/?dev=1','http://192.168.1.5/?dev=1'])assert.equal(isLocalDeveloper(url),false);
});
test('Öffentliche Veröffentlichung enthält Navi, aber kein Entwickler-Handy und keinen privaten Starter', async () => {
  const workflow=await readFile(new URL('./.github/workflows/pages.yml',import.meta.url),'utf8');
  for(const file of ['navigation.js','orbit-camera.js','developer-access.js','explosion.js','vehicle-presentation.js'])assert.ok(workflow.includes(file));
  assert.ok(!workflow.includes('developer-tools.js'));assert.ok(!workflow.includes('Developer.bat'));
});
test('Navi fährt vorwärts zur nächsten Kreuzung und nicht erst unnötig zurück', () => {
  const start={x:0,z:18},goal={x:0,z:200},route=buildRoadRoute(start,goal);
  assert.ok(route[0].z>=18);assert.ok(Math.abs(routeDistance(start,route)-182)<.001);assert.deepEqual(route.at(-1),goal);
  assert.equal(routeDistance(start,buildRoadRoute(start,{x:0,z:20})),2);
});
test('Navi verbindet Straßenknoten ohne diagonale Abkürzungen durch Häuserblöcke', () => {
  const start={x:0,z:0},goal={x:192,z:-144},points=buildRoadRoute(start,goal);
  let previous=start;for(const p of points){assert.ok(previous.x===p.x||previous.z===p.z);previous=p;}
  assert.equal(routeDistance(start,points),336);
  assert.deepEqual(mapPoint(300,200,{left:100,top:100,width:400,height:200}),{x:0,z:0});
});
test('Kamera wird vor Fenstern sowie gedrehten Wänden zurückgehalten; erhöhte Wände blockieren nicht darunter', () => {
  const origin=new THREE.Vector3(0,3,0),desired=new THREE.Vector3(0,3,10);
  clipCamera(origin,desired,spatialIndex([{x:0,z:5,y:2.3,h:1.7,w:6,d:.08}]));assert.ok(desired.z<4.71);
  const below=new THREE.Vector3(0,1,10);clipCamera(new THREE.Vector3(0,1,0),below,[{x:0,z:5,y:5,h:2,w:6,d:1}]);assert.equal(below.z,10);
  const rotated=new THREE.Vector3(0,2,10);clipCamera(new THREE.Vector3(0,2,0),rotated,[{x:0,z:5,y:0,h:5,w:8,d:.2,yaw:Math.PI/4}]);assert.ok(rotated.z<5);
  const close=new THREE.Vector3(0,2,5);clipCamera(new THREE.Vector3(0,2,0),close,[{x:0,z:.4,y:0,h:4,w:6,d:.1}]);assert.ok(close.z<=.1,'Nahbegrenzung darf die Kamera nicht doch in die Wand drücken');
});
test('Die Schuhsohlen stehen auf der Straßenoberfläche, die Körperhitbox umfasst den Kopf', () => {
  const actor=createCharacter(c=>new THREE.MeshStandardMaterial({color:c}),new THREE.BoxGeometry(1,1,1));
  const bounds=new THREE.Box3().setFromObject(actor);
  assert.ok(Math.abs(bounds.min.y+.05)<.001);assert.ok(BODY_HEIGHT>=bounds.max.y-bounds.min.y);
  for(let time=0;time<3;time+=.03){animateCharacter(actor,{time,moving:true});assert.ok(new THREE.Box3().setFromObject(actor).min.y>=-.0501,'kein Schritt darf die Schuhsohle unter die Standfläche drehen');}
});
test('Fallback-Scheinwerfer und Stoßfänger folgen der eingedrückten Karosserie', () => {
  const pivot=new THREE.Group(),lamp=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()),bumper=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  lamp.position.set(.65,-.01,2.31);lamp.scale.set(.5,.23,.06);bumper.position.z=2.33;bumper.scale.set(1.95,.15,.12);pivot.add(lamp,bumper);
  const car={pivot,body:{scale:{z:4.6}}};bindVehicleAttachments(car);updateVehicleAttachments(car);assert.ok(Math.abs(lamp.position.z-2.3)<.001);
  car.body.scale.z=3.8;updateVehicleAttachments(car);assert.ok(Math.abs(lamp.position.z-1.9)<.001);assert.ok(bumper.position.z<2);
});
test('Reifenlandung federt sichtbar zurück, beschädigt das Auto nicht und zahlt keinen doppelten Stuntlohn', () => {
  const car={mesh:{position:{x:0,y:.2,z:0},rotation:{}},yaw:0,speed:18,health:100,pitch:0,airRoll:0,airborne:true,elevation:.1,verticalSpeed:-12,launchX:-24,launchZ:0};
  updateJump(car,.02);const first={...car.landingThisStep};assert.equal(car.airborne,true);assert.ok(car.verticalSpeed>2);assert.equal(stuntReward(first),100);
  let highest=0,second=null;
  for(let i=0;i<80;i++){updateJump(car,.02);highest=Math.max(highest,car.elevation);if(car.landingThisStep)second={...car.landingThisStep};}
  assert.ok(highest>.15);assert.equal(car.health,100);assert.equal(car.airborne,false);assert.equal(car.mesh.position.y,CAR_GROUND_Y);assert.equal(second.rebound,true);assert.equal(stuntReward(second),0);
});
test('Explosion beschädigt Nachbarautos auch am Rand des Radius, und zwar nur einmal', () => {
  const car=x=>({mesh:{position:{x,y:0,z:0}},health:100}),source=car(0),near=car(5),edge=car(11.9),outside=car(13);source.health=0;
  let hurt=0;assert.equal(applyBlast(source,source.mesh.position,[source,near,edge,outside],[],{x:30,y:0,z:0},()=>hurt++),2);
  assert.ok(near.health<50);assert.ok(edge.health<100);assert.equal(outside.health,100);assert.equal(hurt,0);
  const health=near.health;assert.equal(applyBlast(source,source.mesh.position,[near],[],{x:30,z:0},()=>{}),0);assert.equal(near.health,health);
});
test('Verkehrs-Notbremsung hält vor einer plötzlich nahen Person und meldet anschließend Stillstand', () => {
  const traffic=createTraffic(new THREE.Scene(),()=>{}),mesh=new THREE.Group();mesh.position.set(-2.6,.1,0);
  const car={mesh,yaw:0,speed:9,health:100,elevation:0,traffic:{route:[[0,0],[0,48],[48,48],[48,0]],index:1}},person={x:-2.6,y:.18,z:4};
  for(let i=0;i<90;i++){traffic.updateCar(car,1/60,i/60,person,[car],spatialIndex([]));assert.ok(person.z-car.mesh.position.z>=3.099);}
  assert.ok(car.speed<.01);
});
test('Ampeln regeln urbane Kreuzungen, aber keine Küstenstraßen', () => {
  assert.equal(controlledSignal(0,0),true);assert.equal(controlledSignal(144,48),true);
  for(const [x,z]of [[384,144],[144,-384],[336,0],[0,-336]])assert.equal(controlledSignal(x,z),false);
});
