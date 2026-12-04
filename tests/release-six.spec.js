import { test, expect } from '@playwright/test';
import { inspectScene } from './helpers.js';
import { SHORE } from '../world.js';
async function start(page,url='/'){
  await page.goto(url);await page.getByRole('button',{name:/Jetzt spielen/}).click();await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-photo-assets','ready',{timeout:25000});
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-detailed-car','ready',{timeout:20000});await inspectScene(page);
}
async function command(page,text){await page.keyboard.press('t');await page.locator('#chat-input').fill(text);await page.locator('#chat-input').press('Enter');}

test('Lokaler /developer-Chat und große Jump Area: Anlauf, weiter Sprung, Reifenlandung ohne Schaden',async({page})=>{
  test.setTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
  await expect(page.locator('#developer-tools')).toHaveCount(0);await command(page,'/developer');
  const phone=page.locator('#developer-tools');await expect(phone.locator('#phone')).toBeVisible();await expect(page).toHaveURL(/dev=1/);await page.keyboard.press('F2');
  await command(page,'/jump');await expect.poll(()=>page.evaluate(()=>window.__testScene.getObjectByName('player').position.x)).toBeCloseTo(484);
  await page.keyboard.press('e');await expect(page.locator('#mode')).toHaveText('AM STEUER');
  await page.keyboard.down('w');await expect(page.locator('#mode')).toHaveText('SPRUNG!',{timeout:13000});
  await expect(page.locator('#car-health')).toHaveText('100 %');await page.screenshot({path:'test-results/jump-area-flight.png'});
  await expect(page.locator('#mode')).toHaveText('AM STEUER',{timeout:12000});await page.keyboard.up('w');
  await expect(page.locator('#car-health')).toHaveText('100 %');await expect(page.locator('#water-overlay')).toBeHidden();
  await page.keyboard.press('m');await page.screenshot({path:'test-results/expanded-map.png'});expect(errors).toEqual([]);
});
test('Sturz ins Wasser endet im Schwimmen, Maustaste bewegt und Rückkehr ans Ufer stellt die richtige Höhe her',async({page})=>{
  await start(page);await page.evaluate(shore=>window.__testScene.getObjectByName('player').position.set(0,.18,shore-1),SHORE);
  await page.keyboard.down('w');await expect(page.locator('#mode')).toHaveText('SCHWIMMEN');await page.keyboard.up('w');
  const before=await page.evaluate(()=>window.__testScene.getObjectByName('player').position.z);
  await page.mouse.move(700,500);await page.mouse.down();await page.waitForTimeout(500);await page.mouse.up();
  expect(await page.evaluate(()=>window.__testScene.getObjectByName('player').position.z)).toBeGreaterThan(before+1);
  await page.screenshot({path:'test-results/water-fall-swim.png'});await page.keyboard.down('s');await expect(page.locator('#mode')).toHaveText('ZU FUSS',{timeout:5000});await page.keyboard.up('s');
  expect(await page.evaluate(()=>window.__testScene.getObjectByName('player').position.y)).toBeCloseTo(.18,2);
});
test('Explodiertes Detailauto bleibt matt verkohlt, unbenutzbar und per normalem F nicht wiederbelebbar',async({page})=>{
  await start(page,'/?dev=1');await page.keyboard.press('F2');await page.locator('#developer-tools').getByRole('button',{name:'Explosion testen',exact:true}).click();await page.keyboard.press('F2');
  await expect.poll(()=>page.evaluate(()=>!!window.__testScene.getObjectByName('explosion'))).toBe(true);await page.waitForTimeout(1500);
  const burned=await page.evaluate(()=>{let count=0;window.__testScene.getObjectByName('vehicle').traverse(p=>{if(p.material?.userData.charred&&p.material.roughness===1)count++;});return count;});expect(burned).toBeGreaterThan(20);
  await page.screenshot({path:'test-results/burnt-wreck.png'});await page.evaluate(()=>window.__testScene.getObjectByName('player').position.set(-2,.18,18));
  await page.keyboard.press('e');await expect(page.locator('#mode')).toHaveText('ZU FUSS');await expect(page.locator('#toast')).toContainText('Wrack');
  await page.keyboard.press('f');await expect(page.locator('#toast')).toContainText('nicht mehr fahrbereit');
});
test('iPad: analoges Lenken bei hohem Tempo schlägt nicht mehr abrupt voll aus',async({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:3001',viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),page=await context.newPage();await start(page);
  await page.evaluate(()=>window.__testScene.getObjectByName('player').position.set(-2,.18,14));await page.locator('#touch-enter').tap();await expect(page.locator('#mode')).toHaveText('AM STEUER');
  const rect=await page.locator('#joystick').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2,r=rect.width*.37,cdp=await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:y-r}]});await expect.poll(async()=>parseInt(await page.locator('#speed').innerText())).toBeGreaterThan(80);
  const before=await page.evaluate(()=>window.__testScene.getObjectByName('vehicle').rotation.y);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+r*.55,y:y-r*.83}]});await page.waitForTimeout(600);
  const after=await page.evaluate(()=>window.__testScene.getObjectByName('vehicle').rotation.y);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  expect(Math.abs(after-before)).toBeLessThan(.4);expect(Math.abs(after-before)).toBeGreaterThan(.02);await page.screenshot({path:'test-results/ipad-gentle-steering.png'});await context.close();
});
test('Inventar zeigt im Waffenladen gekaufte Waffen, Munition und Ausrüsten/Entwaffnen',async({page})=>{
  await page.addInitScript(()=>{localStorage.setItem('playroom-city-v1',JSON.stringify({completed:0,money:600}));});await start(page);
  await page.evaluate(()=>window.__testScene.getObjectByName('player').position.set(16,.18,-6));await page.keyboard.press('i');await expect(page.locator('#shop-dialog')).toBeVisible();
  await page.locator('[data-weapon="pistol"]').click();await page.getByRole('button',{name:'Zurück auf die Straße'}).click();await page.keyboard.press('b');
  const inventory=page.locator('#inventory-dialog');await expect(inventory).toBeVisible();await expect(inventory).toContainText('18 Schuss');
  await inventory.getByRole('button',{name:'Ohne Waffe'}).click();await inventory.getByRole('button',{name:'Zurück',exact:true}).click();await expect(page.locator('#weapon-panel')).toBeHidden();
  await page.keyboard.press('b');await page.locator('#inventory-list>div').first().getByRole('button',{name:'Ausrüsten',exact:true}).click();await inventory.getByRole('button',{name:'Zurück',exact:true}).click();
  await expect(page.locator('#weapon-panel')).toBeVisible();await expect(page.locator('#weapon-ammo')).toHaveText('18');
});
