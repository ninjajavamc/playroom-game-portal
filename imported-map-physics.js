export function importedCarBlocked(grid,x,z,yaw,width=2.1,length=4.6){
 if(grid.carBlocked)return grid.carBlocked(x,z,yaw,width,length);
 const s=Math.sin(yaw),c=Math.cos(yaw);
 const rows=Math.ceil(length/.35),columns=Math.ceil(width/.35);for(let a=0;a<=rows;a++)for(let b=0;b<=columns;b++){const along=-length/2+length*a/rows,side=-width/2+width*b/columns;if(grid.blocked(x+s*along+c*side,z+c*along-s*side,.09))return true;}
 return false;
}
export function moveImportedBody(grid,point,dx,dz,{yaw=0,width=2.1,length=4.6,car=false,radius=.32}={}){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));let hit=false;
 const blocked=(x,z)=>car?importedCarBlocked(grid,x,z,yaw,width,length):grid.blocked(x,z,radius);
 for(let i=0;i<steps;i++){const x=point.x+dx/steps,z=point.z+dz/steps;
 if(dx){if(!blocked(x,point.z)&&Math.abs(grid.height(x,point.z,point.y)-point.y)<.45)point.x=x;else hit=true;}
 if(dz){if(!blocked(point.x,z)&&Math.abs(grid.height(point.x,z,point.y)-point.y)<.45)point.z=z;else hit=true;}
 const ground=grid.height(point.x,point.z,point.y);if(Number.isFinite(ground))point.y=ground;
 }return hit;
}
