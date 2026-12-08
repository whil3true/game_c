import {T,group,loft,rod,plate,box,ring,bake,shape,geometry} from './mesh.js';
import {TAU,dist,random} from './world.js';
const as=[0xbba880,0x849f9b,0x907f93,0x687d78];
function faceGroup(parent,a,b){const g=group(parent,(a.x+b.x)/2,0,(a.z+b.z)/2);g.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);return g;}
function floor(root,mat,points,center,y=0){
  const pos=[],uv=[];const pts=points.map(v=>[v.x,y,v.z]),C=[center.x,y,center.z];
  for(let i=0;i<pts.length;i++){
    let a=pts[i],b=pts[(i+1)%pts.length];
    const cross=(a[2]-C[2])*(b[0]-C[0])-(a[0]-C[0])*(b[2]-C[2]);if(cross<0)[a,b]=[b,a];
    pos.push(...C,...a,...b);for(const v of [C,a,b])uv.push(v[0]/4.8,v[2]/4.8);
  }
  shape(root,geometry(pos,uv),mat);
}
function wall(root,m,s,depth,height,variant){
  const len=dist(s.a,s.b),g=faceGroup(root,s.a,s.b),h=height;
  const gbox=box(g,m['wall'+depth],0,h*.5,0,len+.035,h,.66);
  const ge=gbox.geometry.clone();const attr=ge.attributes.uv;
  for(let i=0;i<attr.count;i++)attr.setXY(i,attr.getX(i)*(len/5.5),attr.getY(i)*(h/4.5));gbox.geometry=ge;
  box(g,m.darkstone,0,.24,0,len+.06,.48,.96);box(g,m.stone,0,.52,0,len+.06,.10,1.0);
  if(h>4){
    box(g,depth===2?m.amethyst:m.darkstone,0,3.98,0,len+.09,.26,.83);
    if(variant%3===0)box(g,m.trim,0,4.22,0,len+.05,.22,.85);
    box(g,m.edge,0,h-.23,0,len+.1,.26,.92);
  }
  return g;
}
function pier(parent,m,x,z,h=5.1,r=.52,tint=m.stone){
  const g=group(parent,x,0,z);
  loft(g,m.darkstone,[[0,r*1.52,r*1.52],[.18,r*1.56,r*1.56],[.28,r*1.37,r*1.37],[.52,r*1.33,r*1.33],[.68,r*1.13,r*1.13]],8);
  loft(g,tint,[[.54,r,r],[h*.26,r*.96,r*.96],[h*.58,r*.84,r*.84],[h-.52,r*.86,r*.86],[h-.39,r*1.06,r*1.06]],8);
  for(const [y,w] of [[.72,1.09],[h*.48,.97],[h-.52,1.04]])loft(g,m.darkstone,[[y,r*w,r*w],[y+.09,r*(w+.07),r*(w+.07)]],8);
  loft(g,m.edge,[[h-.44,r,r],[h-.27,r*1.24,r*1.24],[h-.14,r*1.38,r*1.38],[h,r*1.39,r*1.39]],8);
  return g;
}
function ogive(g,m,half,spring,rise,band,deep,detail=8){
  for(const sign of [-1,1]){
    for(let i=0;i<detail;i++){
      const lo=i/detail+.003,hi=(i+1)/detail-.003;
      const p=(t,k)=>[sign*((half+k)*(1-t*t)),spring+(rise+k)*t];
      const b=plate(g,i%4===0?m.edge:m.stone,[p(lo,0),p(hi,0),p(hi,band),p(lo,band)],deep);b.position.z=0;
    }
  }
}
function banner(parent,m,x,y,z,len,mat=m.red){
  const g=group(parent,x,y,z);
  plate(g,mat,[[-.36,0],[.36,0],[.34,-len*.76],[.24,-len*.93],[.023,-len],[-.11,-len*.82],[-.19,-len*.94],[-.34,-len*.79]],.048);
  for(const s of [-1,1])rod(g,m.hem,[s*.29,-.06,.038],[s*.27,-len*.74,.038],.010,.012);
  for(const s of [-1,1])rod(g,m.hem,[0,-.28,.04],[s*.16,-.70,.04],.016,.016);
  rod(g,m.bronze,[-.48,.04,.025],[.48,.04,.025],.045,.045);
}
function sigil(g,m,x,y,z,r,kind='gold'){
  const c=group(g,x,y,z);ring(c,m[kind],0,0,0,r,.032*r+.01,24);
  for(const s of [-1,1]){
    rod(c,m[kind],[0,r*1.32,0],[s*r*.55,-r*.19,0],.035*r+.009,.032*r+.008,5);
    rod(c,m[kind],[s*r*.55,-r*.19,0],[0,-r*1.3,0],.032*r+.008,.018*r+.004,5);
  }
  rod(c,m[kind],[0,-r*.63,0],[0,r*.58,0],.024*r+.008);
}
function bowl(g,m,x,y,z,scale=1,kind='flame'){
  const base=group(g,x,y,z);base.scale.setScalar(scale);
  loft(base,m.bronze,[[0,.20,.20],[.085,.25,.25],[.16,.13,.13],[.28,.14,.14],[.42,.33,.33],[.49,.34,.34]],8);
  loft(base,m[kind],[[.46,.21,.21],[.64,.17,.17,0,.035],[.82,.12,.10,0,-.035],[1.08,.005,.006,.02,.08]],6);
  for(let i=0;i<4;i++){const a=i/4*TAU;rod(base,m.boots,[Math.sin(a)*.28,.41,Math.cos(a)*.28],[Math.sin(a)*.35,.69,Math.cos(a)*.35],.031,.006);}
  return base;
}
function doorFrame(root,m,n,door,lamps,grand=false){
  const g=faceGroup(root,door.left,door.right),half=dist(door.left,door.right)/2;
  // Face the relief toward the approach. Wall jambs keep the full passage clear.
  const h=grand?4.8:3.1,rise=grand?3.9:2.1, band=grand?.81:.47,px=half+.42;
  for(const side of [-1,1]){
    pier(g,m,side*px,0,h,grand?.71:.43);
    if(grand)pier(g,m,side*(px+1),-.10,h+1.6,.68,m.darkstone);
  }
  ogive(g,m,half,h,rise,band,grand?1.85:1.04,grand?11:7);
  for(const sideZ of [-1,1]){
    const face=group(g,0,0,sideZ*(grand?.99:.57));if(sideZ<0)face.rotation.y=Math.PI;
    for(const side of [-1,1]){
      rod(face,m.bronze,[side*(half+.07),.65,0],[side*(half+.07),h+.04,0],grand?.075:.044);
      const points=Array.from({length:10},(_,i)=>[side*(half+.035)*(1-(i/9)**2),h+(rise+.04)*i/9,.025]);
      for(let i=1;i<points.length;i++)rod(face,m.bronze,points[i-1],points[i],grand?.077:.047);
    }
    const kind=n.type==='elite'||n.type==='battle'?'ember':n.type==='haven'?'aqua':n.type==='boss'?'violet':'gold';
    sigil(face,m,0,h+rise+.09,.035,grand?.77:.32,kind);
  }
  if(grand){
    for(const side of [-1,1]){
      const x=side*(half+4.1);
      const f=group(g,x,0,0);
      box(f,m.wall0,0,5.08,0,5.1,10.16,2.1);
      for(const iz of [-1,1]){
        const face=group(f,0,0,iz*1.12);if(iz<0)face.rotation.y=Math.PI;
        pier(face,m,-1.69,.06,11.4,.62);pier(face,m,1.69,.06,11.4,.62);
        box(face,m.darkstone,0,7.2,.03,2.05,4.15,.22);
        const recess=group(face,0,0,.15);ogive(recess,m,.92,7.7,1.9,.26,.32,6);
        banner(face,m,0,8.52,.32,3.37);
        box(face,m.trim,0,4.35,.03,4.9,.55,.44);
        const altar=pier(face,m,0,1.06,2.04,.47);bowl(altar,m,0,2.04,0,1.55);
        const pos=altar.localToWorld(new T.Vector3(0,3.1,0));lamps.push({x:pos.x,y:pos.y,z:pos.z,color:0xffa354,power:62});
      }
      for(let j=0;j<3;j++){
        const shaft=pier(f,m,(j-1)*1.62,0,10.8+(j===1?2.45:.85),.50,m.darkstone);
        loft(shaft,m.edge,[[10.75+(j===1?2.45:.85),.63,.63],[12.35+(j===1?2.45:.85),.07,.07]],5);
      }
    }
    for(const side of [-1,1]){
      const arc=Array.from({length:12},(_,i)=>{const t=i/11;return [side*(half+band+.02)*(1-t*t),h+(rise+band+.02)*t];});
      plate(g,m.darkstone,[...arc,[0,10.4],[side*(half+band+1.1),10.4],[side*(half+band+1.1),h]],1.53);
      for(const z of [-.79,.79]){
        for(let i=0;i<3;i++)rod(g,m.stone,[side*(half+.52-i*.84),h+1.35+i*1.18,z],[side*(half+.52-i*.84),10.35,z],.081,.099,6);
      }
    }
    const top=group(g,0,0,0);box(top,m.darkstone,0,10.05,0,4.05,1.65,1.9);box(top,m.edge,0,10.82,0,4.58,.26,2.03);
    for(const z of [-1.04,1.04])sigil(top,m,0,10.05,z,.57,'gold');
  }
  return g;
}
function niche(g,m,x,z,depth,variant){
  const c=group(g,x,0,z);if(z<0)c.rotation.y=Math.PI;
  const h=2.18;
  plate(c,depth===2?m.abyss:m.black,[[-.70,.57],[.70,.57],[.70,2.4],[.46,2.85],[0,3.23],[-.46,2.85],[-.70,2.4]],.09);
  for(const sign of [-1,1]){rod(c,m.darkstone,[sign*.74,.47,.06],[sign*.74,h+.19,.06],.115,.09,7);}
  const border=group(c,0,0,.065);ogive(border,m,.70,h+.15,.89,.13,.18,4);
  box(c,m.edge,0,.53,.06,1.76,.17,.26);
  if(depth===1){
    for(let i=0;i<3;i++){const bx=(i-1)*.34,y=1.45+(i%2)*.24;
      rod(c,m.bronze,[bx,y+.21,.14],[bx,2.49,.14],.016,.016,5);
      loft(c,m.bronze,[[0,.155,.112],[.07,.15,.12],[.19,.079,.079],[.26,.051,.05]],7,bx,y,.14);}
  }else if(depth>=2){
    sigil(c,m,0,1.65,.16,.42,'bronze');
    for(let j=0;j<3;j++)rod(c,m.amethyst,[(j-1)*.26,.62,.18],[(j-1)*.16,1.15,.095],.082,.025,5);
  }else{
    loft(c,m.stone,[[.68,.22,.11],[.82,.33,.13],[1.29,.21,.10],[1.63,.24,.14],[1.75,.16,.105]],7,0,0,.13);
    loft(c,m.edge,[[1.65,.08,.08],[1.79,.15,.12],[1.98,.14,.12],[2.07,.072,.077]],6,0,0,.15);
    for(const sign of [-1,1])rod(c,m.darkstone,[sign*.18,1.56,.25],[0,1.24,.30],.048,.033,6);
  }
}
function reliquary(g,m,n){
  const c=group(g,n.x,0,n.z),type=n.type;
  c.rotation.y=(n.variant%7)*.4;
  if(type==='altar'||type==='haven'){
    const a=type==='haven'?m.jade:n.variant%2?m.amethyst:m.stone;
    loft(c,m.darkstone,[[0,1.16,.87],[.18,1.20,.9],[.32,.93,.72]],8);
    loft(c,a,[[.3,.81,.62],[.55,.62,.48],[.94,.57,.45],[1.06,.88,.62],[1.18,.92,.66]],8);
    for(const side of [-1,1]){
      rod(c,m.bronze,[side*.50,1.12,.06],[side*.43,1.62,0],.063,.052);
      rod(c,m.gold,[side*.43,1.62,0],[side*.20,1.92,-.04],.052,.008);
    }
    const gem=loft(c,type==='haven'?m.aqua:m.violet,[[1.27,.02,.02],[1.52,.16,.13],[1.81,.026,.016]],5);
    ring(c,m.bronze,0,1.59,0,.31,.023,16);gem.rotation.y=.42;
  }else if(type==='boss'){
    const rim=ring(c,m.trim,0,.015,0,16.9,.06,72);rim.rotation.x=Math.PI/2;
    const ring2=ring(c,m.bronze,0,.018,0,8.1,.053,56);ring2.rotation.x=Math.PI/2;
    for(let i=0;i<12;i++){
      const a=i/12*TAU,s=Math.sin(a),z=Math.cos(a);
      rod(c,m.trim,[s*8.15,.025,z*8.15],[s*16.8,.025,z*16.8],.032,.04,4);
    }
  }else{
    box(c,m.darkstone,0,.14,0,1.55,.28,.96);loft(c,m.stone,[[.21,.82,.49],[.36,.74,.43],[.58,.7,.41],[.67,.79,.48]],8);
    loft(c,m.bronze,[[.65,.78,.47],[.76,.75,.45],[.88,.59,.31],[.92,.47,.23]],8);
    for(const x of [-.40,.40])box(c,m.trim,x,.81,0,.074,.18,.77);
    sigil(c,m,0,.55,.47,.16,'gold');
  }
}
export function nodeMesh(w,n,m){
  if(w.layout===3)return titanChamber(w,n,m);
  const root=group(),lamps=[],depth=n.depth,outside=n.type==='outside',rng=random(n.variant+89);
  floor(root,m['floor'+depth],n.rim,n);
  const height=outside?1.18:n.type==='boss'?12.4:8.7+depth;
  for(const [i,s] of n.walls.entries()){
    const seg=wall(root,m,s,depth,height+(outside?0:(i%4)*.26),n.variant+i);
    if(!outside&&(i+n.variant)%3===1&&dist(s.a,s.b)>2.4){
      niche(seg,m,0,.42,depth,n.variant+i);
    }
    if(!outside&&(i+n.variant)%3===0&&dist(s.a,s.b)>2.0){
      const x=0,z=.50;
      if(n.type==='boss'||depth===2){
        const horn=group(seg,x,0,z);for(const sign of [-1,1])rod(horn,m.amethyst,[sign*.46,.2,0],[sign*.22,3.4,.18],.29,.17,6);
        rod(horn,m.bone,[0,3.2,.1],[.48,5.85,.45],.25,.025,5);
      }else pier(seg,m,0,.36,height-.32,.40,depth===1?m.jade:m.stone);
    }
  }
  for(const [i,d] of n.doors.entries()){
    const grand=n.type==='gate'&&d.id===w.start;
    const marked=grand||n.type==='gate'||['battle','elite','boss','haven','treasure','altar'].includes(n.type);
    if(marked)doorFrame(root,m,n.type==='gate'&&!grand?w.nodes[d.id]:n,d,lamps,grand);
    if(!outside&&!grand&&(i===0||n.type==='boss')){
      const f=faceGroup(root,d.left,d.right),x=3.63;
      const pillar=pier(f,m,x,0,1.55,.35);const special=n.type==='haven'?'aqua':depth===2?'violet':'flame';
      bowl(pillar,m,0,1.55,0,.88,special);const pos=pillar.localToWorld(new T.Vector3(0,2.2,0));
      lamps.push({x:pos.x,y:pos.y,z:pos.z,color:special==='aqua'?0x82e0c3:special==='violet'?0xcb9bcd:0xffac65,power:44});
    }
  }
  if(['altar','treasure','haven','secret','elite','battle','boss'].includes(n.type)){
    if(!['battle','elite'].includes(n.type))reliquary(root,m,n);
    if(['altar','haven'].includes(n.type))lamps.push({x:n.x,y:2.9,z:n.z+.5,color:n.type==='haven'?0x83dbc6:n.type==='altar'?0xd2a7d2:0xe9ad68,power:19});
  }
  if(n.ramparts){
    for(const [i,s] of n.ramparts.entries()){
      const shell=wall(root,m,s,0,9.7+(i===1?.4:0),n.variant);
      if(i===1){const f=pier(shell,m,0,0,12.4,.74,m.darkstone);loft(f,m.stone,[[12.4,.86,.86],[12.68,.78,.78],[14.12,.065,.09]],6);}
    }
  }
  if(outside){
    const c=group(root,n.x,0,n.z);
    const disc=ring(c,m.trim,0,.023,0,4.45,.052,42);disc.rotation.x=Math.PI/2;
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const x=side*(6.55+.45*j),z=5.4-j*4.8,h=3.2+j*1.2;
        const p=pier(c,m,x,z,h,.5);loft(p,m.edge,[[h,.55,.55],[h+1,.05,.05]],5);
      }
    }
    // A distant, unlit skyline beyond the cyclopean outer wall.
    for(let i=0;i<29;i++){
      const a=-1.52+i*.108,rad=42+rng()*24,x=Math.sin(a)*rad,z=-Math.cos(a)*rad,base=4+rng()*7,h=base+3+rng()*12;
      if(Math.abs(x)<4)continue;
      loft(c,m.darkstone,[[0,2.9,3.1],[base,2.4,2.5],[h,1.5,1.7],[h+2.6,.16,.3]],5,x,-.1,z);
    }
  }
  bake(root);return {root,lamps};
}
export function passageMesh(w,pass,m){
  if(w.layout===3)return titanGallery(w,pass,m);
  const a=w.nodes[pass.a],b=w.nodes[pass.b],depth=Math.min(a.depth,b.depth),ext=a.type==='outside'||b.type==='outside',root=group(),lamps=[];
  floor(root,m['floor'+depth],pass.rim,{x:(pass.rim[0].x+pass.rim[2].x)/2,z:(pass.rim[0].z+pass.rim[2].z)/2});
  for(const [side,s] of pass.walls.entries()){
    const len=dist(s.a,s.b),h=ext?1.3:9.4+depth*.7;
    const f=wall(root,m,s,depth,h,a.variant+side);
    const count=Math.max(1,Math.floor(len/6.2));
    for(let j=0;j<count;j++){
      const x=((j+.5)/count-.5)*len;
      if(!ext){
        pier(f,m,x,-.32,h-.12,.45,depth===1?m.jade:depth===2?m.amethyst:m.stone);
        if((j+side+a.variant)%4===0){
          const c=group(f,x,0,-.96);rod(c,m.bronze,[0,1.44,.55],[0,1.77,0],.07,.06,6);bowl(c,m,0,1.68,0,.81,depth===2?'violet':'flame');
          const p=c.localToWorld(new T.Vector3(0,2.32,0));lamps.push({x:p.x,y:p.y,z:p.z,color:depth===2?0xb58ec9:0xffac63,power:33});
        }
      if(j<count-1&&(a.variant+j+side)%3!==0)niche(f,m,x+len/count*.5,-.41,depth,a.variant);
      }else pier(f,m,x,0,2.9,.42);
    }
  }
  if(!ext&&dist(a,b)>32&&a.variant%4!==1){
    const center=group(root,(a.x+b.x)/2,0,(a.z+b.z)/2);center.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
    ogive(center,m,2.65,4.85,2.75,.43,.65,6);
    for(const side of [-1,1])pier(center,m,side*2.85,0,4.85,.34);
    if(a.variant%3===1)banner(center,m,1.86,5.2,.35,1.63,depth===1?m.coat:m.red);
  }
  bake(root);return {root,lamps};
}
export function rewardMesh(n,m){const g=group();reliquary(g,m,n);bake(g);return g;}
const sealField=new T.MeshBasicMaterial({color:0x99432e,transparent:true,opacity:.035,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
export function sealMesh(mat,width,height=4.3){
  const g=group(),half=width/2,spring=height*.6;
  const outline=[[-half,0],[half,0]];
  for(let i=0;i<=12;i++){
    const t=i*Math.PI/12;outline.push([half*Math.cos(t),spring+(height-spring)*Math.sin(t)]);
  }
  plate(g,sealField,outline,.026);
  for(const sign of [-1,1]){
    for(let j=0;j<3;j++){
      const y=.16+j*.95;
      rod(g,mat.ember,[sign*(half-.04),y,0],[-sign*(half-.04),y+1.24,0],.014,.011,5);
    }
  }
  sigil(g,mat,0,2.0,0,.68,'ember');bake(g);
  for(const band of g.children)band.castShadow=false;
  return g;
}
export function secretMesh(m,depth,width){
  const g=group();
  if(width){
    const l=width/2,thickness=4.5+depth*.75;
    masonryShell(g,m,{kind:'passage',a:{x:-l,z:0},b:{x:l,z:0},outerA:{x:-l,z:thickness},
      outerB:{x:l,z:thickness},height:26+depth*3,thickness},depth,1);
  } else box(g,m['wall'+depth],0,3.8,0,5.55,7.6,.41);
  for(const side of [-1,1]){const z=side*.216;const pts=[[-.54,4,z],[-.34,3.46,z],[-.47,2.73,z],[-.19,2.26,z],[-.31,1.56,z],[-.06,.92,z]];
    for(let i=1;i<pts.length;i++)rod(g,i===3?m.bronze:m.darkstone,pts[i-1],pts[i],.023,.018,4);
  }
  bake(g);return g;
}

// Chamber and gallery meshes use the same jambs, wall footprints and support
// centres as movement. Every coordinate below is in metres.
function masonryShell(root,m,s,depth,variant) {
  const pos=[],uv=[],len=dist(s.a,s.b),h=s.height;
  const quad=(a,b,c,d,w,h)=>{
    pos.push(...a,...b,...c,...a,...c,...d); uv.push(0,0,0,h,w,h,0,0,w,h,w,0);
  };
  const corners=[s.a,s.b,s.outerB,s.outerA];
  if(s.kind!=='passage') corners.reverse();
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    quad([a.x,0,a.z],[a.x,h,a.z],[b.x,h,b.z],[b.x,0,b.z],dist(a,b)/16,h/14);
  }
  quad(...corners.map(p=>[p.x,h,p.z]).reverse(),len/7,s.thickness/6);
  shape(root,geometry(pos,uv),m['wall'+depth]);
  const face=faceGroup(root,s.a,s.b),side=s.kind==='passage'?-1:1;
  if(side<0)face.rotation.y+=Math.PI;
  // Stagger the exposed lower courses. Shallow bevels catch a low grazing flame.
  const courseHeight=h<2?.61:1.75, rows=h<2?2:3;
  for(let row=0;row<rows;row++){
    const bond=5.1+(variant%3)*.65, shift=(row%2)*bond*.5;
    for(let start=-len/2-shift;start<len/2-.08;start+=bond){
      const l=Math.max(-len/2,start)+.035,r=Math.min(len/2,start+bond)-.035;
      if(r-l<.16)continue;
      const y=row*courseHeight+.045,top=y+courseHeight-.08,chamfer=Math.min(.18,(r-l)*.14);
      plate(face,(row+variant)%7===1?m.darkstone:m['quarry'+depth],
        [[l+chamfer,y],[r-.08,y],[r,y+.09],[r,top-.12],[r-.13,top],[l+.09,top],[l,top-.1],[l,y+chamfer]],
        .16+(row%2)*.08,.055);
    }
  }
  if(h>6){
    box(face,m.darkstone,0,h*.64,.09,len,.62,.34);
    box(face,m.stone,0,h-.6,.18,len,1.05,.72);
    if(variant%4===0&&len>3.8)niche(face,m,0,.25,depth,variant);
  }
}
function titanPier(root,m,s,depth){
  const r=s.radius,h=s.height,g=group(root,s.a.x,0,s.a.z);
  const base=[[0,r,r],[.42,r,r],[.64,.94*r,.94*r],[1.37,.91*r,.91*r],[1.63,.8*r,.8*r]];
  loft(g,m.darkstone,base,8);
  const rows=[[1.57,.79*r,.79*r]];
  const drums=Math.max(2,Math.round((h-3)/3.2));
  for(let i=1;i<=drums;i++){
    const y=1.6+i*(h-2.85)/drums,rad=r*(.81-.15*i/drums);
    rows.push([y-.11,rad,rad],[y-.04,rad*.978,rad*.978],[y,rad*.978,rad*.978],[y+.06,rad,rad]);
  }
  const shaft=loft(g,m['quarry'+depth],rows,depth>=2?7:8);
  if(depth===1){
    for(const sign of [-1,1])rod(g,m.jade,[sign*r*.60,1.43,r*.32],[sign*r*.49,h-.96,r*.32],r*.14,r*.10,6);
  }else if(depth>=2){
    for(const sign of [-1,1]){
      rod(g,m.amethyst,[sign*r*.77,.68,0],[sign*r*.61,h*.32,r*.24],r*.21,r*.14,5);
      rod(g,m.amethyst,[sign*r*.61,h*.32,r*.24],[sign*r*.38,h*.62,r*.34],r*.14,.028,5);
    }
  }
  tileShaft(shaft,h,r);
  loft(g,m.darkstone,[[h-1.3,r*.72,r*.72],[h-.99,r*.84,r*.84],[h-.84,r*.85,r*.85],
    [h-.62,r*.99,r*.99],[h-.23,r,r],[h,r*.96,r*.96]],8);
}
const shaftTiles=new WeakMap();
function tileShaft(mesh,height,radius) {
  let g=shaftTiles.get(mesh.geometry);
  if(!g){
    g=mesh.geometry.clone();const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*TAU*radius/4,uv.getY(i)*height/4);
    shaftTiles.set(mesh.geometry,g);
  }
  mesh.geometry=g;
}
function votive(parent,m,lamps,x,y,z,kind,scale=1){
  const c=bowl(parent,m,x,y,z,scale,kind),p=c.localToWorld(new T.Vector3(0,.78,0));
  const color={flame:0xffae6d,aqua:0x70ccbb,violet:0xc391db}[kind];
  lamps.push({x:p.x,y:p.y,z:p.z,color,power:21*scale,reach:4.7});
}
function titanArch(root,m,arch,lamps,lit){
  const {center,dx,dz,half,spring,height,role}=arch,g=group(root,center.x,0,center.z);
  g.rotation.y=-Math.atan2(dz,dx);
  const gate=role==='gate',gallery=role==='gallery',deep=gate?6:gallery?2.8:4.3;
  const band=gate?2.45:1.6, rise=height-spring, count=gate?7:5;
  for(const sign of [-1,1]){
    const p=(angle,thick)=>[sign*(half+thick)*Math.cos(angle),spring+(rise+thick)*Math.sin(angle)];
    for(let i=0;i<count;i++){
      const lo=i/count*Math.PI/2+.003,hi=(i+1)/count*Math.PI/2-.003;
      plate(g,i===count-1?m.edge:i%3===1?m.darkstone:m.stone,[p(lo,0),p(hi,0),p(hi,band),p(lo,band)],deep);
    }
    const x=sign*(half+(gate?1.10:role==='heart'?.95:.55));
    box(g,m.darkstone,x,spring-.58,0,gate?4.6:2.86,1.24,deep+.6);
    if(gate){
      // A broken shoulder rises above the gate. The human offerings sit at its foot.
      plate(g,m['wall0'],[[sign*(half+1),spring],[sign*(half+5.9),spring],[sign*(half+5.9),height+3.1],
        [sign*(half+4.4),height+4.4],[sign*(half+1.6),height+2.6]],deep-.3);
      box(g,m.trim,x,spring-.06,0,4.72,.38,deep+.71);
      box(g,m.tablet,x,4.42,-2.14,1.82,5.75,.65);
      for(const edge of [-1,1])box(g,m.darkstone,x+edge*1.02,4.47,-2.09,.24,6.20,.91);
    }
    if(lit&&(gate||sign===1)){
      const kind=role==='haven'?'aqua':role==='heart'||role==='altar'?'violet':'flame';
      // The entrance faces away from the node centre (local -Z at every door).
      const z=-(gate?2.4:1.38),y=gate&&sign===1?6.6:2.35;
      const shelf=sign*(half-.48),tip=sign*(half-1.06);
      box(g,m.darkstone,shelf,y-.22,z,2.14,.42,1.26);
      rod(g,m.bronze,[x,y-1.04,z+.40],[tip,y-.22,z-.30],.095,.080,6);
      votive(g,m,lamps,tip,y,z-.32,kind,gate?1.48:1.05);
      if(!gallery&&!gate){
        // A censer at the spring marks a ritual threshold even when the crown vanishes.
        const chainX=sign*(half-.84),high=spring-.95;
        rod(g,m.bronze,[chainX,spring+.10,-deep*.50],[chainX,high,-deep*.50],.034,.034,5);
        votive(g,m,lamps,chainX,high-.15,-deep*.50,kind,.95);
      }
    }
  }
  if(gate||role==='heart'){
    const z=-deep*.5;
    plate(g,m.darkstone,[[-1.78,height+1.26],[-1.09,height-.06],[0,height-1.26],[1.09,height-.06],[1.78,height+1.26],[1.43,height+2.47],[-1.43,height+2.47]],deep+.44);
    const seal=group(g,0,height+.55,z-.27); sigil(seal,m,0,0,0,.86,gate?'bronze':'violet');
    if(gate){box(g,m.stone,0,height-.92,z-.24,2.1,.45,1.2);votive(g,m,lamps,0,height-.71,z-.65,'flame',1.25);}
  }
}
function titanChamber(w,n,m){
  const root=group(),lamps=[],depth=n.depth;
  floor(root,m['floor'+depth],n.rim,n);
  for(const [i,s] of n.walls.entries())masonryShell(root,m,s,depth,n.variant+i);
  for(const s of n.supports)titanPier(root,m,s,depth);
  for(const [i,a] of n.arches.entries())titanArch(root,m,a,lamps,i===0||a.role==='gate');
  if(['altar','treasure','haven','secret','boss'].includes(n.type)){
    reliquary(root,m,n);
    if(n.type==='altar'||n.type==='haven')lamps.push({x:n.x,y:1.63,z:n.z,
      color:n.type==='haven'?0x83dbc6:0xcb9bcd,power:24,reach:4.2});
  }
  if(['battle','elite','boss'].includes(n.type)){
    // A single votive inside the room burns before, during and after a fight.
    const wall=n.walls.reduce((best,s)=>dist(s.a,s.b)>dist(best.a,best.b)?s:best);
    const f=faceGroup(root,wall.a,wall.b);
    box(f,m.tablet,0,3.54,.21,1.8,4.75,.26);
    box(f,m.darkstone,0,1.48,.46,1.9,.55,1.12);
    votive(f,m,lamps,0,1.76,.94,n.type==='boss'?'aqua':n.depth===2?'violet':'flame',1.22);
  }
  const c=group(root,n.x,0,n.z);
  if(n.type==='outside'||n.type==='gate'){
    for(const side of [-1,1]){
      box(c,m.bronze,side*1.63,.015,0,.082,.026,n.radius*1.78);
      for(let j=-2;j<=2;j++){
        const slab=box(c,m.trim,side*2.08,.018,j*2.7,.67,.026,.13);
        slab.rotation.y=side*.45;
      }
    }
  }
  if(['boss','battle','elite'].includes(n.type)){
    const outer=ring(c,m.darkstone,0,.023,0,n.radius-1.8,.24,72);outer.rotation.x=Math.PI/2;
    for(const d of n.doors){
      const yaw=Math.atan2(d.mid.x-n.x,d.mid.z-n.z);
      const axis=group(c);axis.rotation.y=yaw;
      for(const side of [-1,1]){
        box(axis,m.bronze,side*1.22,.032,n.radius-4.1,.085,.025,5.1);
        for(let j=0;j<3;j++)box(axis,m.trim,side*(1.46+j*.19),.035,n.radius-4.8+j*.8,.30,.03,.19);
      }
    }
  }
  for(const [i,s] of (n.ramparts||[]).entries())masonryShell(root,m,s,0,n.variant+i);
  bake(root);return {root,lamps};
}
function titanGallery(w,pass,m){
  const a=w.nodes[pass.a],b=w.nodes[pass.b],depth=Math.min(a.depth,b.depth),root=group(),lamps=[];
  const center=pass.rim.reduce((p,v)=>({x:p.x+v.x/4,z:p.z+v.z/4}),{x:0,z:0});
  floor(root,m['floor'+depth],pass.rim,center);
  for(const [i,s] of pass.walls.entries())masonryShell(root,m,s,depth,a.variant+i);
  for(const s of pass.supports)titanPier(root,m,s,depth);
  for(const [i,arch] of pass.arches.entries())titanArch(root,m,arch,lamps,(i+a.variant)%3===0);
  bake(root);return {root,lamps};
}
