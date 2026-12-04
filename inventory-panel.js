export function attachInventory(getInventory,equip,onOpen,weapons) {
  const dialog=document.querySelector('#inventory-dialog'),list=document.querySelector('#inventory-list');
  function show(){
    list.replaceChildren();const inventory=getInventory();
    for(const [id,weapon]of Object.entries(weapons)){
      const owned=!!inventory.owned[id],row=document.createElement('div'),label=document.createElement('p'),button=document.createElement('button');
      label.textContent=`${weapon.name} · ${owned?`${inventory.ammo[id]||0} Schuss`:'Noch nicht gekauft – im Waffenladen erhältlich'}`;
      button.type='button';button.textContent=inventory.equipped===id?'Ausgerüstet':'Ausrüsten';button.disabled=!owned||inventory.equipped===id;
      button.onclick=()=>{equip(id);show();};row.append(label,button);list.append(row);
    }
    const unarmed=document.createElement('button');unarmed.type='button';unarmed.textContent='Ohne Waffe';unarmed.onclick=()=>{equip(null);show();};list.append(unarmed);
    if(!dialog.open){onOpen(true);dialog.showModal();}
  }
  dialog.addEventListener('keydown',event=>event.stopPropagation());dialog.addEventListener('close',()=>onOpen(false));
  document.querySelector('#inventory-button').onclick=show;
  return {open:show,get isOpen(){return dialog.open;}};
}
