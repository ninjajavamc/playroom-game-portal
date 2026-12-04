import { inWater } from './world.js?v=meadow-6';
export const WATER_GROUND = -1.13;
export function shouldSwim(position,alreadySwimming=false) { return inWater(position.x,position.z)&&(alreadySwimming||position.y<=-.9); }
