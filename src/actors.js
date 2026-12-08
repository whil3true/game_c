import {T,group,loft,rod,plate,box,ring,bake,free} from './mesh.js';
import {items} from './content.js';
import {clamp} from './world.js';
const cylinder=(g,m,y,r,h)=>loft(g,m,[[y,r,r],[y+h,r,r]],8);
export function weapon(parent,m,id){
  const g=group(parent),w=items[id]||items.vigil,f=w.family,alt=['needle','fang','toll','cairn','reed','moon'].includes(id);
  const haft=['maul','spear','axe'].includes(f),length=f==='spear'?1.62:f==='great'?.37:haft?.68:.22;
  const start=f==='spear'?-.61:-.11;
  rod(g,haft?m.leather:m.boots,[0,start,0],[0,length,0],haft?.029:.024,haft?.032:.028);
  for(let i=0;i<5;i++)cylinder(g,i===2?m.bronze:m.hide||m.leather,-.09+i*.055,.034,.014);
  loft(g,m.bronze,[[start-.075,.017,.024],[start-.035,.052,.044],[start,.032,.030]],6);
  if(['sword','daggers','great','spear'].includes(f)){
    const blade=f==='great'?1.12:f==='daggers'?.39:f==='spear'?.42:.79;
    const width=(f==='great'?.102:f==='daggers'?.046:f==='spear'?.069:.059)*(id==='needle'?.60:1);
    const tip=length+blade*w.reach;
    loft(g,m.steel,[[length,width*.57,.025],[length+.075,width,.036],[tip-.14,width*(alt?.60:.82),.019],[tip,.002,.003,0,alt&&f==='daggers'?.085:0]],4);
    if(f!=='spear')for(const s of [-1,1])rod(g,m.bronze,[0,length-.008,0],[s*(f==='great'?.22:.14),length+(alt?.08:-.035),.01],.026,.018,5);
    else cylinder(g,m.bronze,length-.09,.048,.095);
  }else if(f==='maul'){
    loft(g,alt?m.darkstone:m.armor,[[length-.12,.11,.11],[length-.06,.175,.16],[length+.19,.18,.165],[length+.24,.115,.11]],6);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(g,m.bronze,[Math.sin(a)*.17,length-.045,Math.cos(a)*.17],[Math.sin(a)*.18,length+.18,Math.cos(a)*.18],.021,.028,4);}
  }else{
    plate(g,m.steel,[[0,length+.09],[.09,length+.08],[.25,length+.20],[.30,length+.13],[.28,length-.07],[.20,length-.23],[.16,length-.12],[0,length-.035]],.065);
    cylinder(g,m.bronze,length-.11,.048,.20);
  }
  g.rotation.x=-.30;return g;
}
function shield(parent,m,id){
  const g=group(parent,0,.03,.025);g.rotation.y=-.83;
  if(id==='pavise'){
    plate(g,m.blued,[[-.215,.31],[0,.37],[.215,.31],[.19,-.18],[0,-.37],[-.19,-.18]],.085);
    for(const s of [-1,1])rod(g,m.gold,[s*.18,.28,.05],[0,-.31,.055],.012,.013);
    rod(g,m.steel,[0,-.28,.066],[0,.30,.066],.018,.021);
  }else{
    const disc=loft(g,m.blued,[[-.035,.13,.13],[-.015,.255,.255],[.015,.258,.258],[.048,.21,.21],[.085,.06,.06]],12);disc.rotation.x=Math.PI/2;
    ring(g,m.bronze,0,0,.03,.244,.017,12);const boss=loft(g,m.steel,[[0,.079,.079],[.055,.066,.066],[.085,.02,.02]],8);boss.rotation.x=Math.PI/2;
  }
  return g;
}
function hooked(parent,m,points,radii,sides=7) {
  for(let i=1;i<points.length;i++)rod(parent,m,points[i-1],points[i],radii[i-1],radii[i],sides);
}
function faceMask(g,m,stone=false,eye=m.void){
  loft(g,stone?m.stone:m.bone,[[-.108,.06,.075,.046],[-.055,.119,.096,.033],[.04,.132,.112,.02],[.13,.124,.092],[.165,.077,.066]],7);
  for(const s of [-1,1]){const brow=box(g,stone?m.darkstone:m.void,s*.051,.048,.122,.058,.027,.014);brow.rotation.z=s*.15;
    box(g,eye,s*.057,.046,.169,.034,.017,.012);}
  loft(g,stone?m.darkstone:m.bronze,[[-.09,.025,.02,.113],[.048,.018,.02,.132],[.07,.008,.01,.126]],5);
}
function cloak(g,m,mat,long,wide){
  const points=[];
  for(let i=0;i<10;i++){
    const a=-1.52+i*.338;const flare=Math.sin(i*2.7)*.050;
    points.push({top:[Math.sin(a)*.283,.21,-Math.cos(a)*.14],mid:[Math.sin(a)*.27,-.12,-.13-Math.cos(a)*.12+flare*.45],end:[Math.sin(a)*wide,-long+flare+.035*Math.cos(i*1.7),-.14-Math.cos(a)*.19+flare]});
  }
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];
    for(const [u,v] of [['top','mid'],['mid','end']]){
      const ps=[a[u],b[u],b[v],a[u],b[v],a[v]],pos=ps.flat(),geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,1,1,0,0,0],2));geom.computeVertexNormals();
      const mesh=new T.Mesh(geom,mat);g.add(mesh);
    }
    rod(g,m.hem,a.end,b.end,.009,.009,4);
  }
  for(const i of [1,2,7,8])hooked(g,m.hem,[points[i].top,points[i].mid,points[i].end],[.009,.008,.009],4);
}
export function actor(type,m,equip={}) {
  const root=group(),hip=group(root,0,.88,0),chest=group(hip,0,.32,0),head=group(chest,0,.36,0);
  const hero=type==='hero',knight=type==='knight',cult=type==='cult',statue=type==='statue',watch=type==='guardian',skit=type==='skitter',beast=type==='spawn'||type==='boss',big=type==='boss';
  const skin=statue?m.stone:beast?m.abyss:watch?m.bone:hero?m.coat:m.flesh;
  const main=hero?m.coat:knight?m.blued:cult?m.red:watch?m.shroud:statue?m.jade:beast?m.abyss:skit?m.hide||m.leather:m.armor;
  const armor=hero?m.armor:knight?m.armor:statue?m.stone:watch?m.bone:m.bronze;
  const s=big?3.05:watch?1.9:knight?1.23:statue?1.3:skit?.84:beast?1.18:1.04;
  root.scale.set(s*(knight?1.14:skit?.85:big?1.27:1),s*(watch?1.09:1),s);
  loft(hip,hero?m.leather:main,[[-.17,.23,.145],[-.07,.24,.15],[.06,.20,.14],[.19,.175,.115]],8);
  loft(chest,main,[[-.24,.185,.135],[-.16,.22,.15],[.06,.262,.174],[.19,.26,.15],[.24,.14,.12]],8);
  if(hero||knight||type==='soldier'||statue){
    loft(chest,armor,[[-.11,.211,.157],[-.035,.255,.178],[.12,.277,.175],[.18,.225,.143]],8);
    rod(chest,m.leather,[-.195,.19,-.158],[.15,-.23,-.145],.037,.039,4);
    for(let i=0;i<3;i++)box(chest,m.bronze,-.105+i*.059,.082-i*.066,-.174,.025,.028,.016);
  }
  loft(hip,m.boots,[[.025,.213,.157],[.107,.215,.157]],9);
  box(hip,m.bronze,0,.065,.158,.095,.074,.025);
  const mantle=group(chest);
  if(hero||watch||cult||knight)cloak(mantle,m,hero?m.cape:watch?m.shroud:cult?m.red:m.shroud,hero?.52:watch?.92:.74,hero?.31:.37);
  if(hero||cult||watch){
    loft(head,hero?m.cape:main,[[-.16,.165,.135,-.005],[-.10,.182,.15,-.014],[.045,.158,.143,-.04],[.18,.136,.14,-.035],[.225,.083,.09,-.05],[.239,.035,.038,-.078]],8);
    loft(head,m.void,[[-.095,.073,.052,.099],[.015,.106,.057,.105],[.112,.067,.041,.09]],7);
    if(cult||watch)faceMask(head,m,false,m.eye);
    if(hero){
      loft(head,m.coat,[[-.185,.149,.153,-.016],[-.138,.19,.156,-.02],[-.113,.173,.155,-.028]],9);
      for(const side of [-1,1])hooked(head,m.leather,[[side*.092,.19,-.09],[side*.114,.07,-.147],[side*.105,-.075,-.145],[side*.058,-.155,-.144]],[.009,.008,.009,.006],4);
      rod(head,m.hem,[-.12,.05,.083],[0,-.13,.144],.013,.018);rod(head,m.hem,[.12,.05,.083],[0,-.13,.144],.013,.018);}
  }else if(!beast){
    faceMask(head,m,statue);
    if(!skit){loft(head,armor,[[.075,.151,.142],[.15,.151,.132],[.22,.114,.117],[.249,.055,.072]],8);
      if(knight||statue)for(const d of [-1,1])hooked(head,armor,[[d*.11,.15,0],[d*.20,.28,-.04],[d*.19,.39,-.06]],[.05,.035,.001]);}
  }else{
    loft(head,m.abyss,[[-.21,.17,.13],[-.04,.24,.21,.03],[.15,.29,.21,-.055],[.28,.22,.19,-.09],[.38,.081,.12,-.12]],9);
    const mask=group(head,0,.12,.19);mask.scale.set(1.34,1.3,1);faceMask(mask,m,false,m.aqua);
    if(big)for(let i=0;i<9;i++){
      const a=i/8*Math.PI;const x=Math.cos(a),y=Math.sin(a);
      hooked(head,m.bone,[[x*.18,.11+y*.15,-.07],[x*.33,.16+y*.38,-.095],[x*.51,.20+y*.63,-.18],[x*.44,.2+y*.72,-.25]],[.068,.060,.038,.002]);
    }
  }
  const arms=[],legs=[],tentacles=[];
  for(const side of [-1,1]){
    const leg=group(hip,side*.116,-.08,0),shin=group(leg,0,-.375,.012);legs.push([leg,shin]);
    loft(leg,statue?m.rock||m.stone:hero?m.leather:main,[[-.39,.075,.079],[-.27,.086,.091],[-.065,.104,.11],[.02,.087,.08]],7);
    loft(shin,statue?m.stone:beast?skin:m.boots,[[-.364,.063,.078],[-.22,.071,.074],[-.07,.091,.092],[.014,.078,.079]],7);
    loft(shin,statue?m.darkstone:beast?m.abyss:m.boots,[[-.416,.073,.14,.054],[-.37,.078,.129,.054],[-.314,.067,.09,.019]],7);
    if(!beast&&!skit)loft(shin,armor,[[-.26,.062,.060,.03],[-.11,.089,.084,.026],[-.025,.084,.083,.03]],6);
    const upper=group(chest,side*.248,.132,0),lower=group(upper,side*.036,-.268,0),hand=group(lower,0,-.264,.015);arms.push([upper,lower,hand]);
    loft(upper,skin,[[-.282,.065,.077],[-.19,.087,.083],[-.04,.101,.092],[.035,.083,.081]],7);
    if(!skit&&!beast){loft(upper,armor,[[-.11,.107,.116],[-.068,.142,.135],[.042,.134,.13],[.094,.075,.083]],7);}
    loft(lower,beast?skin:statue?m.stone:m.leather,[[-.25,.052,.062],[-.12,.074,.079],[0,.067,.065]],7);
    loft(hand,statue?m.darkstone:beast?m.sinew:m.boots,[[-.088,.041,.066],[-.035,.063,.072],[.038,.052,.052]],6);
    if(watch||beast||skit)for(let i=0;i<3;i++)hooked(hand,m.bone,[[side*.018,-.04,i*.035-.032],[side*.044,-.13,i*.045-.04],[side*.028,-.19,i*.052-.025]],[.018,.012,.001],5);
    if(hero&&side===1||!hero&&type==='soldier'&&side===1||knight&&side===1||cult&&side===1||statue&&side===1){
      const blade=weapon(hand,m,hero?equip.weapon||'vigil':knight?'slab':cult?'lance':statue?'hammer':'cleaver');
      blade.rotation.x=1.34;blade.rotation.z=side*-.48;
    }else if(hero&&side===-1){
      if(items[equip.weapon]?.family==='daggers'){const b=weapon(hand,m,equip.weapon);b.rotation.x=1.87;}
      else if(['sword','axe'].includes(items[equip.weapon]?.family)&&equip.shield)shield(hand,m,equip.shield);
    }
  }
  if(hero){
    for(const side of [-1,1])loft(hip,m.leather,[[-.15,.072,.062],[-.12,.093,.070],[.015,.09,.066],[.045,.06,.059]],6,side*.213,0,-.075);
    const l=group(hip,-.285,-.13,-.23);l.scale.setScalar(1.16);cylinder(l,m.bronze,-.105,.075,.025);loft(l,m.flame,[[-.079,.054,.054],[.035,.062,.062],[.075,.039,.039]],6);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;rod(l,m.boots,[Math.sin(a)*.063,-.08,Math.cos(a)*.063],[Math.sin(a)*.063,.06,Math.cos(a)*.063],.009);}
    loft(l,m.bronze,[[.048,.078,.078],[.09,.038,.038]],6);ring(l,m.bronze,0,.105,0,.031,.009);
    for(const side of [-1,1]){
      const satchel=group(hip,side*.238,-.10,-.15);
      loft(satchel,m.leather,[[-.135,.069,.061],[-.080,.087,.078],[.09,.084,.071],[.115,.067,.06]],7);
      box(satchel,m.bronze,0,.033,-.074,.042,.034,.011);
    }
    const clasp=group(chest,0,-.013,-.254);ring(clasp,m.hem,0,0,0,.055,.006,12);
    for(const side of [-1,1])rod(clasp,m.hem,[0,.081,0],[side*.031,-.04,0],.006,.005,4);
    const scab=group(chest,.036,-.04,-.270);scab.rotation.z=-.66;
    loft(scab,m.boots,[[-.52,.025,.026],[-.45,.045,.028],[.32,.052,.036]],6);
    cylinder(scab,m.bronze,.28,.055,.043);cylinder(scab,m.bronze,-.48,.041,.022);
  }
  if(watch){
    for(const side of [-1,1]){
      hooked(head,m.bronze,[[side*.13,.09,-.025],[side*.24,.24,-.05],[side*.21,.38,-.095],[side*.29,.49,-.13]],[.044,.035,.02,.004],6);
      for(let j=0;j<3;j++){const circ=ring(chest,m.bronze,side*(.21+j*.018),-.018-j*.077,.135,.039,.008,7);circ.rotation.y=j*.6;}
      rags(side);
    }
    function rags(side){const strip=plate(chest,m.shroud,[[side*.06,.17],[side*.18,.12],[side*.20,-.35],[side*.11,-.82],[side*.08,-.43]],.024,.157);strip.rotation.z=side*.032;}
    rod(head,m.aqua,[0,-.065,.149],[0,.082,.14],.009,.006,4);
    for(const [up,lo] of arms){up.scale.y=1.19;lo.scale.y=1.17;}
  }
  if(beast){
    // A ribbed thoracic mouth and asymmetrical dorsal sails break up the human outline.
    const maw=group(chest,0,.037,.19);maw.scale.set(big?1.38:.85,big?1.36:.88,1);
    loft(maw,m.void,[[-.20,.048,.045],[-.112,.139,.087],[.04,.148,.086],[.15,.095,.073],[.212,.037,.034]],8);
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const y=-.12+i*.060,span=.098+.063*Math.sin((i+1)*.52);
        hooked(maw,m.bone,[[side*(span+.035),y+.073,-.015],[side*span,y+.026,.092],[side*(span-.048),y-.012,.116],[side*(span-.069),y-.044,.099]],[.028,.026,.015,.002],6);
      }
      hooked(head,m.bone,[[side*.17,.08,.008],[side*.30,.21,-.055],[side*.42,.23,-.19],[side*.49,.14,-.27]],[.073,.063,.029,.003],7);
      for(let j=0;j<(big?3:2);j++){
        const x=side*(.21+j*.062),base=.13-j*.09;
        hooked(chest,j%2?m.sinew:m.abyss,[[x,base,-.04],[x+side*.22,base+.20,-.15],[x+side*.32,base+.45,-.29],[x+side*.27,base+.56,-.39]],[.09,.08,.038,.004],7);
      }
    }
    loft(maw,m.aqua,[[-.142,.008,.008,.10],[-.021,.029,.012,.104],[.091,.015,.01,.101],[.149,.003,.008,.090]],5);
    for(const [leg] of legs)leg.scale.set(.73,.92,1.12);
  }
  if(beast||watch||cult)for(let i=0;i<(big?10:beast?6:watch?4:3);i++){
    const a=i/(big?10:beast?6:watch?4:3)*Math.PI*2,cos=Math.cos(a),sin=Math.sin(a);
    const tend=group(big||beast?chest:head,sin*.19,-.04,cos*.14),joints=[tend];let part=tend;
    const length=big?.38:beast?.25:.12;
    for(let j=0;j<4;j++){
      const r=(big?.11:beast?.072:.032)*(1-j*.22);
      const end=[sin*(j===0?.14:.06),-length,cos*(j===0?.17:.09)];rod(part,j%2?m.abyss:m.sinew,[0,0,0],end,r,r*.75);
      if(j<3){part=group(part,...end);joints.push(part);}
    }
    tentacles.push(joints);
  }
  // Merge each rigid body part while preserving its pivots.
  const groups=[];root.traverse(o=>{if(o.isGroup)groups.push(o);});for(const g of groups.reverse())if(g.children.some(o=>o.isMesh))bake(g,false);
  let omen=null;
  if(big||cult){
    omen=group(arms[1][2],0,-.18,.06);
    ring(omen,big?m.violet:m.ember,0,0,0,big?.13:.105,.014,14);
    for(const side of [-1,1])rod(omen,big?m.violet:m.ember,[0,-.12,0],[side*.12,.07,0],.014,.008,5);
    bake(omen);omen.visible=false;
  }
  return {root,hip,chest,head,mantle,arms,legs,tentacles,omen,type,home:root.scale.clone()};
}
export function animate(r,v,time){
  const hero=r.type==='hero',big=r.type==='boss',skit=r.type==='skitter',watch=r.type==='guardian';
  const speed=hero?v.motion:v.move,t=hero?v.step*2.7:v.act*2.9,walk=clamp(speed/4,0,1);
  const a=v.act&&typeof v.act==='object'?v.act:null,breath=Math.sin(time*2.4+v.x*.2);
  r.root.position.set(v.x,0,v.z);r.root.rotation.y=v.face;
  r.root.rotation.x=0;r.root.rotation.z=0;
  r.hip.position.y=.88+Math.sin(t*2)*.027*walk+breath*.009;
  r.chest.rotation.set((skit?.49:big?.17:0)+walk*.055,0,0);r.head.rotation.set(-r.chest.rotation.x*.52,breath*.025,0);
  r.mantle.rotation.x=walk*.065+Math.sin(t)*.024;
  for(let i=0;i<2;i++){
    const side=i?1:-1,w=Math.sin(t+(i?0:Math.PI))*walk;
    const [leg,shin]=r.legs[i],[up,lo]=r.arms[i];
    leg.rotation.set(w*.55,0,side*.042);shin.rotation.x=Math.max(0,-w)*.69+.06;
    up.rotation.set(-w*.37-(hero&&i?.27:.1),0,side*(skit?.42:.115));lo.rotation.set(-.21-Math.max(w,0)*.24,0,side*.025);
  }
  if(hero){
    const arm=r.arms[1][0],left=r.arms[0][0];
    if(v.blocking){left.rotation.x=-1.1;left.rotation.z=-.35;r.arms[0][1].rotation.x=-.62;r.chest.rotation.y=-.22;}
    if(a?.kind==='swing'){
      const f=items[v.weapon].family,prep=Math.min(a.t/a.wind,1),release=clamp((a.t-a.wind)/a.hit,0,1),relax=1-clamp((a.t-a.wind-a.hit)/a.recover,0,1);
      const sweep=(a.combo%2?-1:1)*relax,heavy=a.heavy?1.22:1;
      if(f==='spear'){arm.rotation.x=(-.40-1.42*release)*relax;r.arms[1][1].rotation.x=-.88*(1-release)*prep;left.rotation.x=-.65*relax;r.chest.rotation.y=(.68-1.26*release)*relax;}
      else if(f==='maul'||f==='axe'&&a.heavy){arm.rotation.x=(-2.55*prep+2.18*release)*relax;arm.rotation.z=.31*relax;r.chest.rotation.x=(-.23*prep+.55*release)*relax;left.rotation.x=arm.rotation.x*.82;}
      else {arm.rotation.x=(-1.12*prep-.37*release)*relax;arm.rotation.z=(.84*prep-.96*release)*sweep;arm.rotation.y=(-1.20*prep+2.56*release)*sweep*heavy;r.chest.rotation.y=(-.42*prep+1.15*release)*sweep;
        if(f==='great'||f==='daggers')left.rotation.x=(f==='great'?arm.rotation.x*.83:-1.6*release)*relax;}
    }
    if(a?.kind==='roll'){const f=clamp(a.t/a.total,0,1);r.root.rotation.x=f*Math.PI*2;r.root.position.y=Math.sin(f*Math.PI)*1.62;r.hip.rotation.x=.45*Math.sin(f*Math.PI);for(const l of r.legs)l[0].rotation.x=-.8*Math.sin(f*Math.PI);}
    else r.hip.rotation.x=0;
    if(a?.kind==='cast'||a?.kind==='use'){left.rotation.x=-1.78*Math.sin(a.t/a.total*Math.PI);r.head.rotation.x=.16;}
    if(a?.kind==='hurt'||a?.kind==='break')r.chest.rotation.z=.32*Math.sin(a.t/a.total*Math.PI);
    if(a?.kind==='dead'){r.root.rotation.z=1.48;r.root.position.y=.18;}
  }else{
    const charging=v.state==='wind'?clamp(1-v.timer/(v.wind||1),0,1):0,release=v.state==='release';
    if(r.omen){
      r.omen.visible=v.state==='wind'&&(big||r.type==='cult');
      r.omen.scale.setScalar(.28+.95*charging);
      r.omen.rotation.y=time*2.7;
    }
    if(charging||release){const pose=release?1:charging;
      r.chest.rotation.y=release?.68:-.55*pose;r.arms[1][0].rotation.x=release?-1.35:-2.36*pose;
      r.arms[1][0].rotation.z=.62*pose;r.arms[0][0].rotation.x=(big||watch||r.type==='cult'?-1.8:-.56)*pose;
      if(skit){r.chest.rotation.x+=.6*pose;r.hip.position.y-=.20*pose;}
      if(r.type==='soldier'&&v.mode===1){r.arms[1][0].rotation.x=release?-1.57:-.45*pose;r.chest.rotation.y=-.63*pose;r.legs[0][0].rotation.x=-.30*pose;}
      if(r.type==='knight'){r.arms[0][0].rotation.x=-2.2*pose;r.chest.rotation.x=(-.21+Number(release)*.65)*pose;r.legs[1][0].rotation.x=-.21*pose;}
      if(r.type==='cult'){r.arms[0][0].rotation.z=-.66*pose;r.arms[1][0].rotation.z=.73*pose;r.head.rotation.x=-.22*pose;}
      if(r.type==='statue'){r.chest.rotation.z=-.25*pose;r.hip.position.y-=.11*pose;}
      if(big&&v.mode===1){r.hip.position.y-=.20*pose;r.chest.rotation.x=-.30*pose;r.arms[0][0].rotation.z=-1.05*pose;r.arms[1][0].rotation.z=1.05*pose;}
      if(big&&v.mode===2&&v.phase===2){r.chest.rotation.y=0;r.head.rotation.x=-.24*pose;r.arms[1][0].rotation.x=-1.47*pose;r.arms[0][0].rotation.x=-1.47*pose;}
    }
    if(v.state==='sleep'&&r.type==='statue'){r.arms[1][0].rotation.x=-.63;r.arms[0][0].rotation.x=-.64;}
    if(v.stagger)r.chest.rotation.x=-.39;
    if(r.type==='guardian'&&v.opacity<1)r.root.position.y=-3.6*(1-v.opacity);
  }
  for(const [i,chain] of r.tentacles.entries())for(const [j,g] of chain.entries()){
    const phase=v.phase===2?1.6:1,amp=(big?.31:.16)*(v.state==='wind'?1.7:1);
    g.rotation.x=Math.sin(time*phase*1.8+i*1.8+j*.7)*amp+(big&&v.phase===2?-.18:0);
    g.rotation.z=Math.cos(time*phase*1.5+i+j*.64)*amp;
  }
}
// Short-lived constrained rigid links. Each joint keeps its length and collides with the floor.
export function ragdoll(r,dir){
  r.root.updateMatrixWorld(true);const parts=[],links=[];
  function body(g,parent){
    const p=g.getWorldPosition(new T.Vector3()),prev=p.clone().add(new T.Vector3(-Math.sin(dir)*.055,-.032,-Math.cos(dir)*.055));
    const mesh=group();mesh.position.copy(p);mesh.quaternion.copy(g.getWorldQuaternion(new T.Quaternion()));mesh.scale.copy(g.getWorldScale(new T.Vector3()));
    for(const m of g.children.filter(o=>o.isMesh)){const copy=m.clone();mesh.add(copy);}
    const idx=parts.length;parts.push({p,prev,mesh,orient:mesh.quaternion.clone()});
    if(parent!=null){const v=p.clone().sub(parts[parent].p);links.push({a:parent,b:idx,len:v.length(),axis:v.normalize()});}return idx;
  }
  const pelvis=body(r.hip),torso=body(r.chest,pelvis);body(r.head,torso);
  for(const [a,b,c] of r.arms){const u=body(a,torso),l=body(b,u);body(c,l);}
  for(const [a,b] of r.legs){const u=body(a,pelvis);body(b,u);}
  return {parts,links,life:5,source:r};
}
export function stepRagdoll(d,dt){
  d.life-=dt;
  for(const b of d.parts){const vel=b.p.clone().sub(b.prev).multiplyScalar(.978);b.prev.copy(b.p);b.p.add(vel);b.p.y-=9.81*dt*dt;}
  for(let j=0;j<5;j++){
    for(const l of d.links){const a=d.parts[l.a].p,b=d.parts[l.b].p,v=b.clone().sub(a),len=v.length()||1;v.multiplyScalar((len-l.len)/(2*len));a.add(v);b.sub(v);}
    for(const b of d.parts)if(b.p.y<.12){b.p.y=.12;b.prev.x+=(b.p.x-b.prev.x)*.22;b.prev.z+=(b.p.z-b.prev.z)*.22;}
  }
  for(const b of d.parts)b.mesh.position.copy(b.p);
  for(const l of d.links){const a=d.parts[l.a],b=d.parts[l.b],v=b.p.clone().sub(a.p).normalize();a.mesh.quaternion.setFromUnitVectors(l.axis,v).multiply(a.orient);}
}

