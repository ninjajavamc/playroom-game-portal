import { test, expect } from '@playwright/test';
import { inspectScene } from './helpers.js';
import { LIMIT } from '../world.js';
async function start(page,developer=false) {
  await page.goto(developer?'/?dev=1':'/');await page.getByRole('button',{name:/Jetzt spielen/}).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-photo-assets','ready',{timeout:25000});
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-detailed-car','ready',{timeout:20000});
  await inspectScene(page);
}
const actorPosition=page=>page.evaluate(()=>{const p=window.__testScene.getObjectByName('player').position;return {x:p.x,y:p.y,z:p.z};});

test('Mauskamera, echte Sprintgeschwindigkeit, klarere Karte und anklickbares Straßen-Navi',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
  await expect(page.locator('#developer-tools')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__testScene.getObjectsByProperty('name','vehicle').length)).toBeGreaterThan(70);
  await page.evaluate(async()=>{
    const T=await import('/vendor/three.module.js'),original=T.PerspectiveCamera.prototype.updateMatrixWorld;
    T.PerspectiveCamera.prototype.updateMatrixWorld=function(...args){const result=original.apply(this,args);window.__testCamera=this;return result;};
    window.__testScene.getObjectByName('player').position.set(0,.18,-70);
  });
  await page.keyboard.down('w');await expect.poll(async()=>parseInt(await page.locator('#speed').innerText())).toBeGreaterThan(10);
  const walking=parseInt(await page.locator('#speed').innerText());await page.keyboard.down('Shift');
  await expect.poll(async()=>parseInt(await page.locator('#speed').innerText())).toBeGreaterThan(walking+5);
  await page.keyboard.up('Shift');await page.keyboard.up('w');await expect.poll(async()=>parseInt(await page.locator('#speed').innerText())).toBe(0);
  await page.evaluate(()=>window.__testScene.getObjectByName('player').position.set(0,.18,-70));await page.waitForTimeout(300);
  const before=await page.evaluate(()=>window.__testCamera.position.toArray());
  await page.mouse.move(700,500);await page.mouse.down({button:'right'});await page.mouse.move(1050,440,{steps:10});await page.mouse.up({button:'right'});
  await expect.poll(async()=>page.evaluate(before=>Math.hypot(window.__testCamera.position.x-before[0],window.__testCamera.position.z-before[2]),before)).toBeGreaterThan(2);
  const player=await actorPosition(page);expect(Math.abs(player.x)).toBeLessThan(.01);expect(Math.abs(player.z+70)).toBeLessThan(.01);
  await page.keyboard.press('m');await page.getByRole('button',{name:'Karte vergrößern'}).click();
  const rect=await page.locator('#city-map').boundingBox();
  await page.locator('#city-map').click({position:{x:rect.width*(.5+48/(LIMIT+8)),y:rect.height*(.5+22/(LIMIT+8))}});
  await page.screenshot({path:'test-results/navigation-map.png'});
  await page.getByRole('button',{name:/Schließen/}).click();await expect(page.locator('#navigation-panel')).toBeVisible();
  const distance=parseInt(await page.locator('#navigation-distance').innerText());expect(distance).toBeGreaterThan(60);expect(distance).toBeLessThan(80);
  await page.screenshot({path:'test-results/navigation.png'});
  await page.keyboard.press('m');await page.locator('#clear-waypoint').click();await page.locator('#close-map').click();await expect(page.locator('#navigation-panel')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Lokales Entwickler-Handy: Auto spawnen, Flugtempo, No-Clip und Karten-Teleport',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page,true);
  const phone=page.locator('#developer-tools');await expect(phone.getByRole('button',{name:'Entwickler-Handy öffnen'})).toBeVisible();
  const count=await page.evaluate(()=>window.__testScene.getObjectsByProperty('name','vehicle').length);
  await page.keyboard.press('F2');await phone.getByRole('button',{name:'Sportwagen',exact:true}).click();
  await expect(phone.locator('#status')).toContainText('vor dir gespawnt');
  expect(await page.evaluate(()=>window.__testScene.getObjectsByProperty('name','vehicle').length)).toBe(count+1);
  await phone.locator('#fly').check();await phone.locator('#speed').focus();await page.keyboard.press('End');await expect(phone.locator('#speed-value')).toHaveText('100 m/s');
  await page.screenshot({path:'test-results/developer-phone.png'});
  await page.keyboard.press('F2');const before=await actorPosition(page);
  await page.keyboard.down(' ');await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up(' ');await page.keyboard.up('w');
  const after=await actorPosition(page);expect(after.y-before.y).toBeGreaterThan(20);expect(after.z-before.z).toBeGreaterThan(20);
  await expect(page.locator('#mode')).toHaveText('DEVELOPER · FLUG');await expect(page.locator('#player-health')).toHaveText('100 %');
  await page.keyboard.press('m');const rect=await page.locator('#city-map').boundingBox();await page.locator('#city-map').click({position:{x:rect.width/2,y:rect.height/2}});
  await page.keyboard.press('F2');await phone.getByRole('button',{name:'Zum Karten-Ziel'}).click();
  await expect(phone.locator('#status')).toHaveText('Zum Ziel versetzt.');await page.keyboard.press('F2');
  const target=await actorPosition(page);expect(Math.hypot(target.x,target.z)).toBeLessThan(5);expect(errors).toEqual([]);
});

test('Tatsächliche Stadtbank: sauber landen und herunterlaufen; Testexplosion sichtbar mit Nachbarschaden',async({page})=>{
  await start(page,true);const phone=page.locator('#developer-tools');await page.keyboard.press('F2');await phone.locator('#fly').check();await page.keyboard.press('F2');
  await page.evaluate(()=>window.__testScene.getObjectByName('player').position.set(9,3,35.85));
  await page.keyboard.press('F2');await phone.locator('#fly').uncheck();await page.keyboard.press('F2');
  await expect.poll(async()=>Math.abs((await actorPosition(page)).y-.745)).toBeLessThan(.01);
  await page.keyboard.down('s');await page.waitForTimeout(650);await page.keyboard.up('s');
  expect((await actorPosition(page)).z).toBeLessThan(34);expect((await actorPosition(page)).y).toBeCloseTo(.375,2);
  await page.keyboard.press('F2');await phone.getByRole('button',{name:'Zum Start',exact:true}).click();await phone.getByRole('button',{name:'Explosion testen',exact:true}).click();await page.keyboard.press('F2');
  await expect.poll(()=>page.evaluate(()=>!!window.__testScene.getObjectByName('explosion'))).toBe(true);
  expect(await page.evaluate(()=>window.__testScene.getObjectsByProperty('name','vehicle').filter(c=>Math.hypot(c.position.x+4,c.position.z-18)>1&&c.children[0]?.children[0]?.scale.z<4.59).length)).toBeGreaterThan(0);
  await page.screenshot({path:'test-results/explosion.png'});await expect(page.locator('#player-health')).toHaveText('100 %');
});
