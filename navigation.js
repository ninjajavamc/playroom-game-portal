import * as THREE from './vendor/three.module.js';
import { ROADS, LIMIT, blocked } from './world.js?v=variety-7';
import { terrainHeight } from './collision.js?v=variety-7';

const closest = (value, roads) => roads.reduce((a,b) => Math.abs(b-value)<Math.abs(a-value)?b:a);
function roadConnections(point, roads) {
  const x=closest(point.x,roads), z=closest(point.z,roads), results=[];
  for (const axis of ['x','z']) {
    const value=point[axis], below=[...roads].reverse().find(r=>r<=value)??roads[0], above=roads.find(r=>r>=value)??roads.at(-1);
    for (const r of new Set([below,above])) {
      const projection=axis==='z'?{x,z:Math.max(roads[0],Math.min(roads.at(-1),point.z))}:{x:Math.max(roads[0],Math.min(roads.at(-1),point.x)),z};
      const node=axis==='z'?{x,z:r}:{x:r,z};
      results.push({ projection,node,cost:Math.abs(point.x-projection.x)+Math.abs(point.z-projection.z)+Math.abs(node.x-projection.x)+Math.abs(node.z-projection.z) });
    }
  }
  return results;
}
export function routeDistance(start, points) { let total=0,last=start; for(const p of points){total+=Math.hypot(p.x-last.x,p.z-last.z);last=p;} return total; }
export function buildRoadRoute(start, goal, roads=ROADS) {
  let best=null,direct=null,score=Infinity;
  for(const a of roadConnections(start,roads)) for(const b of roadConnections(goal,roads)) {
    const sharedRoad=(a.projection.x===b.projection.x&&roads.includes(a.projection.x))||(a.projection.z===b.projection.z&&roads.includes(a.projection.z));
    const shortcut=[a.projection,b.projection,{x:goal.x,z:goal.z}],shortcutCost=routeDistance(start,shortcut);
    if(sharedRoad&&shortcutCost<score){score=shortcutCost;direct=shortcut;}
    const cost=a.cost+b.cost+Math.abs(a.node.x-b.node.x)+Math.abs(a.node.z-b.node.z);
    if(cost<score){score=cost;best={a,b};direct=null;}
  }
  if(direct)return direct.filter((p,i)=>Math.hypot(p.x-(i?direct[i-1].x:start.x),p.z-(i?direct[i-1].z:start.z))>.1);
  if(!best)return [goal];
  const {a,b}=best, points=[a.projection,a.node]; let x=a.node.x,z=a.node.z;
  while(x!==b.node.x){x=roads[roads.indexOf(x)+Math.sign(b.node.x-x)];points.push({x,z});}
  while(z!==b.node.z){z=roads[roads.indexOf(z)+Math.sign(b.node.z-z)];points.push({x,z});}
  points.push(b.projection,{x:goal.x,z:goal.z});
  return points.filter((p,i)=>Math.hypot(p.x-(i?points[i-1].x:start.x),p.z-(i?points[i-1].z:start.z))>.1);
}
export function mapPoint(clientX,clientY,rect,extent=LIMIT+8) { return {x:((clientX-rect.left)/rect.width-.5)*extent*2,z:((clientY-rect.top)/rect.height-.5)*extent*2}; }

export function createNavigation(scene, mapCanvas, getPosition, getColliders, onChange = () => {}, getMapView = () => ({extent:LIMIT+8,x:0,z:0})) {
  const state={waypoint:null,points:[],lastStart:null,timer:0};
  const line=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:'#86c8ff',dashSize:2,gapSize:1,transparent:true,opacity:.8,depthWrite:false}));scene.add(line);line.visible=false;
  const pin=new THREE.Mesh(new THREE.TorusGeometry(1.3,.09,6,32),new THREE.MeshBasicMaterial({color:'#d7b4ff'}));pin.rotation.x=-Math.PI/2;pin.visible=false;scene.add(pin);
  function setWaypoint(point) {
    const index=getColliders(); point={x:Math.max(-LIMIT+3,Math.min(LIMIT-3,point.x)),z:Math.max(-LIMIT+3,Math.min(LIMIT-3,point.z))};
    if(blocked(point.x,point.z,.4,index,.14+terrainHeight(point.x,point.z,index),2)) {
      const x=closest(point.x,ROADS),z=closest(point.z,ROADS);
      point=Math.abs(point.x-x)<Math.abs(point.z-z)?{x,z:point.z}:{x:point.x,z};
    }
    state.waypoint=point;state.points=buildRoadRoute(getPosition(),point);state.lastStart={x:getPosition().x,z:getPosition().z};state.timer=0;pin.visible=true;
    pin.position.set(point.x,.23+terrainHeight(point.x,point.z,index),point.z);onChange();
  }
  mapCanvas.addEventListener('click',event=>{const view=getMapView(),point=mapPoint(event.clientX,event.clientY,mapCanvas.getBoundingClientRect(),view.extent);setWaypoint({x:point.x+view.x,z:point.z+view.z});});
  function clear(){state.waypoint=null;state.points=[];pin.visible=false;line.visible=false;document.querySelector('#navigation-panel').hidden=true;onChange();}
  document.querySelector('#clear-waypoint').onclick=clear;
  return {
    state,setWaypoint,clear,
    update(dt,cameraYaw){
      if(!state.waypoint)return;
      state.timer-=dt;const position=getPosition();
      const directDistance=Math.hypot(position.x-state.waypoint.x,position.z-state.waypoint.z);
      if(!state.lastStart||Math.hypot(position.x-state.lastStart.x,position.z-state.lastStart.z)>12||(!state.points.length&&directDistance>6)){state.points=buildRoadRoute(position,state.waypoint);state.lastStart={x:position.x,z:position.z};state.timer=0;}
      if(directDistance<5)state.points=[];
      while(state.points.length&&Math.hypot(state.points[0].x-position.x,state.points[0].z-position.z)<6)state.points.shift();
      const distance=routeDistance(position,state.points),next=state.points[0]||state.waypoint;
      document.querySelector('#navigation-panel').hidden=false;
      document.querySelector('#navigation-distance').textContent=distance<6?'Ziel erreicht':distance>=1000?`${(distance/1000).toFixed(1)} km`:`${Math.round(distance)} m`;
      const angle=Math.atan2(next.x-position.x,next.z-position.z)-cameraYaw;
      document.querySelector('#navigation-arrow').style.transform=`rotate(${-Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI}deg)`;
      if(state.timer<=0){
        const geometry=new THREE.BufferGeometry().setFromPoints([position,...state.points].map(p=>new THREE.Vector3(p.x,.21+terrainHeight(p.x,p.z,getColliders()),p.z)));
        line.geometry.dispose();line.geometry=geometry;line.computeLineDistances();line.visible=state.points.length>0;state.timer=.35;
      }
    },
    draw(map,cx,cz,large){
      if(!state.waypoint)return;
      map.strokeStyle='#84caff';map.lineWidth=large?1.1:2;map.beginPath();
      [getPosition(),...state.points].forEach((p,i)=>{if(i)map.lineTo(cx(p.x),cz(p.z));else map.moveTo(cx(p.x),cz(p.z));});map.stroke();
      map.fillStyle='#d7b4ff';map.beginPath();map.arc(cx(state.waypoint.x),cz(state.waypoint.z),large?2.1:3.2,0,Math.PI*2);map.fill();
    },
  };
}
