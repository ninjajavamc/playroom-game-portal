import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './vendor/three.module.js';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { meleeTarget } from './melee.js';
import { createTraffic } from './traffic.js';
import { createIntersectionControl,vehicleAhead } from './intersections.js';
import { spatialIndex,moveVehicle,vehicleGroundHeight } from './collision.js';
import { updateJump } from './systems.js';
import { naturalElevation,terrainSlope,HILLS } from './terrain.js';
const empty=spatialIndex([]);
function car(x,z,yaw=0){const mesh=new T.Group();mesh.position.set(x,.1,z);return {mesh,yaw,speed:9,health:100,elevation:0,pitch:0,verticalSpeed:0,airborne:false};}
test('Nahkampf folgt der Blickrichtung, trifft ein sichtbares Ziel und nicht durch Wände',()=>{
  const origin=new T.Vector3(0,.18,0),target={mesh:{position:new T.Vector3(1.5,.18,0),visible:true},health:100,down:0};
  assert.equal(meleeTarget(origin,Math.PI/2,[target],empty),target);assert.equal(meleeTarget(origin,0,[target],empty),null);
  assert.equal(meleeTarget(origin,Math.PI/2,[target],spatialIndex([{x:.75,z:0,w:.1,d:2,y:0,h:3}])),null);
});
test('Neue Modelle: klare CC0-Quellen und unveränderte ausgelieferte Dateien',async()=>{
  const sources=JSON.parse(await readFile(new URL('./assets/model-sources.json',import.meta.url),'utf8'));
  for(const source of sources){assert.equal(source.license,'CC0-1.0');assert.ok(source.source.startsWith('https://'));for(const file of source.files){const data=await readFile(new URL(`./assets/${source.folder}/${file.path}`,import.meta.url));assert.equal(data.length,file.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);}}
});
test('Polizei darf nicht durch ein Auto hinter ihr dauerhaft blockiert werden',()=>{
  const cop=car(0,0),rear=car(0,-5),front=car(0,5);assert.equal(vehicleAhead(cop,0,1,[cop,rear]),false);assert.equal(vehicleAhead(cop,0,1,[cop,front]),true);
});
test('Blockierte Kreuzungsausfahrt: Autos warten vor der Kreuzung, Querverkehr darf weiter',()=>{
  const gate=createIntersectionControl(),a=car(-2.6,-10),blocker=car(-2.6,12),b=car(-10,2.6);a.traffic={};b.traffic={};blocker.speed=0;
  assert.equal(gate.permit(a,0,0,0,1,[a,b,blocker],[],0),false);
  assert.equal(gate.permit(b,0,0,1,0,[a,b,blocker],[],0),true);
});
test('Querender Verkehr: 150 Sekunden Simulation ohne dauerhafte Blockade oder stillstehende Autowand',()=>{
  const traffic=createTraffic(new T.Scene(),()=>{}),routes=[[[-48,-96],[-48,96],[48,96],[48,-96]],[[-96,-48],[-96,48],[96,48],[96,-48]]],cars=[];
  for(const route of routes)for(let edge=0;edge<4;edge++){const a=route[edge],b=route[(edge+1)%4],c=car(a[0]+(b[0]-a[0])*.4,a[1]+(b[1]-a[1])*.4);c.traffic={route,index:(edge+1)%4};c.travel=0;c.still=0;c.maxStill=0;cars.push(c);}
  for(let i=0;i<4500;i++)for(const c of cars){const p=c.mesh.position.clone();traffic.updateCar(c,1/30,i/30,{x:500,y:.18,z:500},cars,empty);const d=p.distanceTo(c.mesh.position);c.travel+=d;c.still=d<.0005?c.still+1/30:0;c.maxStill=Math.max(c.maxStill,c.still);}
  for(const c of cars){assert.ok(c.travel>180,`Weg ${c.travel}`);assert.ok(c.maxStill<45,`Dauerblockade ${c.maxStill}s`);}
});
test('Sanfte Geländewellen: Höhe und Krümmung stimmen, langsame Autos bleiben am Boden',()=>{
  const h=HILLS[0];assert.equal(naturalElevation(h.x,h.z),h.h);assert.equal(naturalElevation(0,0),0);assert.ok(terrainSlope(h.x,h.z,0).curvature<0);
  const c=car(-500,-248);c.speed=8;let jumps=0;
  for(let i=0;i<360;i++){moveVehicle(c,0,8/60,empty,[c]);c.groundSurface=vehicleGroundHeight(c,empty);updateJump(c,1/60,{pitch:1});if(c.airborne)jumps++;}
  assert.equal(jumps,0);assert.equal(c.health,100);
});
test('Schnelle Autos heben an runden Hügelkuppen ab und landen ohne erzwungenen Salto',()=>{
  const c=car(-500,-248);c.speed=32;let jumped=false,landed=false;
  for(let i=0;i<300&&!landed;i++){moveVehicle(c,0,(c.airborne?c.flightZ:c.speed)/60,empty,[c]);c.groundSurface=vehicleGroundHeight(c,empty);updateJump(c,1/60,{pitch:1});jumped ||= c.airborne;if(c.landingThisStep){landed=true;assert.equal(c.landingThisStep.wheels,true);}}
  assert.equal(jumped,true);assert.equal(landed,true);assert.equal(c.health,100);
});
