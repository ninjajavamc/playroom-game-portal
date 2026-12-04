import { isLocalDeveloper } from './developer-access.js?v=meadow-6';

// Deliberately NOT copied to GitHub Pages. No PIN or client-side "owner login" fiction.
export function createDeveloperPhone(api) {
  if(!isLocalDeveloper(location.href))throw new Error('Entwickler-Handy ist nur lokal verfügbar.');
  const host=document.createElement('div');host.id='developer-tools';document.body.appendChild(host);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
    :host{position:fixed;right:20px;top:82px;z-index:90;font:14px system-ui;color:#ecf4ff}
    button,select,input{font:inherit}button{cursor:pointer;border:1px solid #536781;border-radius:10px;background:#293b52;color:white;padding:10px}button:hover{background:#405b7a}
    #launcher{background:#283744}section{width:300px;max-height:76vh;overflow:auto;background:#111b2b;border:4px solid #45566d;border-radius:30px;padding:20px;box-shadow:0 12px 50px #000b}
    [hidden]{display:none!important}header{display:flex;justify-content:space-between;align-items:center}h2{font-size:20px;margin:6px 0}h3{margin:18px 0 8px}p,small{color:#a9bdd1;font-size:12px;line-height:1.5}label{display:flex;justify-content:space-between;gap:12px;margin:14px 0}input[type=range]{width:170px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}#status{min-height:36px;color:#bce9c7}
  </style>
  <button id="launcher" aria-label="Entwickler-Handy öffnen">📱 Developer · F2</button>
  <section id="phone" aria-label="Lokales Entwickler-Handy" hidden>
    <header><h2>Developer</h2><button id="close" aria-label="Handy schließen">✕</button></header>
    <small>LOKALE TESTVERSION · NICHT IM ÖFFENTLICHEN SPIEL</small>
    <h3>Bewegung</h3>
    <label>Fliegen / No-Clip <input id="fly" type="checkbox"></label>
    <label>Unverwundbar <input id="god" type="checkbox" checked></label>
    <label>Tempo <output id="speed-value">30 m/s</output></label><input id="speed" type="range" min="5" max="100" value="30" aria-label="Flugtempo">
    <p>Flug: WASD · Leertaste hoch · C runter.<br>Rechte Maustaste: umsehen · F2: Handy.</p>
    <h3>Fahrzeug herunterladen / spawnen</h3>
    <p>Lokaler Fahrzeugkatalog – vorhandene Spielmodelle, kein fremder Download nötig.</p>
    <div class="grid"><button data-car="sedan">Limousine</button><button data-car="compact">Kleinwagen</button><button data-car="sport">Sportwagen</button><button data-car="van">Transporter</button><button data-car="suv">Geländewagen</button></div>
    <h3>Schnell testen</h3>
    <div class="grid"><button id="heal">Heilen / reparieren</button><button id="damage">Auto beschädigen</button><button id="explode">Explosion testen</button><button id="money">+ $10.000</button><button id="law">Fahndung löschen</button><button id="target">Zum Karten-Ziel</button><button id="start">Zum Start</button><button id="map">Karte öffnen</button></div>
    <p id="status" role="status">Unverwundbarkeit ist für lokale Tests aktiv.</p>
  </section>`;
  const $=selector=>root.querySelector(selector);let open=false;
  function toggle(value=!open){open=value;$('#phone').hidden=!open;$('#launcher').hidden=open;api.setOpen(open);}
  $('#launcher').onclick=()=>toggle(true);$('#close').onclick=()=>toggle(false);
  window.addEventListener('keydown',event=>{if(event.key==='F2'&&!event.repeat&&api.running()){event.preventDefault();toggle();}});
  $('#fly').onchange=()=>api.setFlying($('#fly').checked);
  $('#god').onchange=()=>api.setGod($('#god').checked);
  $('#speed').oninput=()=>{api.setSpeed(Number($('#speed').value));$('#speed-value').value=`${$('#speed').value} m/s`;};
  root.querySelectorAll('[data-car]').forEach(button=>button.onclick=()=>{$('#status').textContent=api.spawn(button.dataset.car);});
  for(const [id,action]of [['heal',api.heal],['damage',api.damage],['explode',api.explode],['money',api.money],['law',api.clearLaw],['target',api.toWaypoint],['start',api.toStart]])$(`#${id}`).onclick=()=>{$('#status').textContent=action();};
  $('#map').onclick=()=>{toggle(false);api.map();};
  return {hide(){toggle(false);host.hidden=true;},show(){host.hidden=false;},open(){host.hidden=false;toggle(true);}};
}
