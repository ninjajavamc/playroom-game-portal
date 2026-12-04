// Offline conversion of the user's officially downloaded CC-BY city archive.
// Requires its source/model.dae extraction under TEMP/city-sketchfab-import/city-map.
import { createServer } from 'node:http';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { chromium } from '@playwright/test';
const root=resolve('.'),temp=process.env.TEMP;
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname),data;
 if(path==='/converted.glb'&&req.method==='POST'){if(req.headers.origin!=='http://127.0.0.1:3003'){res.writeHead(403).end();return;}const chunks=[];for await(const chunk of req)chunks.push(chunk);await mkdir('assets/sketchfab',{recursive:true});await writeFile('assets/sketchfab/city.glb',Buffer.concat(chunks));res.end('ok');return;}
 if(path==='/')data='<script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>';
 else if(['/ColladaLoader.js','/GLTFExporter.js','/TGALoader.js'].includes(path)){data=await readFile(join(temp,'City'+path.slice(1)),'utf8');data=data.replace("'../loaders/TGALoader.js'","'/TGALoader.js'");}
 else data=await readFile(path.startsWith('/source/')?join(temp,'city-sketchfab-import/city-map/source',path.slice(8)):join(root,path));
 res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':path==='/'?'text/html':path.endsWith('.dae')?'text/xml':'application/octet-stream');res.end(data);
 }catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(3003,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',args:['--js-flags=--max-old-space-size=8192']});
try{const page=await browser.newPage();page.on('console',m=>{if(m.type()!=='warning')console.log(m.text());});await page.goto('http://127.0.0.1:3003');
 const result=await page.evaluate(async()=>{
 const T=await import('/vendor/three.module.js'),{ColladaLoader}=await import('/ColladaLoader.js'),{GLTFExporter}=await import('/GLTFExporter.js'),{mergeGeometries,mergeVertices}=await import('/vendor/utils/BufferGeometryUtils.js');
 let done;const images=new Promise(r=>done=r),manager=new T.LoadingManager(done);manager.onError=url=>console.log('Missing source texture:',url);
 const source=(await new ColladaLoader(manager).loadAsync('/source/model.dae')).scene;await images;source.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(source),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=880/Math.max(size.x,size.z),batches=new Map();
 source.traverse(o=>{if(!o.isMesh)return;let geometry=o.geometry.clone();if(geometry.index)geometry=geometry.toNonIndexed();geometry.applyMatrix4(o.matrixWorld);const p=geometry.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,(p.getX(i)-center.x)*scale,(p.getY(i)-box.min.y)*scale,(p.getZ(i)-center.z)*scale);
 const materials=Array.isArray(o.material)?o.material:[o.material],groups=geometry.groups.length?geometry.groups:[{start:0,count:p.count,materialIndex:0}];
 for(const group of groups){const material=materials[group.materialIndex],g=new T.BufferGeometry();for(const name of ['position','normal','uv']){const attr=geometry.attributes[name],width=name==='uv'?2:3;g.setAttribute(name,new T.Float32BufferAttribute(attr?attr.array.slice(group.start*width,(group.start+group.count)*width):new Float32Array(group.count*width),width));}if(!geometry.attributes.normal)g.computeVertexNormals();if(!batches.has(material))batches.set(material,[]);batches.get(material).push(g);}});
 const output=new T.Scene(),histogram=new Map(),roadLevels=new Map();let triangles=0;
 for(const [old,list]of batches){const g=mergeVertices(mergeGeometries(list),.0001),p=g.attributes.position;triangles+=g.index.count/3;
 for(let i=0;i<g.index.count;i+=3){const a=new T.Vector3().fromBufferAttribute(p,g.index.getX(i)),b=new T.Vector3().fromBufferAttribute(p,g.index.getX(i+1)),c=new T.Vector3().fromBufferAttribute(p,g.index.getX(i+2)),normal=b.clone().sub(a).cross(c.clone().sub(a));if(normal.y>normal.length()*.95){const y=Math.round((a.y+b.y+c.y)/3*5)/5;histogram.set(y,(histogram.get(y)||0)+Math.abs(normal.y));if(/asphalt/i.test(old.name))roadLevels.set(y,(roadLevels.get(y)||0)+Math.abs(normal.y));}}
 const m=new T.MeshStandardMaterial({name:old.name,color:old.color,map:old.map,side:old.side,transparent:old.transparent,opacity:old.opacity,alphaTest:old.map?.image?.src?.includes('leaves')?.4:0,roughness:.85,metalness:0});const mesh=new T.Mesh(g,m);mesh.name=old.name;output.add(mesh);}
 const ground=[...(roadLevels.size?roadLevels:histogram)].sort((a,b)=>b[1]-a[1])[0]?.[0]||0;for(const m of output.children)m.position.y=.13-ground;
 console.log(JSON.stringify({size:size.toArray(),scale,ground,batches:batches.size,triangles,levels:[...histogram].sort((a,b)=>b[1]-a[1]).slice(0,8)}));
 const data=await new GLTFExporter().parseAsync(output,{binary:true,maxTextureSize:1024});console.log('Export complete',data.byteLength);await fetch('/converted.glb',{method:'POST',body:data});return {bytes:data.byteLength,ground,triangles,drawCalls:batches.size};});
 await mkdir('assets/sketchfab',{recursive:true});await writeFile('assets/sketchfab/city-metadata.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();await new Promise(r=>server.close(r));}
