// Offline derivative of the FREE CC0 Quaternius Standard pack. No paid content.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFile,writeFile,mkdir,access } from 'node:fs/promises';
import { join } from 'node:path';
const root=join(process.env.TEMP,'city-base-characters','Universal Base Characters[Standard]'),source=join(root,'Base Characters','Godot - UE'),destination=new URL('../assets/people/',import.meta.url);
await mkdir(destination,{recursive:true});
const server=spawn(process.execPath,['server.js'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'3003'},stdio:'ignore'});
let browser;
try {
  for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:3003/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge'});const page=await browser.newPage();
  await page.route('**/character-source/**',async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname.split('/').at(-1));let path=join(source,name);
    if(name==='T_Superhero_Male_Dark.png')path=join(root,'Base Characters','Textures','T_Superhero_Male_Ligh.png');
    try{await access(path);}catch{path=join(source,name.replace('_png.png','.png'));}
    await route.fulfill({path,contentType:name.endsWith('.png')?'image/png':name.endsWith('.gltf')?'model/gltf+json':'application/octet-stream'});
  });
  await page.goto('http://127.0.0.1:3003/');
  const result=await page.evaluate(async()=>{
    const T=await import('/vendor/three.module.js'),{GLTFLoader}=await import('/vendor/loaders/GLTFLoader.js');
    const gltf=await new GLTFLoader().loadAsync('/character-source/Superhero_Male_FullBody.gltf');gltf.scene.updateMatrixWorld(true);
    const meshes=[];gltf.scene.traverse(o=>{if(o.isMesh){o.skeleton?.update();meshes.push(o);}});
    let maxY=-Infinity;const all=new Map();
    for(const mesh of meshes){const positions=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++){const p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);positions.push(p);maxY=Math.max(maxY,p.y);}all.set(mesh,positions);}
    const cut=maxY-.24,parts=[],images={};
    for(const mesh of meshes){
      const vertices=all.get(mesh),geometry=mesh.geometry,index=geometry.index,positions=[],uv=[],indices=[],used=new Map();
      for(let i=0;i<(index?.count||vertices.length);i+=3){const tri=[0,1,2].map(k=>index?index.getX(i+k):i+k);if(tri.some(n=>vertices[n].y<cut||Math.abs(vertices[n].x)>.18||(vertices[n].y<cut+.06&&Math.abs(vertices[n].x)>.06)))continue;
        for(const n of tri){if(!used.has(n)){used.set(n,positions.length/3);positions.push(vertices[n].x,vertices[n].y-cut,vertices[n].z);uv.push(geometry.attributes.uv.getX(n),geometry.attributes.uv.getY(n));}indices.push(used.get(n));}
      }
      if(!indices.length)continue;
      const mat=mesh.material,part={name:mesh.name,positions,uv,indices,alphaTest:mat.alphaTest||0};
      for(const [key,texture]of [['color',mat.map],['normal',mat.normalMap]])if(texture){const id=mesh.name+'-'+key,c=document.createElement('canvas'),image=texture.image;c.width=c.height=1024;c.getContext('2d').drawImage(image,0,0,1024,1024);images[id]=c.toDataURL('image/png').split(',')[1];part[key]=id+'.png';}
      parts.push(part);
    }
    const eyes=parts.find(p=>/eye/i.test(p.name)&&!/brow/i.test(p.name));const face=parts.find(p=>/male/i.test(p.name));
    const meanZ=p=>p.positions.filter((_,i)=>i%3===2).reduce((a,b)=>a+b,0)/(p.positions.length/3);
    const flip=eyes&&face&&meanZ(eyes)<meanZ(face);
    for(const part of parts)for(let i=0;i<part.positions.length;i+=3){part.positions[i]*=flip?-1:1;part.positions[i+2]*=flip?-1:1;}
    return {model:{source:'Quaternius Universal Base Characters Standard (CC0)',height:.24,parts},images,summary:{maxY,cut,flip,parts:parts.map(p=>({name:p.name,triangles:p.indices.length/3}))}};
  });
  await writeFile(new URL('head.json',destination),JSON.stringify(result.model));
  for(const [name,data]of Object.entries(result.images))await writeFile(new URL(name+'.png',destination),Buffer.from(data,'base64'));
  await writeFile(new URL('LICENSE.txt',destination),await readFile(join(root,'License_Standard.txt')));
  console.log(result.summary);
}finally{await browser?.close();server.kill();}
