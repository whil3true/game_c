import {metaNew} from './game.js';
import {items,unlocks,ENEMIES} from './content.js';
export const slot='game-c.archives.v1';
export const keys={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',light:'Mouse0',heavy:'KeyF',block:'Mouse2',roll:'Space',cast:'KeyQ',heal:'KeyR',use:'KeyC',interact:'KeyE',inventory:'Tab',map:'KeyM',pause:'Escape'};
export function blank(lang='en'){return {version:1,meta:metaNew(),settings:{lang,quality:'medium',scale:1,brightness:1,sensitivity:1,shadows:true,effects:true,post:true,master:.72,music:.48,sfx:.78,keys:{...keys}},run:null,last:null};}
function validRun(r){
  if(!r||!Number.isInteger(r.seed)||r.seed<0||r.outcome||!Array.isArray(r.seen)||!Array.isArray(r.enemies)||!r.rooms||!r.hunt||!r.stats||!r.p||!Array.isArray(r.payouts)||!Array.isArray(r.edges)||!Array.isArray(r.shots)||!Array.isArray(r.lootPool))return false;
  const p=r.p;
  return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.face)&&p.hp>0&&Number.isFinite(p.st)&&items[p.weapon]?.kind==='weapon'&&items[p.spell]?.kind==='spell'&&Array.isArray(p.gear)&&Array.isArray(p.relics)&&p.gear.every(id=>items[id])&&p.relics.every(id=>items[id]?.kind==='relic')&&typeof p.bag==='object'&&r.seen.includes(r.now)&&r.rooms[r.now]&&r.enemies.every(e=>ENEMIES[e.type]&&Number.isFinite(e.x)&&Number.isFinite(e.z));
}
export function readSave(storage,lang){
  try{
    const raw=storage.getItem(slot);if(raw===null)return {data:blank(lang),issue:null};
    const d=JSON.parse(raw);
    if(d.version!==1||!d.meta||!Number.isSafeInteger(d.meta.shards)||d.meta.shards<0||!Array.isArray(d.meta.unlocked)||!d.meta.unlocked.every(id=>unlocks.includes(id))||!d.settings||!(d.run===null||validRun(d.run)))throw Error('invalid');
    const base=blank(lang);d.settings={...base.settings,...d.settings,keys:{...keys,...d.settings.keys}};return {data:d,issue:null};
  }catch{return {data:blank(lang),issue:'storage'};}
}
export function writeSave(storage,data){
  try{storage.setItem(slot,JSON.stringify(data));return true;}catch{return false;}
}
export function closeRun(data,s){
  if(!s.outcome)return;
  data.last={outcome:s.outcome,time:s.time,stats:{...s.stats},explored:s.seen.length,weapon:s.p.weapon,shield:s.p.shield,spell:s.p.spell,relics:[...s.p.relics],seed:s.seed};
  data.run=null;
}

