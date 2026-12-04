import { blocked } from './world.js?v=variety-7';
export function meleeTarget(position,yaw,targets,index){
  let best=null,score=Infinity;
  for(const target of targets){
    if(target.mesh.visible===false||target.down>0||target.health<=0)continue;
    const p=target.mesh.position,dx=p.x-position.x,dz=p.z-position.z,distance=Math.hypot(dx,dz),dy=(p.y||0)-(position.y||0);
    if(distance>1.95||Math.abs(dy)>1.4)continue;
    const alignment=distance>.001?(dx*Math.sin(yaw)+dz*Math.cos(yaw))/distance:1;
    if(distance>.45&&alignment<.34)continue;
    let visible=true;const steps=Math.max(1,Math.ceil(distance/.15));
    for(let i=1;i<steps;i++){const t=i/steps;if(blocked(position.x+dx*t,position.z+dz*t,.07,index,(position.y||0)+1.2+dy*t,.18)){visible=false;break;}}
    const rank=distance+(1-alignment)*.3;
    if(visible&&rank<score){score=rank;best=target;}
  }
  return best;
}
