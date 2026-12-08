import * as T from './vendor/three.module.js';
const CONTACT_OFFSETS=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
// One-time rasterisation; movement does not raycast a million triangles per frame.
export function importedMapGrid(root,cell=1){
 root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),minX=Math.floor(box.min.x)-2,minZ=Math.floor(box.min.z)-2,w=Math.ceil((box.max.x-minX+2)/cell),h=Math.ceil((box.max.z-minZ+2)/cell),heights=new Float32Array(w*h).fill(NaN),lowerHeights=new Float32Array(w*h).fill(NaN),solid=new Uint8Array(w*h),roads=new Uint8Array(w*h);
 const id=(x,z)=>{const a=Math.floor((x-minX)/cell),b=Math.floor((z-minZ)/cell);return a<0||b<0||a>=w||b>=h?-1:b*w+a;};
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3(),edge=new T.Vector3();
 root.traverse(o=>{if(!o.isMesh||/water|fountain/i.test(o.material.name))return;const g=o.geometry,p=g.attributes.position,index=g.index,road=/asphalt/i.test(o.material.name);
 for(let t=0;t<(index?.count||p.count);t+=3){a.fromBufferAttribute(p,index?index.getX(t):t).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,index?index.getX(t+1):t+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,index?index.getX(t+2):t+2).applyMatrix4(o.matrixWorld);
 const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y);if((low>2.5&&!road)||high<-.4)continue;normal.subVectors(b,a).cross(edge.subVectors(c,a));const length=normal.length();if(length<.0001)continue;
 if(((road&&Math.abs(normal.y)/length>.65)||(Math.abs(normal.y)/length>.97&&high-low<.25))&&low>-.4){
 const x0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-minX)/cell)),x1=Math.min(w-1,Math.floor((Math.max(a.x,b.x,c.x)-minX)/cell)),z0=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)-minZ)/cell)),z1=Math.min(h-1,Math.floor((Math.max(a.z,b.z,c.z)-minZ)/cell)),det=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(det)<.00001)continue;
 for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const px=minX+(x+.5)*cell,pz=minZ+(z+.5)*cell,u=((b.z-c.z)*(px-c.x)+(c.x-b.x)*(pz-c.z))/det,v=((c.z-a.z)*(px-c.x)+(a.x-c.x)*(pz-c.z))/det;if(u<-.001||v<-.001||u+v>1.001)continue;const i=z*w+x,y=u*a.y+v*b.y+(1-u-v)*c.y;const previous=heights[i];if(!Number.isFinite(previous)||y>previous){heights[i]=y;if(road)roads[i]=1;else if(!Number.isFinite(previous)||y-previous>.08)roads[i]=0;}else if(road&&previous-y<.08)roads[i]=1;if(!Number.isFinite(lowerHeights[i])||y<lowerHeights[i])lowerHeights[i]=y;}
 }else if(high>.8&&low<2.1&&Math.abs(normal.y)/length<.7){for(const [p1,p2]of[[a,b],[b,c],[c,a]]){const steps=Math.max(1,Math.ceil(Math.hypot(p2.x-p1.x,p2.z-p1.z)/(.4*cell)));for(let s=0;s<=steps;s++){const f=s/steps,i=id(p1.x+(p2.x-p1.x)*f,p1.z+(p2.z-p1.z)*f);if(i>=0)solid[i]=1;}}}
 }});
 function blocked(x,z,r=.3){for(const [dx,dz]of CONTACT_OFFSETS){const i=id(x+dx*r,z+dz*r);if(i<0||solid[i]||!Number.isFinite(heights[i]))return true;}return false;}
 let spawn=null,rank=Infinity;for(let i=0;i<roads.length;i++){if(!roads[i]||solid[i])continue;const x=minX+(i%w+.5)*cell,z=minZ+(Math.floor(i/w)+.5)*cell,score=x*x+z*z;if(score<rank&&!blocked(x,z,5)){spawn={x,z,y:heights[i]};rank=score;}}
 return {blocked,spawn,bounds:{minX,minZ,maxX:box.max.x,maxZ:box.max.z},road(x,z){const i=id(x,z);return i>=0&&!!roads[i];},height(x,z,reference){const i=id(x,z);if(i<0)return NaN;if(Number.isFinite(reference)&&heights[i]>reference+.45)return lowerHeights[i];return heights[i];},cells:w*h,wallCells:solid.reduce((s,n)=>s+n,0)};
}
