const portal = document.querySelector('#portal');
const game = document.querySelector('#game');
const loading = document.querySelector('#loading');
let instance, starting = false;

async function start() {
  if (starting) return;
  starting = true;
  portal.hidden = true;
  game.hidden = false;
  loading.hidden = false;
  loading.textContent = 'Die Stadt wird aufgebaut …';
  try {
    if (!instance) {
      const { createGame } = await import('./game.js?v=city-theft-2');
      instance = createGame(() => {
        instance.stop();
        game.hidden = true;
        portal.hidden = false;
        document.querySelector('.play-button').focus();
      });
    }
    instance.start();
    loading.hidden = true;
    document.querySelector('#pause-button').focus();
  } catch (error) {
    console.error(error);
    loading.textContent = 'Die 3D-Stadt konnte nicht starten. Bitte verwende einen aktuellen Browser mit WebGL. Klicken, um zurückzukehren.';
    loading.onclick = () => { game.hidden = true; portal.hidden = false; loading.onclick = null; };
  } finally { starting = false; }
}
document.querySelectorAll('.play-button').forEach(button => button.addEventListener('click', start));
