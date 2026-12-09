import * as T from './vendor/three.module.js';
import { MeshBVH,CENTER } from './vendor/mesh-bvh.js';
// Query the real 3-D city, including roads below ground and bridge/tunnel ceilings.
// The raster remains a navigation aid only; it is not a solid wall through a tunnel.
export function importedWorldCollision(root){
 root.updateMatrixWorld(true);const entries=[];
 root.traverse(mesh=>{if(!mesh.isMesh||/water|fountain/i.test(mesh.material?.name||''))return;const geometry=mesh.geometry;if(!geometry.boundsTree)geometry.boundsTree=new MeshBVH(geometry,{strategy:CENTER,maxLeafTris:12});const inverse=mesh.matrixWorld.clone().invert(),scale=new T.Vector3().setFromMatrixScale(mesh.matrixWorld);entries.push({mesh,tree:geometry.boundsTree,inverse,scale:Math.min(scale.x,scale.y,scale.z)});});
 const ray=new T.Ray(),localRay=new T.Ray(),hitPoint=new T.Vector3(),direction=new T.Vector3(),origin=new T.Vector3(),segment=new T.Line3(),capsuleBox=new T.Box3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),carBox=new T.Box3(),matrix=new T.Matrix4(),localMatrix=new T.Matrix4(),q=new T.Quaternion(),unit=new T.Vector3(1,1,1);
 function firstHit(from,dir,maxDistance){let nearest=maxDistance,result=null;ray.set(from,dir);for(const entry of entries){localRay.copy(ray).applyMatrix4(entry.inverse);const hit=entry.tree.raycastFirst(localRay,T.DoubleSide,0,nearest/entry.scale);if(!hit)continue;hitPoint.copy(hit.point).applyMatrix4(entry.mesh.matrixWorld);const distance=hitPoint.distanceTo(from);if(distance<nearest){nearest=distance;result={point:hitPoint.clone(),distance,normal:hit.face.normal.clone().transformDirection(entry.mesh.matrixWorld)};}}return result;}
 function height(x,z,reference,{step=.44,drop=2.2}={}){if(!Number.isFinite(reference))return NaN;origin.set(x,reference+step,z);direction.set(0,-1,0);const hit=firstHit(origin,direction,step+drop);return hit&&Math.abs(hit.normal.y)>.45?hit.point.y:NaN;}
 function blocked(x,z,radius,foot,height=1.82,step=.4){if(!Number.isFinite(foot))return true;const r=Math.min(radius,Math.max(.02,(height-step)/2));a.set(x,foot+step+r,z);b.set(x,foot+height-r,z);
 for(const entry of entries){segment.start.copy(a).applyMatrix4(entry.inverse);segment.end.copy(b).applyMatrix4(entry.inverse);const localRadius=r/entry.scale;capsuleBox.makeEmpty().expandByPoint(segment.start).expandByPoint(segment.end);capsuleBox.min.addScalar(-localRadius);capsuleBox.max.addScalar(localRadius);
 const segmentLength=segment.start.distanceTo(segment.end);localRay.set(segment.start,direction.subVectors(segment.end,segment.start).normalize());
 if(entry.tree.shapecast({intersectsBounds:box=>box.intersectsBox(capsuleBox),intersectsTriangle:triangle=>{if(segmentLength>.0001&&localRay.intersectTriangle(triangle.a,triangle.b,triangle.c,false,c)&&c.distanceTo(segment.start)<segmentLength)return true;return triangle.closestPointToSegment(segment,c,d)<localRadius-.003/entry.scale;}}))return true;}return false;
 }
 function carBlocked(x,z,yaw,width,length,foot,carHeight=1.35,pitch=0){if(!Number.isFinite(foot))return true;// Low curbs are handled by the step/ground solver, not as damaging bumper walls.
 carBox.min.set(-width/2,.4,-length/2);carBox.max.set(width/2,carHeight,length/2);origin.set(x,foot+.025,z);q.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));matrix.compose(origin,q,unit);for(const entry of entries){localMatrix.multiplyMatrices(entry.inverse,matrix);if(entry.tree.intersectsBox(carBox,localMatrix))return true;}return false;}
 function clipCamera(from,desired){direction.subVectors(desired,from);const distance=direction.length();if(distance<.001)return;direction.divideScalar(distance);const hit=firstHit(from,direction,distance);if(hit)desired.copy(from).addScaledVector(direction,Math.max(.15,hit.distance-.16));}
 function clearance(x,z,foot){origin.set(x,foot+.2,z);direction.set(0,1,0);const hit=firstHit(origin,direction,20);return hit?hit.distance+.2:Infinity;}
 return {height,blocked,carBlocked,clipCamera,clearance,entries:entries.length};
}
