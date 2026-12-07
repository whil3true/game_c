import {generate,route,dist,bearing,visible} from '../src/world.js';
import {newRun,metaNew,context,tick,strike,dodge,consume,cast,choose,interact,equip,maxHP,attackSpec,portal} from '../src/game.js';
import {items} from '../src/content.js';
import {pathToFileURL} from 'node:url';
// A route-aware test player. It knows the graph but obeys normal movement, damage, loot and stamina rules.
export function pilot(g){
 const s=g.s,w=g.w,p=s.p,plan=route(w,w.start,w.boss),visited=new Set(),log=[];let index=1;
 return {log,plan,step(){
  const target=w.nodes[plan[Math.min(index,plan.length-1)]],room=w.nodes[s.now],boss=s.enemies.find(e=>e.type==='boss'),a=p.act;
  let aim=p.yaw,act='',input={x:0,z:0,run:false,block:false},gear='',reward='';
  if(s.bossDown){const end=portal(w);aim=bearing(p,end);if(dist(p,end)<2.6)act='interact';else input.z=1;}
  else {
   const eligible=s.enemies.filter(e=>e.hp>0&&e.type!=='guardian'&&(e.type!=='boss'||s.seal===w.boss)&&dist(p,e)<(s.seal!==null?24:7.8)&&visible(w,p,e,g.bars)).sort((a,b)=>dist(p,a)-dist(p,b));
   let e=eligible[0];
   if(e&&e.roam&&s.seal!==null)e=eligible.find(e=>!e.roam);
   if(e){
     const d=dist(p,e),boss=e.type==='boss',radius=boss?2.05:.45,range=attackSpec(p,false).range+radius-.24;
     aim=bearing(p,e);
     const threat=eligible.find(f=>f.state==='wind'&&f.timer<.27&&dist(f,p)<(f.type==='boss'?7.2:f.type==='cult'?2:3.9));
     const imminent=eligible.some(f=>f.state==='wind'&&f.timer<.63&&dist(f,p)<7);
     if(!a&&threat&&p.st>=24){input.x=1;act='roll';}
     else if(!a&&p.hp<maxHP(p)*.60&&p.bag.flask>0&&!imminent)act='heal';
     else if(d>range){input.z=1;input.block=imminent&&d<4;if(!imminent&&d>7&&e.type==='cult')input.run=true;}
     else if(!a&&p.st>21&&!imminent){
       if(!p.spellCD&&p.spell==='cinder')act='cast';
       else act=(p.st>59&&e.type!=='skitter'&&(e.state==='release'||e.state==='recover'||e.state==='wake'))?'heavy':'light';
     }else input.block=imminent&&p.st>14;
   }else if(!a&&p.hp<maxHP(p)*.75&&p.bag.flask>1)act='heal';
   else if(s.seal!==null){
     // Move into the arena until contact with its living inhabitants.
     const e=s.enemies.find(e=>e.hp>0&&!e.roam&&e.home===s.seal);
     if(e){aim=bearing(p,e);input.z=1;}
   }else if(room.id!==w.start&&room.id!==w.gate&&!s.rooms[room.id].claimed&&!visited.has(room.id)&&dist(p,room)<room.radius&&(['altar','treasure','haven','secret'].includes(room.type)||s.rooms[room.id].status==='clear')){
     aim=bearing(p,room);if(dist(p,room)>2.25)input.z=1;
     else{act='interact';reward='auto';visited.add(room.id);}
   }else{
     if(dist(p,target)<1.9&&index<plan.length-1){index++;log.push({t:Math.round(s.time),node:target.id,hp:Math.ceil(p.hp)});}
     const next=w.nodes[plan[Math.min(index,plan.length-1)]];
     aim=bearing(p,next);input.z=1;input.run=p.st>67;
     // Leave a cut corner via the two actual door midpoints.
     if(!visible(w,p,next,g.bars)&&room.id!==next.id){
       const via=route(w,room.id,next.id),door=room.doors.find(d=>d.id===via[1]);
       if(door){const q=visible(w,p,door.mid,g.bars)?door.mid:room;aim=bearing(p,q);}
     }
   }
  }
  return {aim,input,act,gear,reward};
 }};
}
export function command(g,decision){
 const {s}=g,p=s.p;p.yaw=decision.aim;
 switch(decision.act){
  case 'light':strike(g);break;case 'heavy':strike(g,true);break;case 'roll':dodge(g,decision.input);break;case 'heal':consume(g,'flask');break;case 'cast':cast(g);break;
  case 'interact':if(interact(g)==='loot'&&decision.reward==='auto'){
   const opts=s.rooms[s.now].options;
   const id=(p.hp<75&&opts.includes('heal')?'heal':null)||(['slab','lance','hammer','flask','scale','briar','anvil','root'].find(i=>opts.includes(i)))||opts[0];
   choose(g,id);if(['slab','hammer','lance'].includes(id))equip(g,id);
  }break;
 }
}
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

