import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './vendor/three.module.js';
import { scaleImportedCity,IMPORTED_CITY_SCALE,importedRoadGraph } from './imported-map-routes.js';
import { importedMapGrid } from './imported-map-grid.js';
import { importedCarBlocked,moveImportedBody } from './imported-map-physics.js';
import { loadImportedProgress,acceptImportedJob,finishImportedJob,importedService,importedCrash,saveImportedProgress } from './imported-map-progress.js';
test('Stadt kehrt zu Quellmetern zurück; 880-m-Modell wird nicht mit lebensgroßem Auto gemischt',()=>{
 const root=new T.Group();const floor=new T.Mesh(new T.PlaneGeometry(880,500),new T.MeshStandardMaterial());floor.rotation.x=-Math.PI/2;floor.position.y=.13;root.add(floor);scaleImportedCity(root);const box=new T.Box3().setFromObject(root);assert.ok(Math.abs(box.getSize(new T.Vector3()).x-2522.359848828125)<.001);assert.ok(Math.abs(box.min.y-.13)<.001);assert.ok(IMPORTED_CITY_SCALE>2.8);
});
test('Straßenrouten folgen importiertem Asphalt und umgehen sichtbare Wände',()=>{
 const root=new T.Group(),mat=new T.MeshStandardMaterial();mat.name='Asphalt';const floor=new T.Mesh(new T.PlaneGeometry(60,60),mat);floor.rotation.x=-Math.PI/2;floor.position.y=.13;root.add(floor);const wall=new T.Mesh(new T.BoxGeometry(1,3,20),new T.MeshStandardMaterial());wall.position.set(0,1.63,0);root.add(wall);const grid=importedMapGrid(root),graph=importedRoadGraph(grid,4),route=graph.path({x:-12,z:0},{x:12,z:0});assert.ok(route.length>0);assert.ok(route.some(p=>Math.abs(p.z)>10));for(const p of route){assert.equal(grid.road(p.x,p.z),true);assert.equal(grid.blocked(p.x,p.z,2.4),false);}
});
test('Brückenboden verdrängt nicht die darunterliegende Fahrbahn beim Fahren',()=>{
 const root=new T.Group(),mat=new T.MeshStandardMaterial();mat.name='Asphalt';for(const y of [.13,4]){const mesh=new T.Mesh(new T.PlaneGeometry(30,30),mat);mesh.rotation.x=-Math.PI/2;mesh.position.y=y;root.add(mesh);}const grid=importedMapGrid(root);assert.ok(Math.abs(grid.height(0,0,.13)-.13)<.001);assert.ok(Math.abs(grid.height(0,0,4)-4)<.001);
});
test('Fahrzeugkollision nutzt Länge UND Breite, keine 4,6 m breite Kugel',()=>{
 const grid={blocked:(x,z)=>Math.abs(x)>1.3||z>10,height:()=>.13};assert.equal(importedCarBlocked(grid,0,0,0,2.1,4.6),false);assert.equal(importedCarBlocked(grid,0,0,Math.PI/2,2.1,4.6),true);const p={x:0,y:.13,z:0};moveImportedBody(grid,p,0,12,{car:true,width:2.1,length:4.6});assert.ok(p.z<8);assert.ok(p.z>6);
});
test('Aufträge, Kosten, Crash-Schaden und gespeichertes Geld funktionieren ohne Doppelbelohnung',()=>{
 const storage={data:null,getItem(){return this.data;},setItem(k,v){this.data=v;}},state=loadImportedProgress(storage),job={id:'a',kind:'delivery',x:100,z:0,reward:120};acceptImportedJob(state,[job]);assert.equal(finishImportedJob(state,{x:0,z:0}),0);assert.equal(finishImportedJob(state,{x:100,z:0}),120);assert.equal(finishImportedJob(state,{x:100,z:0}),0);assert.equal(state.money,420);assert.equal(importedService(state,'repair').ok,false);importedCrash(state,25);assert.equal(importedService(state,'repair').ok,true);assert.equal(state.carHealth,100);assert.equal(state.money,385);assert.equal(importedService(state,'heal').ok,true);assert.equal(state.health,100);saveImportedProgress(storage,state);assert.equal(loadImportedProgress(storage).money,365);assert.equal(loadImportedProgress(storage).completed,1);
});
