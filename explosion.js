export function applyBlast(source, position, vehicles, people, playerPosition, hurtPlayer, onVehicleDamage = () => {}, radius = 12) {
  if(source.blastApplied)return 0;
  source.blastApplied=true;
  const distance=p=>Math.hypot(p.x-position.x,(p.y||0)-(position.y||0),p.z-position.z);
  let damaged=0;
  for(const car of vehicles) {
    if(car===source||car.submerged)continue;
    const d=distance(car.mesh.position); if(d>=radius)continue;
    const amount=Math.max(.5,100*(1-d/radius)); car.health=Math.max(0,car.health-amount);
    onVehicleDamage(car,amount);damaged++;
  }
  for(const person of people)if(person.mesh.visible&&person.down<=0) {
    const d=distance(person.mesh.position);if(d>=radius)continue;
    person.health=Math.max(0,(person.health??100)-160*(1-d/radius));
    if(person.health<=0)person.down=60;
  }
  const d=distance(playerPosition);if(d<radius)hurtPlayer(160*(1-d/radius));
  return damaged;
}
