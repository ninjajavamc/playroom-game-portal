import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './vendor/three.module.js';
import { importedMapGrid } from './imported-map-grid.js';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
test('Importierte Welt: Boden, Wandkollision, sicherer Straßeneinstieg und Kartenrand',()=>{
 const root=new T.Group(),mat=new T.MeshStandardMaterial();mat.name='Asphalt';const floor=new T.Mesh(new T.PlaneGeometry(24,24),mat);floor.rotation.x=-Math.PI/2;floor.position.y=.13;root.add(floor);
 const wall=new T.Mesh(new T.BoxGeometry(1,3,6),new T.MeshStandardMaterial());wall.position.set(0,1.63,0);root.add(wall);const grid=importedMapGrid(root);
 assert.ok(grid.wallCells>0);assert.ok(grid.spawn);assert.equal(grid.blocked(0,0),true);assert.equal(grid.blocked(-8,0),false);assert.equal(grid.blocked(40,0),true);assert.ok(Math.abs(grid.height(-8,0)-.13)<.001);assert.equal(grid.blocked(grid.spawn.x,grid.spawn.z),false);
});
test('Öffentliche Sketchfab-Dateien entsprechen dem CC-BY-Manifest',async()=>{
 const manifest=JSON.parse(await readFile(new URL('./assets/sketchfab/manifest.json',import.meta.url)));for(const file of manifest.files){const data=await readFile(new URL('./assets/sketchfab/'+file.path,import.meta.url));assert.equal(data.length,file.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);}for(const model of manifest.models)assert.equal(model.license,'CC-BY-4.0');
});
