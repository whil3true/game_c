import {generate,route,dist,bearing,paths,nearest,visible} from '../src/world.js';
import {newRun,metaNew,context,huntSite,grant,equip,barriers} from '../src/game.js';
import {fixture} from './fixtures.mjs';
import {pilot} from './pilot.js';
const idle=p=>({aim:p.yaw,input:{},act:''});
export function episode(kind,variant=kind==='hunt-hide'?1:0){
 const seed=kind==='gate'?74:kind.startsWith('hunt')?7:81917,w=generate(seed),meta=metaNew();
 let s;
 if(kind==='gate')s=newRun(w,meta);
 else if(kind.startsWith('hunt')){
   s=newRun(w,meta);const g=context(w,s,meta);s.entered=true;s.goal='heart';s.time=92;s.hunt.age=60;
   const candidates=[];
   for(const n of w.nodes){
     if(n.type!=='junction')continue;
     Object.assign(s.p,{x:n.x,z:n.z});s.now=n.id;if(huntSite(g)===null)continue;
     for(const id of paths(w,n.id).keys){
       if(w.nodes[id].type!==(kind==='hunt-rescue'?'haven':'treasure'))continue;
       const way=route(w,n.id,id,k=>!['boss','outside'].includes(w.nodes[k].type));
       if(way.length>=3&&!way.slice(1,-1).some(k=>['haven','treasure'].includes(w.nodes[k].type)))candidates.push({n,way,len:way.length});break;
     }
   }
   candidates.sort((a,b)=>a.len-b.len);const best=candidates[variant%candidates.length];if(!best)throw Error('Missing legal escape fixture');
   s.now=best.n.id;s.seen=route(w,w.start,s.now);s.edges=s.seen.slice(1).map((id,i)=>[id,s.seen[i]].sort((a,b)=>a-b).join('-'));
   s.lastVisited=s.seen.at(-2);Object.assign(s.p,{x:best.n.x,z:best.n.z,yaw:bearing(best.n,w.nodes[best.n.links[0]]),pitch:.045});s.p.face=s.p.yaw;
   return {s,destination:best.way.at(-1),start:s.now};
 }else if(kind==='heart')s=fixture('boss-approach',seed);
 else{
   s=fixture('combat',seed);if(kind==='maul'||kind==='daggers'){
     const gear=kind==='maul'?['hammer','anvil','weight']:['twins','briar','glass'];
     for(const id of gear)grant(s,id);equip(context(w,s,meta),gear[0]);
   }
 }
 return {s,start:s.now};
}
function walk(g,id,run=true){
 const p=g.s.p,n=nearest(g.w,p),target=g.w.nodes[id],path=route(g.w,n.id,id,k=>g.w.nodes[k].type!=='boss'||id===g.w.boss);
 let q=target;if(path.length>1){const next=g.w.nodes[path[1]],door=n.doors.find(d=>d.id===next.id);q=visible(g.w,p,next,g.bars)?next:visible(g.w,p,door.mid,g.bars)?door.mid:n;}
 return {aim:bearing(p,q),input:{z:1,run},act:''};
}
export function director(g,kind,config){
 const {w,s}=g,p=s.p,base=s.time,gate=w.nodes[w.gate],fight=gate.links.find(id=>w.nodes[id].type==='battle'),altar=gate.links.find(id=>w.nodes[id].type==='altar');
 const ai=pilot(g,kind==='gate'?[w.start,w.gate,fight,w.gate,altar]:undefined);
 let firstSight=null,hiding=false,defended=false,rolled=false;
 return ()=>{
   const elapsed=s.time-base;
   if(kind==='gate')return s.rooms[altar].claimed?idle(p):ai.step();
   if(kind==='heart'){
     if(!s.bossDown&&s.seal===null)return {aim:bearing(p,w.nodes[w.boss]),input:{z:1},act:''};
     return ai.step();
   }
   if(kind.startsWith('hunt')){
     const h=s.hunt,guard=s.enemies.find(e=>e.type==='guardian');
     if(h.stage==='done')return idle(p);
     if(!guard){const mark=w.nodes[h.node??config.start];return {aim:bearing(p,mark),input:{},act:''};}
     const d=dist(guard,p),sight=visible(w,guard,p,g.bars);
     if(firstSight===null&&(h.stage==='chase'||sight&&d<19))firstSight=elapsed;
     if(firstSight===null){const id=nearest(w,guard).id;return walk(g,id,false);}
     if(elapsed-firstSight<1.6){return {aim:bearing(p,guard),input:{},act:''};}
     if(dist(p,w.nodes[config.destination])<3||hiding){hiding=true;return idle(p);}
     const out=walk(g,config.destination,true);
     if(sight&&d<18&&Math.cos(out.aim-bearing(p,guard))<-.74){out.aim+=Math.PI;out.input.z=-1;}
     return out;
   }
   const foes=s.enemies.filter(e=>e.home===s.seal&&e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b));
   if(!foes.length||s.seal===null)return idle(p);
   if(kind==='shield'&&elapsed<12){
     const e=foes[0],distance=dist(p,e),aim=bearing(p,e);
     if(!defended){if(g.events.some(ev=>ev.type==='block')||p.st<87)defended=true;else return {aim,input:{z:distance>2?1:0,block:true},act:''};}
     if(!rolled&&e.state==='wind'&&e.timer<.25&&!p.act){rolled=true;return {aim,input:{x:1},act:'roll'};}
   }
   return ai.step();
 };
}

