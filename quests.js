export const POLICE_DESK = { x: 6, z: 12 };
export const EVIDENCE = { x: 48, z: 0 };
export const POLICE_REWARD = 600;
export const JOBS = [
  { title: 'Fundtasche abholen', destination: EVIDENCE, reward: 600, instruction: 'Hole die Fundtasche am Rathaus ab und bring sie zur Wache.' },
  { title: 'Medizintransport', destination: { x: -48, z: 12 }, reward: 750, instruction: 'Hole das Notfallpaket am Krankenhaus ab und liefere es zur Wache.' },
  { title: 'Hafenpatrouille', destination: { x: 288, z: 96 }, reward: 900, instruction: 'Kontrolliere den Hafenpunkt und melde dich danach an der Wache zurück.' },
  { title: 'Stadtpark kontrollieren', destination: { x: -192, z: -96 }, reward: 650, instruction: 'Überprüfe den Kontrollpunkt am Westpark und kehre zurück.' },
];
export function questInfo(quest) { return JOBS[(quest.jobIndex || 0) % JOBS.length]; }
export function questGoal(quest) { return quest.stage === 'pickup' ? questInfo(quest).destination : POLICE_DESK; }
export function interactPolice(quest, position, wanted) {
  if (wanted) return { type: 'blocked', message: 'Mit Fahndung kannst du keinen Polizeiauftrag annehmen.' };
  if (quest.cooldown > 0) return { type: 'blocked', message: 'Die Wache bereitet den nächsten Auftrag vor.' };
  const goal = questGoal(quest);
  if (Math.hypot(position.x - goal.x, position.z - goal.z) > 7) return { type: 'far' };
  if (quest.stage === 'idle') {
    quest.jobIndex = quest.serial || 0; quest.stage = 'pickup';
    return { type: 'started', message: `${questInfo(quest).instruction} Belohnung: $${questInfo(quest).reward}.` };
  }
  if (quest.stage === 'pickup') {
    quest.stage = 'return';
    return { type: 'picked-up', message: 'Fundtasche abgeholt. Bring sie zurück zur Wache und drücke I.' };
  }
  const reward = questInfo(quest).reward;
  quest.stage = 'idle'; quest.cooldown = 20; quest.serial = (quest.serial || 0) + 1;
  return { type: 'reward', amount: reward, message: `Auftrag erledigt! + $${reward} für deine Hilfe.` };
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
