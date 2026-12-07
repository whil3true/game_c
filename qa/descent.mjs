import {generate,route,dist,bearing,visible} from '../src/world.js';
import {newRun,metaNew,context,tick,strike,dodge,consume,cast,choose,interact,equip,maxHP,attackSpec,portal} from '../src/game.js';
import {items} from '../src/content.js';
import {pathToFileURL} from 'node:url';
import {pilot,command} from './pilot.js';
export function descend(seed,limit=2500){
 const w=generate(seed),meta=metaNew(),s=newRun(w,meta),g=context(w,s,meta),bot=pilot(g);
 let decision,phase2=false;
 for(let f=0;f<limit*60&&!s.outcome;f++){
   if(f%3===0){decision=bot.step();command(g,decision);}
   tick(g,1/60,decision.input);if(g.events.some(e=>e.type==='phase'))phase2=true;g.events.length=0;
 }
 return {seed,outcome:s.outcome,t:+s.time.toFixed(2),phase2,meta,stats:s.stats,hp:s.p.hp,gear:s.p.weapon,visited:s.seen.length,route:bot.plan.length,progress:bot.log.at(-1),node:s.now,seal:s.seal,pos:[s.p.x,s.p.z],alive:s.enemies.filter(e=>e.hp>0&&dist(e,s.p)<16).map(e=>[e.type,Math.round(dist(e,s.p)),e.state,Math.round(e.hp)])};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)for(const seed of process.argv.slice(2).map(Number))console.log(JSON.stringify(descend(seed)));

