export const HILLS=[
  {x:-500,z:-210,rx:35,rz:25,h:2.6},
  {x:-493,z:-125,rx:33,rz:20,h:2.2},
  {x:-505,z:-35,rx:38,rz:28,h:3.4},
  {x:-496,z:70,rx:34,rz:22,h:2.8},
  {x:-500,z:180,rx:40,rz:30,h:4},
];
export function naturalElevation(x,z){
  let height=0;
  for(const hill of HILLS){const r=((x-hill.x)/hill.rx)**2+((z-hill.z)/hill.rz)**2;if(r<1)height=Math.max(height,hill.h*(1-r)**2);}
  return height;
}
export function terrainSlope(x,z,yaw){
  const dx=Math.sin(yaw)*.25,dz=Math.cos(yaw)*.25,h=naturalElevation(x,z),front=naturalElevation(x+dx,z+dz),back=naturalElevation(x-dx,z-dz);
  return {height:h,slope:(front-back)/.5,curvature:(front+back-2*h)/(.25*.25)};
}
