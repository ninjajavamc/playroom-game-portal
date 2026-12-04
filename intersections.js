// Cars reserve a crossing before entering, and only if there is space beyond it.
export function vehicleAhead(car,fx,fz,cars,range=6.2){
  const p=car.mesh.position;return cars.some(other=>{if(other===car||other.submerged||Math.abs(other.mesh.position.y-p.y)>2)return false;const ox=other.mesh.position.x-p.x,oz=other.mesh.position.z-p.z,ahead=ox*fx+oz*fz;return ahead>0&&ahead<range&&Math.abs(ox*fz-oz*fx)<2.3;});
}
export function createIntersectionControl() {
  const leases=new Map();
  function inside(p,x,z,r=8){return Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r;}
  return {
    permit(car,x,z,tx,tz,cars,people,time){
      const key=`${x},${z}`,p=car.mesh.position;let lease=leases.get(key);
      if(lease&&((!lease.car.traffic&&!lease.car.officer)||lease.car.health<=0||lease.car.submerged||!inside(lease.car.mesh.position,x,z,12)||(time-lease.time>5&&Math.abs(lease.car.speed||0)<.1&&Math.hypot(lease.car.mesh.position.x-lease.origin.x,lease.car.mesh.position.z-lease.origin.z)<.2&&!inside(lease.car.mesh.position,x,z)))){leases.delete(key);lease=null;}
      if(lease?.car===car){lease.time=time;return true;}
      if(inside(p,x,z,7)){if(!lease)leases.set(key,{car,time,origin:{x:p.x,z:p.z}});return true;} // Already inside: never strand it at a red light.
      if(lease)return false;
      for(const other of cars){
        if(other===car||other.submerged||Math.abs(other.mesh.position.y-p.y)>2)continue;
        const q=other.mesh.position;
        if(inside(q,x,z,7))return false;
        const along=(q.x-x)*tx+(q.z-z)*tz,side=Math.abs((q.x-x+tz*2.6)*tz-(q.z-z-tx*2.6)*tx);
        if(along>0&&along<17&&side<2.25&&Math.abs(other.speed||0)<2)return false;
      }
      if(people.some(q=>Math.abs((q.y||0)-p.y)<2&&inside(q,x,z,6)))return false;
      leases.set(key,{car,time,origin:{x:p.x,z:p.z}});return true;
    },
  };
}
