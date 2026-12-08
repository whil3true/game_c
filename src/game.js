import {TAU,clamp,dist,bearing,turn,random,nearest,move,visible,route,paths,protectedType,sealedType} from './world.js';
import {items,families,ENEMIES,pool,unlocks,price,itemTier} from './content.js';
export const metaNew=()=>({shards:0,unlocked:[],runs:0,wins:0});
export function buy(meta,id) {
  if(!unlocks.includes(id)||meta.unlocked.includes(id)||meta.shards<price(id))return false;
  meta.shards-=price(id);meta.unlocked.push(id);return true;
}
export function newRun(w,meta) {
  const pos=w.nodes[w.start], rng=random(w.seed^15871);
  const p={x:pos.x,z:pos.z+(w.layout===3?4.6:1),yaw:Math.PI,face:Math.PI,pitch:w.layout===3?-.19:-.055,hp:100,st:100,weapon:'vigil',shield:'buckler',spell:'cinder',quick:'oil',
    gear:['vigil','buckler','cinder'],relics:[],bag:{flask:3,oil:1},act:null,combo:0,chain:0,spellCD:0,ward:0,wards:0,light:0,veil:0,stDelay:0,inv:0,step:0,motion:0,hits:0,blocking:false};
  const s={seed:w.seed,layout:w.layout,p,time:0,now:w.start,seen:[w.start],edges:[],payouts:[],rooms:{},enemies:[],shots:[],serial:0,
    lootPool:pool(meta.unlocked),stats:{kills:0,clears:0,secrets:0,found:0,earned:0},entered:false,seal:null,warning:null,
    hunt:{eligible:rng()<.64,stage:'idle',left:0,node:null,age:0,seenAt:0,last:null},bossDown:false,outcome:null,hint:'arrival',goal:'enter',lastVisited:w.start,dirty:true};
  for(const n of w.nodes) {
    s.rooms[n.id]={status:'quiet',claimed:false,options:[],altar:n.variant%4};
    if(n.type==='junction'&&n.variant%5<2) {
      const lineup=n.depth===0?['soldier','skitter','statue']:n.depth===1?['skitter','cult','knight','soldier']:['spawn','knight','statue','cult'];
      enemy(s,n,lineup[n.variant%lineup.length],0,true);
      if(n.depth&&n.variant%4===0) enemy(s,n,'soldier',1,true);
    }
  }
  const first=w.nodes[w.gate].links.find(id=>w.nodes[id].type==='battle');
  if(first!=null) {
    const n=w.nodes[first],gate=w.nodes[w.gate],e=enemy(s,gate,'soldier',0,true);
    e.x=(n.x+gate.x)*.5;e.z=(n.z+gate.z)*.5;e.homeX=e.x;e.homeZ=e.z;
  }
  enemy(s,w.nodes[w.boss],'boss',0,false);return s;
}
function enemy(s,n,type,i,roam) {
  const cfg=ENEMIES[type],angle=(i*2.39+n.variant*.45)%TAU,rad=type==='boss'?0:Math.min(n.radius*.49,4.7);
  const x=n.x+Math.sin(angle)*rad,z=n.z+Math.cos(angle)*rad;
  const hp=Math.round(cfg.hp*(1+(type==='boss'?0:n.depth*.13)));
  const e={id:++s.serial,type,home:n.id,x,z,homeX:x,homeZ:z,face:angle,hp,max:hp,roam,state:(type==='boss'||type==='statue')?'sleep':'idle',timer:0,act:0,move:0,attack:0,aim:angle,
    mode:0,root:0,fire:0,bleed:0,hex:0,stagger:0,phase:1,lastX:x,lastZ:z,alert:0};
  s.enemies.push(e);return e;
}
export const has=(p,id)=>p.relics.includes(id);
export const lampStrength=p=>(has(p,'wick')?1.55:1)*(p.light?2:1);
export const sensedSecrets=(w,p)=>has(p,'chalk')?w.secrets.filter(n=>dist(n,p)<42):[];
export const maxHP=p=>100+(has(p,'root')?15:0)-(has(p,'thorn')?20:0);
export const shieldOK=p=>p.shield&&families[items[p.weapon].family].block;
export function attackSpec(p,heavy,combo=0) {
  const w=items[p.weapon],f=families[w.family],weight=w.id==='toll'?1.13:1;
  return {range:f.range*w.reach*(heavy?1.12:1),arc:f.arc*(heavy?1.14:1)*(combo===2?1.12:1),
    wind:f.wind*(heavy?1.65:1)*weight,hit:f.hit*(heavy?1.28:1),recover:f.recover*(heavy?1.32:1)*weight,
    damage:f.damage*w.power*(heavy?1.70:1)*(combo===2?1.23:1),cost:f.cost*(heavy?1.36:1),
    poise:f.poise*(heavy?1.8:1)*(has(p,'weight')?1.6:1)};
}
export function barriers(w,s) {
  const out=s.entered?[w.nodes[w.gate].doors.find(d=>d.id===w.start).bar]:[];
  if(s.seal!==null)out.push(...w.nodes[s.seal].doors.map(d=>d.bar));
  for(const n of w.secrets)if(!s.rooms[n.id].revealed)out.push(n.hiddenWall);
  return out;
}
const evt=(g,type,data={})=>g.events.push({type,...data});
const pay=(g,key,n)=>{const s=g.s;if(s.payouts.includes(key))return;s.payouts.push(key);s.stats.earned+=n;g.meta.shards+=n;s.dirty=true;};
function action(p,kind,total,extra={}) {p.act={kind,t:0,total,...extra};}
function expend(p,n) {if(p.st<n)return false;p.st-=n;p.stDelay=.46;return true;}
export function strike(g,heavy=false) {
  const p=g.s.p;
  if(p.act){if(p.act.kind==='swing'&&p.act.total-p.act.t<.23)p.act.buffer=heavy?'heavy':'light';return false;}
  const combo=p.chain>0?(p.combo+1)%3:0,a=attackSpec(p,heavy,combo);
  if(!expend(p,a.cost))return false;
  p.combo=combo;p.face=p.yaw;p.blocking=false;p.veil=0;
  action(p,'swing',a.wind+a.hit+a.recover,{...a,heavy,combo,hits:[]});evt(g,'swing',{x:p.x,z:p.z});return true;
}
export function dodge(g,input={}) {
  const p=g.s.p;if(p.act||!expend(p,has(p,'moth')?16:23))return false;
  const dir=input.x||input.z?p.yaw-Math.atan2(input.x,input.z):p.yaw;
  action(p,'roll',.52,{dir});p.face=dir;p.blocking=false;evt(g,'step');return true;
}
function shot(g,who,origin,dir,speed,damage,kind) {
  const y=who==='player'?1.12:origin.type==='boss'?3.05:1.28;
  const vy=who==='player'?-speed*Math.tan(clamp(g.s.p.pitch+.035,-.48,.78)):speed*(1.06-y)/Math.max(1,dist(origin,g.s.p));
  g.s.shots.push({id:++g.s.serial,who,y,vy,x:origin.x+Math.sin(dir)*.55,z:origin.z+Math.cos(dir)*.55,dir,speed,damage,kind,ttl:2.5});
}
export function cast(g) {
  const {p}=g.s;if(p.act||p.spellCD>0||!expend(p,13))return false;
  p.face=p.yaw;p.veil=0;action(p,'cast',.42);
  p.spellCD=({cinder:7,peal:10,ward:14,hex:8})[p.spell]*(has(p,'husk')?.65:1);
  const scale=has(p,'lens')?1.4:1;
  if(p.spell==='ward'){p.ward=5;p.wards=3;}
  else if(p.spell==='peal') radial(g,5,e=>{hit(g,e,18*scale,35);knock(g,e,p,1.3);});
  else shot(g,'player',p,p.yaw,14,(p.spell==='hex'?9:24)*scale,p.spell);
  evt(g,'magic',{x:p.x,z:p.z,kind:p.spell});g.s.dirty=true;return true;
}
function radial(g,r,fn) {
  for(const e of g.s.enemies)if(e.hp>0&&e.type!=='guardian'&&(e.type!=='boss'||g.s.seal===g.w.boss)&&dist(e,g.s.p)<r&&visible(g.w,g.s.p,e,g.bars))fn(e);
}
export function consume(g,id) {
  const p=g.s.p;if(p.act||!(p.bag[id]>0)||id==='flask'&&p.hp>=maxHP(p))return false;
  if(id==='flask')p.hp=Math.min(maxHP(p),p.hp+(38+(has(p,'vial')?12:0))*(has(p,'husk')?.75:1));
  if(id==='oil')radial(g,5,e=>{e.fire=5;});
  if(id==='snare')radial(g,5,e=>{if(e.type!=='boss')e.root=4;});
  if(id==='dust')radial(g,5,e=>{knock(g,e,p,3.8);if(e.type!=='boss')e.stagger=1;});
  if(id==='flare')p.light=35;if(id==='veil')p.veil=12;
  p.bag[id]--;action(p,'use',.52);evt(g,'use',{kind:id,x:p.x,z:p.z});g.s.dirty=true;return true;
}
export function equip(g,id) {
  const p=g.s.p,item=items[id];if(!item)return;
  if(item.kind==='use'&&id!=='flask'&&p.bag[id]>0)p.quick=id;
  else if(p.gear.includes(id)&&['weapon','shield','spell'].includes(item.kind))p[item.kind]=id;
  g.s.dirty=true;
}
export function grant(s,id) {
  const p=s.p,i=items[id];
  if(i.kind==='use')p.bag[id]=(p.bag[id]||0)+1;
  else if(i.kind==='relic'){if(!has(p,id)){p.relics.push(id);s.stats.found++;} p.hp=Math.min(maxHP(p),p.hp);}
  else if(!p.gear.includes(id))p.gear.push(id);
}
function options(g,n) {
  const s=g.s,r=s.rooms[n.id],rng=random(s.seed^Math.imul(n.id+1,72677));if(r.options.length)return;
  const depth=n.depth+(n.type==='elite'?1:0);
  const eligible=s.lootPool.filter(id=>!s.p.gear.includes(id)&&!s.p.relics.includes(id))
    .map(id=>({id,rank:rng()**(1/(1+depth*(itemTier(id)-1)*1.6))}))
    .sort((a,b)=>b.rank-a.rank).map(v=>v.id);
  const pick=kind=>eligible.find(id=>items[id].kind===kind);
  if(n.type==='altar'){
    const pairs=[['heal',pick('relic')],['tithe',pick('spell')||'oil'],['offering','flask'],['respite',pick('weapon')||'dust']];
    r.options=pairs[r.altar].filter(Boolean);return;
  }
  r.options=[pick(n.type==='elite'?'relic':'weapon')||pick('spell'),pick('relic'),rng()<.5?'flask':(pick('shield')||pick('use'))].filter((v,i,a)=>v&&a.indexOf(v)===i);
  if(n.type==='treasure'&&pick('spell'))r.options[0]=pick('spell');
}
export const altarChoices={
  heal:[['Выпить из чаши','Drink from the cup'],['Восстановить 38 здоровья.','Restore 38 health.']],
  tithe:[['Отдать кровь','Pay the blood tithe'],['Потерять 12 здоровья за 8 осколков.','Trade 12 health for 8 shards.']],
  offering:[['Разбить урну','Break the urn'],['Получить 6 осколков.','Receive 6 shards.']],
  respite:[['Прикоснуться к камню','Touch the lodestone'],['Восстановить заряд магии и получить свет на 35 с.','Recharge magic and gain light for 35 s.']]
};
export function choose(g,id) {
  const {s,w}=g,n=w.nodes[s.now],r=s.rooms[n.id];if(!r?.options.includes(id)||r.claimed||!atLoot(g,n))return false;
  if(id==='tithe'&&s.p.hp<=12)return false;
  if(id==='heal')s.p.hp=Math.min(maxHP(s.p),s.p.hp+38*(has(s.p,'husk')?.75:1));
  else if(id==='tithe'){s.p.hp-=12;pay(g,'tithe'+n.id,8);}
  else if(id==='offering')pay(g,'offer'+n.id,6);
  else if(id==='respite'){s.p.spellCD=0;s.p.light=35;}
  else grant(s,id);
  r.claimed=true;if(n.type==='secret'){s.stats.secrets++;pay(g,'secret'+n.id,5);}
  s.dirty=true;evt(g,'loot',{x:n.x,z:n.z});return true;
}
export function hiddenDoor(g) {
  return g.w.secrets.find(n=>!g.s.rooms[n.id].revealed&&dist(g.s.p,n.doors[0].mid)<2.35);
}
export function atLoot(g,n) {
  const r=g.s.rooms[n.id];
  return !r.claimed&&(n.type!=='secret'||r.revealed)&&dist(g.s.p,n)<3.05&&(['treasure','altar','secret','haven'].includes(n.type)||(['battle','elite'].includes(n.type)&&r.status==='clear'));
}
export function interact(g) {
  const {s,w}=g,n=w.nodes[s.now];
  if(s.bossDown&&dist(s.p,portal(w))<3){finish(g,'win');return 'end';}
  const hidden=hiddenDoor(g);
  if(hidden){s.rooms[hidden.id].revealed=true;s.dirty=true;action(s.p,'use',.39);evt(g,'stone',{x:hidden.x,z:hidden.z});return 'secret';}
  if(!atLoot(g,n))return null;
  options(g,n);if(n.type==='haven')s.rooms[n.id].options=['heal','flask'];
  action(s.p,'use',.32);return 'loot';
}
export const portal=w=>({x:w.nodes[w.boss].x,z:w.nodes[w.boss].z-7.5});
function finish(g,outcome) {
  const s=g.s;if(s.outcome)return;s.outcome=outcome;g.meta.runs++;if(outcome==='win')g.meta.wins++;
  s.dirty=true;evt(g,'end',{outcome});
}
function knock(g,e,source,amount) {
  if(['boss','guardian'].includes(e.type))return;
  const a=bearing(source,e);move(g.w,e,Math.sin(a)*amount,Math.cos(a)*amount,.47,g.bars);
}
function hit(g,e,amount,poise=0) {
  if(e.hp<=0||e.type==='guardian'||e.type==='boss'&&g.s.seal!==g.w.boss)return;
  e.hp-=amount*(e.hex>0?1.35:1);e.alert=6;
  if(poise>=(e.type==='knight'?39:e.type==='boss'?120:18)){e.stagger=.36;e.state='recover';e.timer=.4;}
  evt(g,'hit',{x:e.x,z:e.z,typeId:e.type});
  if(e.hp<=0)die(g,e);
}
function die(g,e) {
  if(e.state==='dead')return;e.hp=0;e.state='dead';
  const s=g.s,p=s.p;s.stats.kills++;
  pay(g,'kill'+e.id,e.type==='boss'?30:e.type==='knight'?3:1);
  if(has(p,'sip'))p.hp=Math.min(maxHP(p),p.hp+3);
  if(has(p,'breath'))p.st=Math.min(100,p.st+16);
  if(e.type==='boss'){s.bossDown=true;s.seal=null;s.rooms[g.w.boss].status='clear';s.goal='exit';endHunt(g);}
  if(e.roam&&e.id%5===0)grant(s,'flask');
  evt(g,'death',{enemy:e.id,kind:e.type,x:e.x,z:e.z,dir:bearing(p,e)});s.dirty=true;
}
export function harm(g,source,amount,breaker=false) {
  const p=g.s.p;if(p.inv>0||g.s.outcome)return;
  if(p.act?.kind==='roll'&&p.act.t>.045&&p.act.t<.31+(has(p,'feather')?.10:0))return;
  if(p.blocking&&shieldOK(p)&&Math.abs(turn(bearing(p,source)-p.face))<1.17) {
    const cost=items[p.shield].cost*(has(p,'strap')?.65:1);
    if(!breaker&&expend(p,cost)){evt(g,'block',{x:p.x,z:p.z});p.inv=.1;return;}
    p.st=0;action(p,'break',.58);p.blocking=false;
  }
  if(p.ward>0&&p.wards>0){p.wards--;amount*=.22;evt(g,'block',{x:p.x,z:p.z});}
  p.hp=Math.max(0,p.hp-amount*(has(p,'scale')?.85:1));p.inv=.40;
  if(!p.act)action(p,'hurt',.22);
  evt(g,'hurt',{x:p.x,z:p.z});g.s.dirty=true;
  if(p.hp<=0){action(p,'dead',2);finish(g,'loss');}
}
function weapons(g,a) {
  const p=g.s.p,f=items[p.weapon].family;
  const swing=clamp((a.t-a.wind)/a.hit,0,1);
  for(const e of g.s.enemies) {
    if(e.hp<=0||a.hits.includes(e.id)||e.type==='guardian'||e.type==='boss'&&g.s.seal!==g.w.boss)continue;
    const size=e.type==='boss'?2.05:.45,range=dist(p,e);
    if(range>a.range+size||!visible(g.w,p,e,g.bars))continue;
    const offset=turn(bearing(p,e)-p.face);
    const swept=(f==='spear'||f==='maul')?0:(swing-.5)*a.arc*(a.combo%2?-1:1);
    if(Math.abs(turn(offset-swept))>a.arc*(f==='spear'?1:.77)+Math.atan2(size,Math.max(.5,range)))continue;
    a.hits.push(e.id);p.hits++;
    const damage=a.damage*(has(p,'thorn')?1.30:1)*(p.hp<maxHP(p)/3&&has(p,'bite')?1.30:1)*(has(p,'glass')&&p.hits%5===0?2:1)*(a.heavy&&has(p,'anvil')?1.28:1)*(a.combo===2&&has(p,'chain')?1.4:1);
    if(has(p,'briar')||p.weapon==='fang'&&a.combo===2)e.bleed=Math.min(7,e.bleed+2.2);
    if(has(p,'coal')&&a.heavy||p.weapon==='moon'&&a.combo===2)e.fire=3;
    hit(g,e,damage,a.poise);if(a.heavy&&e.hp>0)knock(g,e,p,(f==='maul'?1.65:.45)*(p.weapon==='cairn'?2:1));
  }
}
function updatePlayer(g,dt,input) {
  const p=g.s.p;
  for(const k of ['chain','spellCD','ward','light','veil','stDelay','inv'])p[k]=Math.max(0,p[k]-dt);
  const a=p.act;p.blocking=!!(input.block&&shieldOK(p)&&!a&&p.st>1);
  let dx=input.x||0,dz=input.z||0,len=Math.hypot(dx,dz),speed=0;
  let dir=p.yaw-Math.atan2(dx,dz);
  if(a){
    a.t+=dt;
    if(a.kind==='roll'){dir=a.dir;speed=Math.sin(Math.PI*clamp(a.t/a.total,0,1))*11;}
    if(a.kind==='swing'&&a.t>=a.wind&&a.t<=a.wind+a.hit){weapons(g,a);speed=items[p.weapon].family==='spear'?2.9:1.35;dir=p.face;}
    if(a.t>=a.total){p.act=null;if(a.kind==='swing'){p.chain=.62;if(a.buffer)strike(g,a.buffer==='heavy');}}
  }else if(len){
    const run=input.run&&!p.blocking&&p.st>2;
    speed=p.blocking?1.65:run?6.65:4.15;
    if(run){p.st=Math.max(0,p.st-dt*(has(p,'sandal')?3.5:7));p.stDelay=.22;}
    const aim=p.blocking?p.yaw:dir;p.face+=turn(aim-p.face)*Math.min(1,dt*14);
  }else if(p.blocking)p.face=p.yaw;
  if(speed){
    move(g.w,p,Math.sin(dir)*speed*dt,Math.cos(dir)*speed*dt,.43,g.bars);
    for(const e of g.s.enemies){
      if(e.hp<=0)continue;const r=e.type==='boss'?1.68:e.type==='guardian'?.82:.61,d=dist(p,e);
      if(d<r&&d>.001)move(g.w,p,(p.x-e.x)*(r-d)/d,(p.z-e.z)*(r-d)/d,.43,g.bars);
    }
    p.step+=speed*dt;p.motion=speed;
  }
  else p.motion=0;
  if(!p.stDelay&&(!a||a.kind==='use'))p.st=Math.min(100,p.st+dt*26*(p.blocking?.32:1)*(has(p,'spring')?1.25:1));
}
function discover(g) {
  const {w,s}=g,p=s.p,near=nearest(w,p),prior=s.now;
  const n=near.type==='secret'&&!s.rooms[near.id].revealed?w.nodes[near.links[0]]:near;
  s.now=n.id;if(!s.seen.includes(n.id)){s.seen.push(n.id);s.dirty=true;}
  if(prior!==n.id&&w.nodes[prior].links.includes(n.id)){
    const key=[prior,n.id].sort((a,b)=>a-b).join('-');if(!s.edges.includes(key))s.edges.push(key);s.lastVisited=prior;s.dirty=true;
  }
  if(!s.entered&&n.id===w.gate&&dist(p,n)<n.radius-1.6){s.entered=true;s.goal='heart';s.hint='fork';evt(g,'gate');s.dirty=true;}
  if(dist(n,p)>=n.radius-1.45)return;
  if(n.type==='haven'&&s.hunt.stage!=='idle')endHunt(g);
  if(!sealedType(n.type)||s.rooms[n.id].status!=='quiet'||s.seal!==null)return;
  if(n.type!=='boss'&&['warn','chase','search'].includes(s.hunt.stage)){s.rooms[n.id].deferred=true;return;}
  if(n.type==='boss')endHunt(g);
  if(s.rooms[n.id].deferred){
    if(!s.warning||s.warning.id!==n.id){s.warning={id:n.id,t:1.5};evt(g,'warning');}
    if(s.warning.t>0)return;
  }
  s.warning=null;s.seal=n.id;s.rooms[n.id].status='sealed';s.dirty=true;evt(g,'seal',{kind:n.type});s.hint=n.type==='boss'?'awaken':'sealed';
  if(n.type==='boss'){const e=s.enemies.find(e=>e.type==='boss');e.state='wake';e.timer=2;return;}
  const rng=random(w.seed+n.id*397), count=n.type==='elite'?2+n.depth%2:2+Math.floor(rng()*(n.depth+1));
  const types=n.depth===0?['soldier','skitter','statue']:n.depth===1?['soldier','cult','skitter','knight']:['knight','spawn','cult','statue'];
  for(let i=0;i<count;i++){
    const e=enemy(s,n,n.type==='elite'&&i===0?'knight':types[(n.variant+i)%types.length],i,false);
    if(dist(p,e)<4){e.x=n.x-(e.x-n.x)*.85;e.z=n.z-(e.z-n.z)*.85;}
    e.state='wake';e.timer=.80+i*.24;e.alert=10;
  }
}
function clear(g) {
  const {s,w}=g;if(s.seal===null||s.seal===w.boss)return;
  if(s.enemies.some(e=>!e.roam&&e.home===s.seal&&e.hp>0))return;
  const n=w.nodes[s.seal];s.rooms[n.id].status='clear';s.seal=null;s.stats.clears++;
  pay(g,'room'+n.id,(n.type==='elite'?7:3)+(has(s.p,'river')?2:0));evt(g,'clear');s.hint='reward';s.dirty=true;
}
function stepEnemy(g,e,target,speed,dt){
  const old={x:e.x,z:e.z};const angle=bearing(e,target);e.face+=turn(angle-e.face)*Math.min(1,dt*9);e.move=speed;
  const distance=dist(e,target);const delta=Math.min(speed*dt,distance);
  const radius=e.type==='boss'?1.35:.46;
  move(g.w,e,Math.sin(angle)*delta,Math.cos(angle)*delta,radius,g.bars);
  if(delta>.001&&dist(old,e)<delta*.4){
    const tangent=angle+(e.id%2?1:-1)*1.12;
    move(g.w,e,Math.sin(tangent)*delta,Math.cos(tangent)*delta,radius,g.bars);
  }
  e.act+=dist(old,e);
  if(e.type==='guardian'){
    const n=nearest(g.w,e);if(protectedType(n.type)&&dist(n,e)<n.radius-.2){e.x=old.x;e.z=old.z;}
  }
}
function approach(g,e,target,speed,dt,allowed=()=>true) {
  if(visible(g.w,e,target,g.bars)){stepEnemy(g,e,target,speed,dt);return;}
  const from=nearest(g.w,e),to=nearest(g.w,target),path=route(g.w,from.id,to.id,allowed);
  if(path.length>1){
    const door=from.doors.find(d=>d.id===path[1]),next=g.w.nodes[path[1]];
    const aim=visible(g.w,e,next,g.bars)?next:visible(g.w,e,door.mid,g.bars)?door.mid:from;
    stepEnemy(g,e,aim,speed,dt);
  }else if(from.id===to.id)stepEnemy(g,e,from,speed,dt);
}
export function huntSite(g) {
  const {w,s}=g,n=w.nodes[s.now],p=s.p;
  if(!s.entered||s.bossDown||s.seal!==null||n.type!=='junction'||n.links.length<2||dist(n,p)>n.radius-1||s.enemies.some(e=>e.hp>0&&e.type!=='boss'&&dist(e,p)<14))return null;
  const safe=id=>!['boss','outside'].includes(w.nodes[id].type);
  const step=paths(w,n.id,safe).steps;
  if(w.nodes.some(m=>m.type==='haven'&&(step.get(m.id)??99)<2))return null;
  const candidates=w.nodes.filter(m=>m.type==='junction'&&[2,3].includes(step.get(m.id))&&!visible(w,p,m));
  for(const m of candidates) {
    const approach=route(w,n.id,m.id,safe);
    // Keep an independent first turn to a real sanctuary, away from the Watch's approach.
    for(const exit of n.links){
      if(exit===approach[1]||!safe(exit))continue;
      const escapes=paths(w,exit,id=>safe(id)&&id!==n.id&&id!==m.id).keys;
      if(escapes.some(id=>w.nodes[id].type==='haven'))return m.id;
    }
  }
  return null;
}
function endHunt(g) {
  const h=g.s.hunt;if(!['warn','search','chase'].includes(h.stage))return;
  const e=g.s.enemies.find(e=>e.type==='guardian');if(e){evt(g,'depart',{enemy:e.id,kind:e.type,x:e.x,z:e.z});g.s.enemies=g.s.enemies.filter(v=>v!==e);}
  h.stage='done';h.left=0;h.age=0;g.s.hint='safe';evt(g,'safe');g.s.dirty=true;
}
function hunt(g,dt) {
  const {s,w}=g,h=s.hunt,p=s.p;h.age+=dt;
  if(!h.eligible||h.stage==='done'||s.bossDown)return;
  if(h.stage==='idle'){
    if(s.seen.length<5||h.age<36)return;
    h.age=30;const id=huntSite(g);if(id===null)return;
    h.node=id;h.stage='warn';h.left=5+(has(p,'ear')?5:0);s.hint='warning';evt(g,'warning');s.dirty=true;return;
  }
  h.left-=dt;if(h.left<=0){
    if(h.stage!=='warn'){endHunt(g);return;}
    if(['haven','boss','outside'].includes(w.nodes[s.now].type)||s.seal!==null){endHunt(g);return;}
    let n=w.nodes[h.node];
    if(dist(p,n)<13||visible(w,p,n)||w.nodes[s.now].links.length===1&&w.nodes[s.now].type==='junction'){
      const site=huntSite(g);if(site===null){endHunt(g);return;}h.node=site;n=w.nodes[site];
    }
    const e=enemy(s,n,'guardian',0,true);e.x=n.x;e.z=n.z;e.state='idle';e.opacity=0;
    h.stage='search';h.left=45+(s.seed%32);h.last={x:w.nodes[s.lastVisited].x,z:w.nodes[s.lastVisited].z};evt(g,'hunter',{x:e.x,z:e.z});s.dirty=true;
  }
}
function foes(g,dt) {
  const {s,w}=g,p=s.p,active=s.enemies.filter(e=>e.hp>0&&(dist(p,e)<45||e.type==='guardian'||!e.roam&&e.home===s.seal||e.fire||e.bleed));
  let attackers=active.filter(e=>e.state==='wind'&&dist(e,p)<6).length;
  for(const e of active) {
    if(e.hp<=0)continue;
    const cfg=ENEMIES[e.type],d=dist(e,p),boss=e.type==='boss',guard=e.type==='guardian';
    e.move=0;if(boss&&s.seal!==w.boss)continue;
    if(e.fire||e.bleed){const dmg=(e.fire?5*(has(p,'salt')?1.7:1):0)+(e.bleed?4.3:0);e.hp-=dmg*dt;if(e.hp<=0){die(g,e);continue;}}
    for(const k of ['root','stagger','fire','bleed','hex','alert'])e[k]=Math.max(0,e[k]-dt);
    if(e.root||e.stagger)continue;
    if(boss&&e.phase===1&&e.hp<=e.max*.5){e.phase=2;e.state='wake';e.timer=1.35;evt(g,'phase');s.dirty=true;}
    if(['wake','recover','release'].includes(e.state)){e.timer-=dt;if(e.timer<=0)e.state='idle';continue;}
    const sight=d<(guard?24:has(p,'ash')?10:17)&&visible(w,e,p,g.bars);
    let goal=p;
    if(guard){
      e.opacity=clamp((e.opacity??1)+dt/1.2,0,1);
      const h=s.hunt,allowed=id=>!protectedType(w.nodes[id].type);
      const inside=dist(p,w.nodes[s.now])<w.nodes[s.now].radius;
      if(sight&&(!inside||allowed(s.now))){h.stage='chase';h.last={x:p.x,z:p.z};}
      else {h.stage='search';goal=h.last||w.nodes[h.node];if(dist(e,goal)<1) {
        const node=nearest(w,e),opts=node.links.filter(allowed);const id=opts[(e.attack+Math.floor(h.left*.2))%opts.length];if(id!==undefined)h.last={x:w.nodes[id].x,z:w.nodes[id].z};
      }}
      if(h.stage==='search'){e.state='idle';approach(g,e,goal,3.1,dt,allowed);continue;}
    } else {
      if(e.roam&&(s.seal!==null||protectedType(w.nodes[s.now].type)&&dist(p,w.nodes[s.now])<w.nodes[s.now].radius||p.veil>0)){e.state='idle';approach(g,e,{x:e.homeX,z:e.homeZ},cfg.speed*.45,dt);continue;}
      if(e.type==='statue'&&e.state==='sleep'){if(d<4.2&&sight){e.state='wake';e.timer=.96;evt(g,'stone',{x:e.x,z:e.z});}continue;}
      if(sight){e.lastX=p.x;e.lastZ=p.z;e.alert=6;}
      if(!sight&&e.roam){goal=e.alert?{x:e.lastX,z:e.lastZ}:{x:e.homeX+Math.cos(s.time*.32+e.id)*1.6,z:e.homeZ+Math.sin(s.time*.32+e.id)*1.6};}
    }
    if(e.state==='wind'){
      e.timer-=dt;if(e.timer>0)continue;
      e.face=e.aim;
      if(e.type==='cult'||boss&&e.phase===2&&e.mode===2){for(const offset of boss?[-.43,0,.43]:[0])shot(g,'enemy',e,e.aim+offset,boss?8.8:7.6,cfg.damage,'shade');}
      else{
        const leap=e.type==='skitter'?1.05:e.type==='soldier'&&e.mode===1?.7:0;
        if(leap)move(w,e,Math.sin(e.aim)*leap,Math.cos(e.aim)*leap,.47,g.bars);
        const ring=boss&&e.mode===1||e.type==='spawn'&&e.mode===2;
        if(dist(e,p)<cfg.range+(ring?1.6:.4)&&visible(w,e,p,g.bars)&&(ring||Math.abs(turn(bearing(e,p)-e.aim))<(boss?1.5:e.type==='soldier'&&e.mode===1?.56:1.12)))harm(g,e,cfg.damage,e.type==='knight'&&e.mode!==1||boss&&ring);
        if(ring)evt(g,'pulse',{x:e.x,z:e.z,r:cfg.range+1.6});
      }
      e.state='release';e.timer=boss?(e.phase===2&&e.mode===0?.52:1.38):e.type==='knight'?1.45:.73+(e.id%3)*.10;
      evt(g,'blow',{x:e.x,z:e.z});continue;
    }
    const canSee=guard||sight||(!e.roam&&visible(w,e,p,g.bars));
    const attackRange=boss&&e.phase===2&&(e.attack%3===2)?12:cfg.range;
    if(canSee&&d<=attackRange&&attackers<(boss?3:2)){
      e.state='wind';e.mode=e.attack++%3;e.aim=bearing(e,p);e.face=e.aim;e.timer=cfg.wind*(boss&&e.phase===2?.8:1);e.wind=e.timer;attackers++;
      evt(g,'threat',{x:e.x,z:e.z,typeId:e.type});continue;
    }
    if(canSee&&e.type==='cult'&&d<5){const a=bearing(p,e);stepEnemy(g,e,{x:e.x+Math.sin(a),z:e.z+Math.cos(a)},cfg.speed,dt);continue;}
    if(d>1.3||!canSee){
      if(canSee&&!boss&&!guard&&attackers>0&&d<5){const flank=bearing(p,e)+(e.id%2?.66:-.66);goal={x:p.x+Math.sin(flank)*3.1,z:p.z+Math.cos(flank)*3.1};}
      approach(g,e,goal,cfg.speed*(e.roam&&!e.alert&&!guard?.47:1),dt);
    }
    // Separate bodies without preventing access to a door or melee range.
    if(d<1.02&&!boss){knock(g,e,p,dt*2.6);}
    for(const other of active)if(other.id<e.id&&other.hp>0&&dist(e,other)<.82)knock(g,e,other,dt*2);
  }
}
function missiles(g,dt) {
  const s=g.s;
  s.shots=s.shots.filter(q=>{
    const old={x:q.x,z:q.z};q.x+=Math.sin(q.dir)*q.speed*dt;q.z+=Math.cos(q.dir)*q.speed*dt;q.ttl-=dt;q.y=(q.y??1.05)+(q.vy||0)*dt;
    if(q.ttl<=0||q.y<.14||q.y>8.5||!visible(g.w,old,q,g.bars))return false;
    if(q.who==='enemy'&&q.y<1.94&&dist(q,s.p)<.73){harm(g,old,q.damage);return false;}
    if(q.who==='player')for(const e of s.enemies)if(e.hp>0&&q.y<(e.type==='boss'?7.2:e.type==='guardian'?4:2.23)&&dist(q,e)<(e.type==='boss'?2.15:.72)){
      if(q.kind==='hex'&&e.type!=='guardian')e.hex=6;hit(g,e,q.damage,15);return false;
    }
    return true;
  });
}
export function context(w,s,meta){return {w,s,meta,events:[],bars:barriers(w,s)};}
export function tick(g,dt,input={}) {
  const s=g.s;if(s.outcome)return;
  s.time+=dt;g.bars=barriers(g.w,s);
  if(s.warning)s.warning.t-=dt;
  updatePlayer(g,dt,input);discover(g);g.bars=barriers(g.w,s);hunt(g,dt);foes(g,dt);
  for(const e of s.enemies){
    if(e.hp<=0)continue;const d=dist(e,s.p),r=e.type==='boss'?1.68:e.type==='guardian'?.82:.61;
    if(d<r&&d>.0001)move(g.w,s.p,(s.p.x-e.x)*(r-d)/d,(s.p.z-e.z)*(r-d)/d,.43,g.bars);
  }
  missiles(g,dt);clear(g);
}

