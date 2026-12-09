import { loadSettings, saveSettings } from './settings.js?v=realism-3';
const menu = document.querySelector('#main-menu'), game = document.querySelector('#game'), loading = document.querySelector('#loading');
let instance, starting = false;
const quality = document.querySelector('#quality-select'), motion = document.querySelector('#motion-check'), help = document.querySelector('#help-check'), volume = document.querySelector('#volume-slider');
function syncOptions() { const settings = loadSettings(); quality.value = settings.quality; motion.checked = settings.motion; help.checked = settings.help; volume.value = Math.round((settings.volume ?? .45) * 100); }
syncOptions();
document.querySelector('#skin-button').onclick=async()=>{const {openPlayerPicker}=await import('./player-model.js?v=craft-10');openPlayerPicker();};
document.querySelector('#imported-map-button').onclick=async()=>{if(starting)return;starting=true;try{const {openImportedMap}=await import('./imported-map-preview.js?v=tunnel-11');await openImportedMap(()=>{starting=false;});}catch(error){console.error(error);menu.hidden=false;document.querySelector('#imported-map').hidden=true;}finally{starting=false;}};
if(new URLSearchParams(location.search).get('map')==='1')document.querySelector('#imported-map-button').click();
for (const input of [quality, motion, help, volume]) input.addEventListener('change', () => saveSettings({ quality: quality.value, motion: motion.checked, help: help.checked, volume: Number(volume.value) / 100 }));
document.querySelector('#options-button').onclick = () => { syncOptions(); document.querySelector('#options-dialog').showModal(); };
document.querySelector('#help-button').onclick = () => document.querySelector('#help-dialog').showModal();
const fullscreen = document.querySelector('#fullscreen-button'); fullscreen.disabled = !document.fullscreenEnabled;
fullscreen.onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { fullscreen.textContent = 'Vollbild wird hier nicht unterstützt'; } };
document.querySelector('#play-button').onclick = async () => {
  if (starting) return; starting = true; menu.hidden = true; game.hidden = false; loading.hidden = false; loading.textContent = 'City Theft wird geladen …';
  try {
    if (!instance) {
      const { createGame } = await import('./game.js?v=tunnel-11');
      instance = createGame(() => { instance.stop(); game.hidden = true; menu.hidden = false; document.querySelector('#play-button').focus(); });
    }
    instance.start(); loading.hidden = true;
  } catch (error) {
    console.error(error); loading.textContent = 'Die Stadt konnte nicht starten. Bitte verwende einen aktuellen WebGL-Browser. Klicken, um zum Hauptmenü zurückzukehren.';
    loading.onclick = () => { game.hidden = true; menu.hidden = false; loading.onclick = null; };
  } finally { starting = false; }
};
