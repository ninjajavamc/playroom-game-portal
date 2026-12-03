export const POLICE_DESK = { x: 6, z: 12 };
export const EVIDENCE = { x: 48, z: 0 };
export const POLICE_REWARD = 600;
export function questGoal(quest) {
  return quest.stage === 'pickup' ? EVIDENCE : POLICE_DESK;
}
export function interactPolice(quest, position, wanted) {
  if (wanted) return { type: 'blocked', message: 'Mit Fahndung kannst du keinen Polizeiauftrag annehmen.' };
  if (quest.cooldown > 0) return { type: 'blocked', message: 'Die Wache bereitet den nächsten Auftrag vor.' };
  const goal = questGoal(quest);
  if (Math.hypot(position.x - goal.x, position.z - goal.z) > 7) return { type: 'far' };
  if (quest.stage === 'idle') {
    quest.stage = 'pickup';
    return { type: 'started', message: 'Polizeiauftrag: Hole die gesicherte Fundtasche am Rathaus ab. Dein erstes Auto ist dafür freigegeben.' };
  }
  if (quest.stage === 'pickup') {
    quest.stage = 'return';
    return { type: 'picked-up', message: 'Fundtasche abgeholt. Bring sie zurück zur Wache und drücke I.' };
  }
  quest.stage = 'idle'; quest.cooldown = 20;
  return { type: 'reward', amount: POLICE_REWARD, message: `Auftrag erledigt! + $${POLICE_REWARD} für deine Hilfe.` };
}
export function loadProgress(storage) {
  try {
    const save = JSON.parse(storage.getItem('playroom-city-v1'));
    if (save && Number.isSafeInteger(save.completed) && save.completed >= 0 && save.completed < 1000000) {
      return { completed: save.completed, money: Number.isSafeInteger(save.money) && save.money >= 0 && save.money < 1000000000 ? save.money : save.completed * 250 };
    }
  } catch { /* Corrupt or unavailable storage must not break the game. */ }
  return { completed: 0, money: 0 };
}
