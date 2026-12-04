export function attachCommandChat(onOpen,runCommand) {
  const panel=document.querySelector('#command-chat'),input=document.querySelector('#chat-input'),log=document.querySelector('#chat-log');let open=false;
  function message(text){const line=document.createElement('p');line.textContent=text;log.appendChild(line);while(log.children.length>24)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;}
  function close(){open=false;panel.hidden=true;input.blur();onOpen(false);document.querySelector('#pause-button').focus();}
  function show(){open=true;panel.hidden=false;onOpen(true);input.focus();}
  document.querySelector('#chat-button').onclick=show;document.querySelector('#chat-close').onclick=close;
  panel.addEventListener('keydown',event=>{if(!open)return;event.stopPropagation();if(event.key==='Escape'){event.preventDefault();close();}});
  panel.addEventListener('submit',async event=>{
    event.preventDefault();const text=input.value.trim();if(!text)return;input.value='';message(`Du: ${text}`);
    if(text.startsWith('/')||['dev','developer'].includes(text.toLowerCase())){try{const result=await runCommand(text);if(result)message(result);}catch{message('Der Befehl konnte nicht ausgeführt werden.');}}
  });
  message('Lokaler Chat, kein Multiplayer. Befehle: /help · /dev · /developer · /map · /jump · /hills · /inventory');
  return {open:show,close,message,get isOpen(){return open;}};
}
