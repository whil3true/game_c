import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,route,dist,bearing,visible} from '../src/world.js';
import {ENEMIES,items} from '../src/content.js';
import {newRun,metaNew,context,tick,barriers,huntSite,grant,cast,consume,strike,dodge,harm,interact,choose,equip,maxHP,attackSpec,hiddenDoor} from '../src/game.js';
const step=(g,n,input={})=>{for(let i=0;i<n;i++)tick(g,1/60,input);};
function setup(seed=510){const w=generate(seed),meta=metaNew(),s=newRun(w,meta);return context(w,s,meta);}
function position(g,n,dx=0,dz=0){Object.assign(g.s.p,{x:n.x+dx,z:n.z+dz});g.s.now=n.id;if(!g.s.seen.includes(n.id))g.s.seen.push(n.id);}
function practice(){
 const g=setup(),n=g.w.nodes.find(n=>n.type==='junction'&&n.links.length>1);position(g,n);g.s.entered=true;g.s.hunt.eligible=false;
 const e=g.s.enemies.find(v=>v.type==='soldier');g.s.enemies=[e];Object.assign(e,{home:n.id,x:n.x,z:n.z+1.5,hp:500,max:500,roam:false,root:50,state:'idle',fire:0,bleed:0});
 g.s.p.face=g.s.p.yaw=0;return {g,p:g.s.p,e,n};
}
test('all twelve weapons resolve light and heavy sweeps, respect aim and stamina, with a timed chain',()=>{
 for(const item of Object.values(items).filter(i=>i.kind==='weapon'))for(const heavy of [false,true]){
   const {g,p,e}=practice();grant(g.s,item.id);equip(g,item.id);
   assert.ok(strike(g,heavy));const a=p.act;assert.ok(a.cost>0);step(g,Math.ceil((a.wind+a.hit+.04)*60));assert.ok(e.hp<500,item.id+' hit');assert.equal(a.hits.length,1);
   const dealt=500-e.hp;step(g,Math.ceil(a.recover*60)+2);assert.ok(strike(g));assert.equal(p.combo,1);
   p.yaw=p.face=Math.PI;p.act=null;p.st=100;strike(g,heavy);step(g,75);assert.equal(e.hp,500-dealt,item.id+' behind');p.st=0;assert.equal(strike(g),false);
 }
});
test('directional shield, guard break, dodge window and heavy shield efficiency',()=>{
 const {g,p,e}=practice();p.blocking=true;harm(g,e,20);assert.equal(p.hp,100);assert.equal(p.st,86);
 p.inv=0;p.st=6;harm(g,e,20);assert.equal(p.act.kind,'break');assert.equal(p.st,0);assert.equal(p.hp,80);
 p.act=null;p.inv=0;p.st=100;p.face=Math.PI;p.blocking=true;harm(g,e,10);assert.equal(p.hp,70);
 p.inv=0;p.act=null;p.blocking=false;assert.ok(dodge(g));p.act.t=.12;harm(g,e,50);assert.equal(p.hp,70);
 p.act=null;p.inv=0;p.face=0;p.blocking=true;p.st=100;grant(g.s,'pavise');equip(g,'pavise');grant(g.s,'strap');harm(g,e,20);assert.ok(p.st>94);
});
test('four invocations and all six consumables spend resources and expire',()=>{
 for(const spell of ['cinder','hex','peal','ward']){
  const {g,p,e}=practice();grant(g.s,spell);equip(g,spell);assert.ok(cast(g));assert.ok(p.spellCD>0);assert.equal(cast(g),false);step(g,26);
  if(spell==='ward'){const old=p.hp;harm(g,e,20);assert.ok(p.hp>old-6);assert.equal(p.wards,2);}
  else {assert.ok(e.hp<500,spell);if(spell==='hex')assert.ok(e.hex>0);}
 }
 for(const id of ['flask','oil','snare','dust','flare','veil']){
  const {g,p,e}=practice();e.root=0;grant(g.s,id);const old=p.bag[id];p.hp=35;const before=dist(p,e);
  assert.ok(consume(g,id));assert.equal(p.bag[id],old-1);
  if(id==='flask')assert.equal(p.hp,73);if(id==='oil')assert.ok(e.fire>0);if(id==='snare')assert.equal(e.root,4);
  if(id==='dust')assert.ok(dist(p,e)>before+2);if(id==='flare')assert.equal(p.light,35);if(id==='veil')assert.equal(p.veil,12);
 }
});
test('three functional builds and curse trade-offs, healing, stamina and kill effects',()=>{
 const dagger=practice();for(const id of ['twins','briar','glass','chain'])grant(dagger.g.s,id);
 equip(dagger.g,'twins');dagger.p.hits=4;strike(dagger.g);step(dagger.g,21);assert.ok(dagger.e.hp<469);assert.ok(dagger.e.bleed>0);
 const heavy=practice();for(const id of ['hammer','anvil','weight','scale','breath','sip'])grant(heavy.g.s,id);equip(heavy.g,'hammer');
 assert.ok(attackSpec(heavy.p,true).poise>110);heavy.p.hp=50;heavy.e.hp=10;strike(heavy.g,true);step(heavy.g,59);assert.equal(heavy.e.state,'dead');assert.equal(heavy.g.s.stats.kills,1);assert.equal(heavy.p.hp,53);assert.ok(heavy.p.st>84);
 const curse=practice();for(const id of ['thorn','husk','lens','vial','root'])grant(curse.g.s,id);assert.equal(maxHP(curse.p),95);curse.p.hp=25;consume(curse.g,'flask');assert.equal(curse.p.hp,62.5);curse.p.act=null;cast(curse.g);assert.ok(curse.p.spellCD<5);step(curse.g,13);assert.ok(curse.e.hp<467);
});
test('room seals, optional hidden doorway and one payout survive a serialized reload',()=>{
 const g=setup(),n=g.w.secrets[0],d=n.doors[0],f=bearing(n,d.mid);Object.assign(g.s.p,{x:d.mid.x+Math.sin(f),z:d.mid.z+Math.cos(f)});
 assert.equal(hiddenDoor(g).id,n.id);assert.ok(barriers(g.w,g.s).includes(n.hiddenWall));assert.equal(interact(g),'secret');
 assert.ok(!barriers(g.w,g.s).includes(n.hiddenWall));position(g,n,1.5);assert.equal(interact(g),'loot');assert.ok(choose(g,g.s.rooms[n.id].options[0]));assert.equal(g.s.stats.secrets,1);
 const r=context(g.w,structuredClone(g.s),structuredClone(g.meta));assert.equal(interact(r),null);assert.equal(r.s.rooms[n.id].revealed,true);assert.equal(r.s.stats.earned,g.s.stats.earned);
});
function huntReady(){
 const g=setup(7),s=g.s,w=g.w;s.entered=true;s.seen=w.nodes.slice(1,7).map(n=>n.id);s.hunt.eligible=true;s.hunt.age=60;
 const site=w.nodes.find(n=>{if(n.type!=='junction')return false;position(g,n);return huntSite(g)!==null;});assert.ok(site);
 s.lastVisited=site.links[0];return {g,s,w,site};
}
test('hunt scheduling uses escape paths, blocked sight, warnings and excludes dead ends, battles and sanctuaries',()=>{
 const {g,s,w,site}=huntReady(),spawn=huntSite(g);assert.ok(route(w,site.id,spawn).length>=3);assert.ok(!visible(w,site,w.nodes[spawn]));
 assert.ok(w.nodes.some(n=>n.type==='haven'&&route(w,site.id,n.id,id=>id!==spawn).length>2));
 grant(s,'ear');step(g,1);assert.equal(s.hunt.stage,'warn');assert.ok(s.hunt.left>=9.9);const before=s.hunt.left;step(g,35);assert.ok(s.hunt.left<before);
 for(const n of w.nodes.filter(n=>['haven','treasure','boss','battle','elite'].includes(n.type)||n.links.length===1).slice(0,40)){position(g,n);assert.equal(huntSite(g),null);}
 position(g,site);s.seal=site.id;assert.equal(huntSite(g),null);
});
test('hunt search persists out of sight, treasure is protected, sanctuary ends it, deferred combat warns then seals',()=>{
 const {g,s,w,site}=huntReady();step(g,1);s.hunt.left=.01;step(g,2);const guard=s.enemies.find(e=>e.type==='guardian');assert.ok(guard);assert.ok(['search','chase'].includes(s.hunt.stage));
 const treasury=w.nodes.find(n=>n.type==='treasure'&&dist(n,guard)>40);position(g,treasury);step(g,4);assert.equal(s.hunt.stage,'search');assert.ok(s.hunt.left>0);
 const to=w.nodes.find(n=>n.type==='battle'&&dist(n,guard)>35);position(g,to);step(g,2);assert.equal(s.seal,null);assert.ok(s.rooms[to.id].deferred);
 s.hunt.left=.01;step(g,3);assert.equal(s.hunt.stage,'done');assert.equal(s.seal,null);assert.ok(s.warning.t>0);step(g,96);assert.equal(s.seal,to.id);
 const other=huntReady();step(other.g,1);other.s.hunt.left=.01;step(other.g,2);position(other.g,other.w.nodes.find(n=>n.type==='haven'));step(other.g,1);assert.equal(other.s.hunt.stage,'done');assert.ok(!other.s.enemies.some(e=>e.type==='guardian'));
});
test('hunt can be absent, is invulnerable to control and is cancelled before boss activation',()=>{
 assert.ok(Array.from({length:15},(_,i)=>newRun(generate(i+1),metaNew()).hunt.eligible).includes(false));
 const {g,s,w,site}=huntReady();step(g,1);s.hunt.left=.01;step(g,2);const e=s.enemies.find(e=>e.type==='guardian');position(g,site);Object.assign(e,{x:s.p.x,z:s.p.z+1});s.p.yaw=0;strike(g,true);step(g,49);assert.equal(e.hp,1);
 s.p.act=null;grant(s,'snare');consume(g,'snare');assert.equal(e.root,0);
 position(g,w.nodes[w.boss]);step(g,1);assert.equal(s.hunt.stage,'done');assert.equal(s.seal,w.boss);
});

test('the six archetypes telegraph before distinct lunges, guard breaks, casts, radial strikes and ambushes',()=>{
 const make=(type,mode=0)=>{const a=practice();Object.assign(a.e,{type,root:0,state:'idle',attack:mode,face:Math.PI,x:a.p.x,z:a.p.z+1.6});a.e.hp=a.e.max=ENEMIES[type].hp;return a;};
 for(const type of ['soldier','skitter','knight','cult','spawn','statue']){
   const {g,e,p}=make(type,type==='spawn'?2:type==='soldier'?1:0);
   if(type==='statue'){e.state='sleep';step(g,1);assert.equal(e.state,'wake');assert.equal(p.hp,100);step(g,60);}
   else step(g,1);
   assert.equal(e.state,'wind',type);assert.equal(p.hp,100);
   const from={x:e.x,z:e.z},ticks=Math.ceil(e.timer*60)+1;
   step(g,ticks,{block:type==='knight'});assert.equal(e.state,'release',type);
   if(type==='cult'){assert.ok(g.s.shots.some(q=>q.who==='enemy'));assert.equal(p.hp,100);}
   else{assert.ok(p.hp<100,type);if(type==='skitter'||type==='soldier')assert.ok(dist(e,from)>.4);if(type==='knight')assert.equal(p.act.kind,'break');if(type==='spawn')assert.ok(g.events.some(ev=>ev.type==='pulse'));}
 }
});
test('a spell cast down at the floor expires below a standing target',()=>{
 const {g,p,e}=practice();p.pitch=.87;e.z=p.z+4.0;assert.ok(cast(g));step(g,36);assert.equal(g.s.shots.length,0);assert.equal(e.hp,500);
});

test('each of the four altar offers applies its price or benefit once',()=>{
 const g=setup(81917),{s,w}=g;
 for(const [kind,id] of ['heal','tithe','offering','respite'].entries()){
   const n=w.nodes.find(n=>n.type==='altar'&&s.rooms[n.id].altar===kind);
   assert.ok(n);position(g,n);s.p.hp=50;s.p.spellCD=3;s.p.light=0;
   assert.equal(interact(g),'loot');assert.ok(s.rooms[n.id].options.includes(id));
   const shards=g.meta.shards;
   if(id==='tithe'){s.p.hp=12;assert.equal(choose(g,id),false);s.p.hp=50;}
   assert.ok(choose(g,id));assert.equal(choose(g,id),false);assert.equal(interact(g),null);
   if(id==='heal')assert.equal(s.p.hp,88);
   if(id==='tithe'){assert.equal(s.p.hp,38);assert.equal(g.meta.shards,shards+8);}
   if(id==='offering')assert.equal(g.meta.shards,shards+6);
   if(id==='respite'){assert.equal(s.p.light,35);assert.equal(s.p.spellCD,0);}
 }
});
