import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validatePlayerGLB } from './player-model.js';
const buffer=data=>new Uint8Array(data).buffer;
test('Komplette freigegebene Standardfigur hat Geometrie, Materialien und ein Skelett',async()=>{const j=validatePlayerGLB(buffer(await readFile(new URL('./assets/people/player.glb',import.meta.url))));assert.ok(j.meshes.length>=4);assert.ok(j.skins[0].joints.length>20);for(const role of ['City jacket','City trousers','City shoes','City short hair'])assert.ok(j.materials.some(m=>m.name===role));});
test('Figurenimport weist ungültige Dateien und externe Ressourcen ab',async()=>{assert.throws(()=>validatePlayerGLB(new ArrayBuffer(100)),/gültige/);const raw=await readFile(new URL('./assets/people/player.glb',import.meta.url)),j=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));j.images=[{uri:'https://example.com/texture.png'}];let text=JSON.stringify(j);text+=' '.repeat((4-text.length%4)%4);const encoded=Buffer.from(text),out=Buffer.alloc(20+encoded.length);out.writeUInt32LE(0x46546c67);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(encoded.length,12);out.writeUInt32LE(0x4e4f534a,16);encoded.copy(out,20);assert.throws(()=>validatePlayerGLB(buffer(out)),/Externe/);});
