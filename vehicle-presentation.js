// Keep fallback headlights, bumpers and plates attached while the chassis crumples.
export function bindVehicleAttachments(car) {
  car.attachments=[];
  for(const part of car.pivot.children) {
    if(!part.isMesh||Math.abs(part.position.z)<2)continue;
    const light=part.material?.isMeshBasicMaterial;
    car.attachments.push({part,sign:Math.sign(part.position.z),offset: light ? 0 : (part.scale.x > 1.8 ? .01 : .001)});
    if(light)part.position.y-=.04;
  }
}
export function updateVehicleAttachments(car) {
  for(const {part,sign,offset} of car.attachments||[])part.position.z=sign*(car.body.scale.z/2+offset);
}
export function stuntReward(result) {
  if(!result?.wheels||result.rebound||result.distance<=18)return 0;
  return 100+(result.flips+result.rolls)*150;
}
