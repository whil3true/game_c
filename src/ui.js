import {assetURL} from './assets.js';
import {local,items,unlocks,price,ENEMIES} from './content.js';
import {maxHP,shieldOK,altarChoices,atLoot,portal,sensedSecrets,hiddenDoor} from './game.js';
import {dist} from './world.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={forward:['Вперёд','Forward'],back:['Назад','Back'],left:['Влево','Left'],right:['Вправо','Right'],run:['Бег','Sprint'],light:['Лёгкая атака','Light attack'],heavy:['Тяжёлая атака','Heavy attack'],block:['Блок','Block'],roll:['Перекат','Dodge'],cast:['Магия','Cast'],heal:['Лечение','Heal'],use:['Расходник','Use item'],interact:['Взаимодействие','Interact'],inventory:['Инвентарь','Inventory'],map:['Карта','Map'],pause:['Пауза','Pause']};
const groups={weapon:['Оружие','Weapons'],shield:['Щиты','Shields'],spell:['Обряды','Invocations'],relic:['Реликвии','Relics'],use:['Расходники','Consumables']};
const regions=[['Внешний круг','The Outer Ring'],['Остывшие хоры','The Cold Choir'],['Сросшиеся своды','The Grafted Vaults'],['Сердце лабиринта','The Labyrinth Heart']];
const rooms={outside:['Врата паломников','Pilgrims’ Gate'],gate:['Порог','The Threshold'],junction:['Каменные ходы','Stone passages'],battle:['Запечатанный зал','Seal chamber'],elite:['Зал испытаний','Ordeal chamber'],haven:['Убежище','Sanctuary'],treasure:['Сокровищница','Reliquary'],altar:['Алтарь','Ritual altar'],secret:['Скрытая ниша','Hidden niche'],boss:['Устье Беззвучия','The Mouth of Silence']};
export const duration=v=>Math.floor(v/60)+'∶'+String(Math.floor(v%60)).padStart(2,'0');
export function keyName(k,lang){
 if(!k)return '—';const key=({Mouse0:['ЛКМ','LMB'],Mouse1:['СКМ','MMB'],Mouse2:['ПКМ','RMB'],Space:['Пробел','Space'],ShiftLeft:['Shift','Shift'],ShiftRight:['R Shift','R Shift'],Escape:['Esc','Esc'],ControlLeft:['Ctrl','Ctrl']})[k];
 return key?local(key,lang):k.replace(/^Key|^Digit/,'');
}
function button(label,act,cls='wide',extra=''){return '<button class="'+cls+'" data-act="'+act+'" '+extra+'>'+label+'</button>';}
const icon=id=>'<img alt="" class="item-icon" src="'+assetURL('icons/'+id+'.png')+'">';
export class UI{
 constructor(app){this.app=app;this.el=document.querySelector('#ui');this.hud=document.querySelector('#hud');this.tab='weapon';this.keyPick=null;}
 get lang(){return this.app.data.settings.lang;}
 t(ru,en){return this.lang==='ru'?ru:en;}
 l(pair){return local(pair,this.lang);}
 k(id){return '<kbd>'+esc(keyName(this.app.data.settings.keys[id],this.lang))+'</kbd>';}
 panel(title,body,back='back',small=false){
  return '<div class="screen"><section class="panel '+(small?'narrow':'')+'"><header class="panel-head"><h2>'+title+'</h2>'+button(this.t('Назад','Back'),back,'back')+'</header><div class="scroll">'+body+'</div></section></div>';
 }
 item(id,action,mark='',disabled=false){
  const i=items[id],a=altarChoices[id];const title=i?this.l(i.name):this.l(a[0]),desc=i?this.l(i.desc):this.l(a[1]);
  return '<button class="itemrow" data-act="'+action+'" data-id="'+id+'" '+(disabled?'disabled':'')+'>'+(i?icon(id):'<img class="item-icon" alt="" src="'+assetURL('seal.png')+'">')+'<span class="info"><strong>'+title+'</strong><small>'+desc+'</small></span><span class="mark">'+mark+'</span></button>';
 }
 draw(){
  const app=this.app,d=app.data,g=app.g,s=g.s,p=s.p,view=app.mode,t=this.t.bind(this),nav=(text,action,primary=false,tail='')=>button(text+'<span class="arrow">'+(primary?'›':tail)+'</span>',action,primary?'primary':'');
  document.documentElement.lang=this.lang;document.querySelector('#vignette').style.display=d.settings.post?'':'none';
  this.el.innerHTML='';this.hud.innerHTML='';this.lastHud='';
  if(view==='play'){this.refresh();return;}
  if(view==='menu'){
    this.el.innerHTML='<section class="menu"><header class="top"><div class="brand"><img alt="" src="'+assetURL('seal.png')+'">GAME C</div><div class="toptools">'+button(t('EN','RU'),'lang','minor')+button(t('Полный экран','Fullscreen'),'full','minor')+'</div></header><div class="menucenter"><h1>'+t('Круг<span>безмолвия</span>','The Hushed<span>Ring</span>')+'</h1><div class="ruler"></div><nav class="nav">'+(d.run?nav(t('Продолжить','Continue descent'),'continue',true):'')+nav(t('Начать спуск','Begin descent'),'new',!d.run)+nav(t('Архив открытий','Archive'),'archive',false,'<small>◇ '+d.meta.shards+'</small>')+nav(t('Настройки','Settings'),'settings')+nav(t('Полевой устав','Field guide'),'guide')+'</nav></div><footer class="foot"><span class="version">GAME C &nbsp; / &nbsp; v'+__GAME_VERSION__+'</span><div class="place">'+this.l(regions[0])+'<strong>'+this.l(rooms.outside)+'</strong></div></footer></section>';return;
  }
  if(view==='pause'){this.el.innerHTML=this.panel(t('Передышка','Paused'),'<div class="stack">'+button(t('Вернуться в лабиринт','Resume descent'),'resume','wide primary')+button(t('Инвентарь','Inventory'),'inventory')+button(t('Карта','Map'),'map')+button(t('Полевой устав','Field guide'),'guide')+button(t('Настройки','Settings'),'settings')+button(t('Сохранить и выйти','Save and quit'),'quit')+'</div>','resume',true);return;}
  if(view==='replace'){this.el.innerHTML=this.panel(t('Начать новый спуск?','Begin a new descent?'),'<p>'+t('Текущий забег завершится. Осколки и купленные открытия останутся в архиве.','Your current descent will end. Shards and purchased discoveries stay in the archive.')+'</p><div class="stack">'+button(t('Начать заново','Start again'),'confirmnew','wide primary')+button(t('Сохранить текущий забег','Keep current descent'),'menu')+'</div>','menu',true);return;}
  if(view==='archive'){
    const list=unlocks.map(id=>this.item(id,'buy',d.meta.unlocked.includes(id)?t('Открыто','Unlocked'):'◇ '+price(id),d.meta.unlocked.includes(id)||d.meta.shards<price(id))).join('');
    this.el.innerHTML=this.panel(t('Архив открытий','Archive'),'<div class="statusline"><span class="tag">◇ '+d.meta.shards+' '+t('осколков','shards')+'</span></div><p>'+t('Покупка добавляет предмет в пул находок будущих забегов.','Each purchase adds an item to the loot pool of future descents.')+'</p><div class="stack">'+list+'</div>','menu');return;
  }
  if(view==='settings'){
    const st=d.settings;
    const range=(k,ru,en,min,max,step)=>'<label class="setting">'+t(ru,en)+'<input type="range" data-set="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+st[k]+'"><output>'+Math.round(st[k]*100)+'%</output></label>';
    const check=(k,ru,en)=>'<label class="setting">'+t(ru,en)+'<input type="checkbox" data-set="'+k+'" '+(st[k]?'checked':'')+'></label>';
    const select=(k,ru,en,opts)=>'<label class="setting">'+t(ru,en)+'<select data-set="'+k+'">'+opts.map(([v,n])=>'<option value="'+v+'" '+(v===st[k]?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
    const cat=(ru,en)=>'<div class="category">'+t(ru,en)+'</div>';
    this.el.innerHTML=this.panel(t('Настройки','Settings'),select('lang','Язык','Language',[['ru','Русский'],['en','English']])+cat('Изображение','Display')+select('quality','Пресет','Preset',[['low',t('Низкий','Low')],['medium',t('Средний','Medium')],['high',t('Высокий','High')]])+range('scale','Масштаб рендера','Render scale',.5,1.25,.05)+range('brightness','Яркость','Brightness',.65,1.65,.05)+check('shadows','Динамические тени','Dynamic shadows')+check('effects','Дополнительные частицы','Additional particles')+check('post','Виньетка','Vignette')+button(t('Переключить полный экран','Toggle fullscreen'),'full','minor')+cat('Звук','Audio')+range('master','Общий','Master',0,1,.05)+range('music','Музыка','Music',0,1,.05)+range('sfx','Эффекты','Effects',0,1,.05)+cat('Управление','Controls')+range('sensitivity','Чувствительность мыши','Mouse sensitivity',.25,2.5,.05)+'<div class="gridkeys">'+Object.entries(names).map(([id,n])=>'<div class="keyrow">'+this.l(n)+button(this.keyPick===id?t('Нажмите…','Press…'):esc(keyName(st.keys[id],this.lang)),'rebind','', 'data-id="'+id+'"')+'</div>').join('')+'</div>');return;
  }
  if(view==='guide'){
    const line=(ids,ru,en)=>'<p>'+ids.map(i=>this.k(i)).join(' ')+' &nbsp; '+t(ru,en)+'</p>';
    this.el.innerHTML=this.panel(t('Полевой устав','Field guide'),'<p class="tip">'+t('В сердце круглого лабиринта спит древняя сущность. Найдите её, одолейте и войдите в открывшийся выход. Гибель завершает забег.','An ancient presence sleeps at the heart of the circular labyrinth. Find it, defeat it, then enter the opened passage. Death ends a descent.')+'</p>'+
      line(['forward','back','left','right','run'],'Движение относительно камеры. Мышь направляет взгляд и удар.','Move relative to the camera. The mouse aims your view and attacks.')+
      line(['light','heavy','block','roll'],'Связывайте до трёх ударов. Щит держит удар спереди. Следите за выносливостью и замахом врага.','Chain up to three strikes. A shield guards the front. Watch stamina and the enemy’s windup.')+
      line(['cast','use','heal'],'Заклинания перезаряжаются. Настойки и прочие расходники заканчиваются.','Invocations recharge. Tinctures and other consumables are limited.')+
      line(['interact','map','inventory'],'Красные печати исчезают после зачистки. Осмотрите саркофаг, выберите находку и экипируйте её. Карта запоминает пройденные пути.','Red seals fall when the room is clear. Inspect the sarcophagus, choose a find and equip it. The map remembers explored paths.')+
      '<p>'+t('Низкий гул предупреждает о стражe. Он неуязвим. Скройтесь за поворотом или доберитесь до убежища с двойным знаком.','A low toll heralds the Watch. It is invulnerable. Break sight around a bend or reach a sanctuary marked with a double sign.')+'</p>');return;
  }
  if(view==='inventory'){
    const ids=this.tab==='use'?Object.keys(p.bag).filter(id=>p.bag[id]>0):this.tab==='relic'?p.relics:p.gear.filter(id=>items[id].kind===this.tab);
    const tabs=Object.entries(groups).map(([id,name])=>button(this.l(name),'tab',this.tab===id?'active':'','data-id="'+id+'"')).join('');
    const list=ids.map(id=>{const selected=[p.weapon,p.spell,p.shield,p.quick].includes(id);let mark=selected?t('Выбрано','Equipped'):'';if(id===p.shield&&!shieldOK(p))mark=t('Нужна свободная рука','Requires free hand');if(this.tab==='use')mark='×'+p.bag[id]+' '+(id===p.quick?'◆':'');return this.item(id,'equip',mark,this.tab==='relic'||id==='flask');}).join('');
    this.el.innerHTML=this.panel(t('Инвентарь','Inventory'),'<div class="tabstrip">'+tabs+'</div><div class="stack">'+(list||'<p>'+t('Пока нет находок этой категории.','No finds in this category yet.')+'</p>')+'</div>');return;
  }
  if(view==='loot'){const r=s.rooms[s.now];this.el.innerHTML=this.panel(this.l(rooms[g.w.nodes[s.now].type]),'<p>'+t('Выберите один дар. Остальные останутся в камне.','Choose one offering. The others will remain in the stone.')+'</p><div class="stack">'+r.options.map(id=>this.item(id,'choose','',id==='tithe'&&p.hp<=12)).join('')+'</div>','back',true);return;}
  if(view==='map'){
    this.el.innerHTML=this.panel(t('Карта лабиринта','Survey map'),'<canvas class="mapcanvas" id="chart"></canvas><div class="panel-foot"><small>'+t('Стрелка — вы · Ромб — находка · Двойной круг — убежище','Arrow · you　 Diamond · find　 Double ring · sanctuary')+'</small><small>'+s.seen.length+' '+t('мест','sites')+'</small></div>');this.map();return;
  }
  if(view==='result'){
    const last=d.last,win=last.outcome==='win';const row=(ru,en,v)=>'<div class="stat"><span>'+t(ru,en)+'</span><strong>'+v+'</strong></div>';
    this.el.innerHTML=this.panel(win?t('Возвращение','The return'):t('Спуск окончен','The descent ends'),'<p class="tip">'+(win?t('За порогом впервые слышен ветер. Устье умолкло, и вы вынесли память о нём наружу.','Beyond the threshold, the wind returns. The Mouth fell silent, and you carried its memory outside.'):t('Фонарь гаснет. Следующий паломник увидит иные ходы. Добытые осколки уже в архиве.','The lantern gutters. Another pilgrim will find other passages. Your shards are safe in the archive.'))+'</p>'+row('Время','Duration',duration(last.time))+row('Побеждено','Defeated',last.stats.kills)+row('Исследовано мест','Sites explored',last.explored)+row('Найдено реликвий','Relics found',last.stats.found)+row('Заработано осколков','Shards earned',last.stats.earned)+row('Оружие','Weapon',this.l(items[last.weapon].name))+row('Щит / обряд','Shield / invocation',(last.shield?this.l(items[last.shield].name)+' · ':'')+this.l(items[last.spell].name))+'<div class="ruler"></div>'+button(t('Новый спуск','Descend again'),'new','wide primary'),'menu',true);
  }
 }
 refresh(){
  const g=this.app.g,{w,s}=g,p=s.p,t=this.t.bind(this),n=w.nodes[s.now],boss=s.seal===w.boss? s.enemies.find(e=>e.type==='boss'):null;
  let hint='';
  if(s.bossDown&&dist(p,portal(w))<3)hint=this.k('interact')+t(' Войти в выход',' Cross the threshold');
  else if(hiddenDoor(g))hint=this.k('interact')+t(' Осмотреть трещину',' Examine the fissure');
  else if(atLoot(g,n))hint=this.k('interact')+t(' Осмотреть',' Inspect');
  else if(!s.entered)hint=this.k('forward')+' '+t('Пройти под свод · Мышь — камера','Pass beneath the arch · Mouse to look');
  else if(s.warning?.t>0&&s.warning.id===s.now)hint=t('На камне загорается печать…','The seal gathers on the stone…');
  else if(s.bossDown)hint=t('Выход открыт. Найдите светящееся кольцо.','The way is open. Find the luminous ring.');
  else if(s.seal!==null&&s.stats.clears===0&&!boss)hint=this.k('light')+' / '+this.k('heavy')+' '+t('Атака','Strike')+'　'+this.k('roll')+' '+t('Перекат','Dodge');
  else if(s.time<40)hint=this.k('map')+' '+t('Карта','Map')+'　'+this.k('inventory')+' '+t('Инвентарь','Inventory')+'　'+this.k('pause')+' '+t('Устав','Guide');
  const hp=Math.ceil(p.hp),st=Math.floor(p.st),ready=p.spellCD>0?Math.ceil(p.spellCD)+' '+t('с','s'):this.l(items[p.spell].name);
  const html='<div class="region"><span class="micro">'+this.l(regions[n.depth])+'</span><strong>'+this.l(rooms[n.type])+'</strong></div><div class="reticle"></div><div class="vitals"><img alt="" src="'+assetURL('seal.png')+'"><div class="vital-stack"><div class="line-label"><span>'+t('Здоровье','Vitality')+'</span><span>'+hp+' / '+maxHP(p)+'</span></div><div class="bar"><i style="width:'+Math.max(0,100*hp/maxHP(p))+'%"></i></div><div class="bar st"><i style="width:'+st+'%"></i></div></div></div><div class="resources"><span>'+this.k('heal')+t('Настойка','Tincture')+' ×'+(p.bag.flask||0)+'</span><span>'+this.k('cast')+ready+'</span><span>'+this.k('use')+this.l(items[p.quick].name)+' ×'+(p.bag[p.quick]||0)+'</span></div><div class="hint">'+hint+'</div>'+
  (boss?'<div class="bossbar"><div class="bosslabel">'+this.l(ENEMIES.boss.name)+'<span>'+(boss.phase===1?'I':'II')+'</span></div><div class="bar"><i style="width:'+Math.max(0,boss.hp/boss.max*100)+'%"></i></div></div>':'')+
  (['warn','chase','search'].includes(s.hunt.stage)?'<div class="huntmark">'+(s.hunt.stage==='warn'?t('Камень отзывается гулом…','The stone begins to toll…'):t('Дозорный пустоты близко','The Hollow Watch is near'))+'</div>':s.hint==='safe'&&s.hunt.age<5?'<div class="huntmark">'+t('Гул затих','The toll subsides')+'</div>':'');
  if(this.lastHud!==html){this.lastHud=html;this.hud.innerHTML=html;}
 }
 map(){
  const c=document.querySelector('#chart');if(!c)return;const ctx=c.getContext('2d');const {w,s}=this.app.g;
  const cw=c.clientWidth,ch=c.clientHeight;c.width=cw*devicePixelRatio;c.height=ch*devicePixelRatio;ctx.scale(devicePixelRatio,devicePixelRatio);
  const visited=s.seen.map(id=>w.nodes[id]);const known=new Set(s.seen);
  for(const n of sensedSecrets(w,s.p))if(!known.has(n.id))visited.push(n);
  const xs=visited.map(n=>n.x).concat(s.p.x),zs=visited.map(n=>n.z).concat(s.p.z),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  const scale=Math.min(3.2,(cw-54)/(x1-x0+12),(ch-48)/(z1-z0+12));const pt=n=>[(n.x-(x0+x1)/2)*scale+cw/2,(n.z-(z0+z1)/2)*scale+ch/2];
  ctx.strokeStyle='#25332e';ctx.lineWidth=1;for(let i=0;i<cw;i+=26){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,ch);ctx.stroke();}for(let i=0;i<ch;i+=26){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(cw,i);ctx.stroke();}
  for(const key of s.edges){const [a,b]=key.split('-').map(Number);ctx.strokeStyle='#a89d7a';ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(...pt(w.nodes[a]));ctx.lineTo(...pt(w.nodes[b]));ctx.stroke();}
  for(const n of visited){const [x,y]=pt(n),r=Math.max(3,Math.min(11,n.radius*scale*.43));ctx.strokeStyle='#c9b78c';ctx.fillStyle=known.has(n.id)?'#4f594a':'#171e1d';ctx.lineWidth=1.5;ctx.beginPath();
    if(['treasure','altar','secret'].includes(n.type)){ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();}else ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();if(n.type==='haven'){ctx.beginPath();ctx.arc(x,y,r+3,0,Math.PI*2);ctx.stroke();}}
  const [x,y]=pt(s.p);ctx.save();ctx.translate(x,y);ctx.rotate(-s.p.yaw);ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(5,-5);ctx.lineTo(0,-2);ctx.lineTo(-5,-5);ctx.closePath();ctx.fillStyle='#ffda87';ctx.strokeStyle='#171d18';ctx.fill();ctx.stroke();ctx.restore();
 }
}

