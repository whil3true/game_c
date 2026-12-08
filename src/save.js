import {siteCount} from './world.js';
import {metaNew} from './game.js';
import {items,unlocks,ENEMIES} from './content.js';
export const slot='game-c.archives.v1';
export const keys={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',light:'Mouse0',heavy:'KeyF',block:'Mouse2',roll:'Space',cast:'KeyQ',heal:'KeyR',use:'KeyC',interact:'KeyE',inventory:'Tab',map:'KeyM',pause:'Escape'};
export function blank(lang='en'){return {version:1,meta:metaNew(),settings:{lang,quality:'medium',scale:1,brightness:1,sensitivity:1,shadows:true,effects:true,post:true,master:.72,music:.48,sfx:.78,keys:{...keys}},run:null,last:null};}
function validRun(r){
  if(!r||!Number.isInteger(r.seed)||r.seed<0||r.outcome||!Array.isArray(r.seen)||!Array.isArray(r.enemies)||!r.rooms||!r.hunt||!r.stats||!r.p||!Array.isArray(r.payouts)||!Array.isArray(r.edges)||!Array.isArray(r.shots)||!Array.isArray(r.lootPool))return false;
  const p=r.p,ids=Object.keys(r.rooms),layout=r.layout??1,count=siteCount(layout);if(![1,2,3].includes(layout))return false;
  if(!Number.isFinite(r.time)||!Number.isInteger(r.now)||ids.length!==count||!r.seen.every(id=>Number.isInteger(id)&&id>=0&&id<count)||!(r.seal===null||r.rooms[r.seal])||!['idle','warn','chase','search','done'].includes(r.hunt.stage))return false;
  if(![p.yaw,p.pitch,p.face,p.hp,p.st,p.spellCD,r.hunt.left].every(Number.isFinite)||!items[p.quick]||!items[p.shield]||!r.lootPool.every(id=>items[id]))return false;
  if(!Object.values(r.rooms).every(room=>room&&['quiet','sealed','clear'].includes(room.status)&&Array.isArray(room.options)))return false;
  return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.face)&&p.hp>0&&Number.isFinite(p.st)&&items[p.weapon]?.kind==='weapon'&&items[p.spell]?.kind==='spell'&&Array.isArray(p.gear)&&Array.isArray(p.relics)&&p.gear.every(id=>items[id])&&p.relics.every(id=>items[id]?.kind==='relic')&&typeof p.bag==='object'&&r.seen.includes(r.now)&&r.rooms[r.now]&&r.enemies.every(e=>ENEMIES[e.type]&&Number.isFinite(e.x)&&Number.isFinite(e.z));
}
export function readSave(storage,lang){
  try{
    const raw=storage.getItem(slot);if(raw===null)return {data:blank(lang),issue:null,raw:null};
    const d=JSON.parse(raw);
    if(d.version!==1||!d.meta||!Number.isSafeInteger(d.meta.shards)||d.meta.shards<0||!Array.isArray(d.meta.unlocked)||!d.meta.unlocked.every(id=>unlocks.includes(id))||!d.settings||!(d.run===null||validRun(d.run)))throw Error('invalid');
    const base=blank(lang);d.settings={...base.settings,...d.settings,keys:{...keys,...d.settings.keys}};for(const [key,min,max] of [['scale',.5,1.25],['brightness',.65,1.65],['sensitivity',.25,2.5],['master',0,1],['music',0,1],['sfx',0,1]]){
      const v=d.settings[key];d.settings[key]=Number.isFinite(v)?Math.max(min,Math.min(max,v)):base.settings[key];
    }
    if(!['ru','en'].includes(d.settings.lang))d.settings.lang=base.settings.lang;
    return {data:d,issue:null,raw};
  }catch{return {data:blank(lang),issue:'storage',raw:null};}
}
export function writeSave(storage,data){
  try{storage.setItem(slot,JSON.stringify(data));return true;}catch{return false;}
}
export function closeRun(data,s){
  if(!s.outcome)return;
  data.last={outcome:s.outcome,time:s.time,stats:{...s.stats},explored:s.seen.length,weapon:s.p.weapon,shield:s.p.shield,spell:s.p.spell,relics:[...s.p.relics],seed:s.seed};
  data.run=null;
}

