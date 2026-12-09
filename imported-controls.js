// With a +Z-facing camera, screen-right is -X, not +X (camera uses -Z locally).
export function importedMovement(yaw,forward,right){const norm=Math.max(1,Math.hypot(forward,right));return {x:(Math.sin(yaw)*forward-Math.cos(yaw)*right)/norm,z:(Math.cos(yaw)*forward+Math.sin(yaw)*right)/norm};}
export function driveImportedVehicle(car,throttle,screenRight,brake,dt,handbrake=false){
 const speed=Math.abs(car.speed),old=car.speed,opposite=throttle&&Math.sign(throttle)!==Math.sign(old)&&speed>.25;
 if(brake||handbrake||opposite){const force=brake?10.5:opposite?9.5:6;car.speed=Math.sign(old)*Math.max(0,speed-force*dt);}
 else if(car.health>0&&throttle){const limit=throttle>0?(car.maxSpeed||38):8,power=(throttle>0?9.5:4)*(1-.65*Math.min(1,speed/limit)**1.2);car.speed+=throttle*power*dt;}
 const resistance=(.18+.0013*car.speed*car.speed)*dt;car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-resistance);car.speed=car.health<=0?0:Math.max(-8,Math.min(car.maxSpeed||38,car.speed));
 const target=-screenRight*.5/(1+Math.abs(car.speed)/18);car.steer=(car.steer||0)+(target-(car.steer||0))*(1-Math.exp(-5.5*dt));
 const yawRate=car.speed/2.7*Math.tan(car.steer),grip=handbrake?5.5:8.3,limit=Math.min(1.5,grip/Math.max(1.5,Math.abs(car.speed))),actual=Math.max(-limit,Math.min(limit,yawRate));car.yaw+=actual*dt;
 const rollTarget=Math.max(-.05,Math.min(.05,-actual*car.speed*.004));car.roll=(car.roll||0)+(rollTarget-(car.roll||0))*(1-Math.exp(-5*dt));car.drifting=handbrake&&speed>8;car.slip=0;
}
