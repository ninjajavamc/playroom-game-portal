// Road graph is sampled from the imported visible asphalt, never the old city's grid.
export function importedRoadGraph(grid,spacing=4){
 const {minX,minZ,maxX,maxZ}=grid.bounds,nodes=[],lookup=new Map(),x0=Math.ceil(minX/spacing)*spacing,z0=Math.ceil(minZ/spacing)*spacing;
 for(let z=z0;z<=maxZ;z+=spacing)for(let x=x0;x<=maxX;x+=spacing){if(!grid.road(x,z)||grid.blocked(x,z,2.4))continue;const id=nodes.length;lookup.set(`${x},${z}`,id);nodes.push({id,x,z,y:grid.height(x,z),edges:[]});}
 function segment(a,b){const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z));let last=a.y;for(let i=1;i<=steps;i++){const t=i/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=grid.height(x,z);if(!grid.road(x,z)||grid.blocked(x,z,2.4)||Math.abs(y-last)>.45)return false;last=y;}return true;}
 for(const a of nodes)for(const [dx,dz]of[[spacing,0],[0,spacing],[spacing,spacing],[-spacing,spacing]]){const id=lookup.get(`${a.x+dx},${a.z+dz}`);if(id!==undefined&&segment(a,nodes[id])){a.edges.push(id);nodes[id].edges.push(a.id);}}
 function nearest(point){let best=null,distance=Infinity;for(const node of nodes){const d=(node.x-point.x)**2+(node.z-point.z)**2;if(d<distance){best=node;distance=d;}}return best;}
 function search(start){const parents=new Int32Array(nodes.length).fill(-1),distance=new Float64Array(nodes.length).fill(Infinity),queue=[];if(!start)return {parents,distance,queue};parents[start.id]=start.id;distance[start.id]=0;queue.push(start.id);for(let q=0;q<queue.length;q++){const a=nodes[queue[q]];for(const id of a.edges){if(parents[id]>=0)continue;parents[id]=a.id;distance[id]=distance[a.id]+Math.hypot(nodes[id].x-a.x,nodes[id].z-a.z);queue.push(id);}}return {parents,distance,queue};}
 function path(from,to){const start=nearest(from),goal=typeof to.id==='number'?to:nearest(to);if(!start||!goal)return [];const {parents}=search(start);if(parents[goal.id]<0)return [];const result=[];for(let id=goal.id;;id=parents[id]){result.push(nodes[id]);if(id===start.id)break;}return result.reverse();}
 return {nodes,nearest,search,path};
}
export const IMPORTED_CITY_SCALE=2522.359848828125/880;
export const IMPORTED_CAR_LENGTH=4.6;
export function scaleImportedCity(root){root.scale.setScalar(IMPORTED_CITY_SCALE);root.position.y=.13*(1-IMPORTED_CITY_SCALE);root.updateMatrixWorld(true);}
export function importedPlaces(graph,spawn){
 const start=graph.nearest(spawn),search=graph.search(start),reachable=search.queue.map(id=>graph.nodes[id]);if(!start||reachable.length<2)return [];
 const used=[start],pick=ideal=>{let best=null,rank=Infinity;for(const n of reachable){const d=search.distance[n.id];if(d<100||used.some(p=>Math.hypot(n.x-p.x,n.z-p.z)<60))continue;const score=Math.abs(d-ideal);if(score<rank){rank=score;best=n;}}if(best)used.push(best);return best;};
 const places=[{...start,id:'depot',kind:'depot',name:'Kurierdepot',color:'#dcda79'}];
 // Keep nearby services on this same connected asphalt component.
 const workshop=reachable.find(n=>search.distance[n.id]>=32&&search.distance[n.id]<=60);if(workshop)places.push({...workshop,id:'workshop',kind:'workshop',name:'Werkstatt',color:'#81d6e4'});
 const clinic=[...reachable].reverse().find(n=>search.distance[n.id]>=65&&search.distance[n.id]<=100);if(clinic)places.push({...clinic,id:'clinic',kind:'clinic',name:'Erste Hilfe',color:'#e4a8a0'});
 for(let i=0;i<3;i++){const node=pick(150+i*170);if(node)places.push({...node,id:`delivery-${i}`,kind:'delivery',name:['Hafenlieferung','Stadtlieferung','Fernlieferung'][i],color:'#a7d790',reward:120+i*60});}
 return places;
}
