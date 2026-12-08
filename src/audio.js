import {clamp} from './world.js';
export class Sound {
  constructor(settings){this.s=settings;this.on=false;this.next=0;this.notes=0;this.step=0;this.nextFootfall=0;this.footBeat=0;}
  async start(){
    try{
      if(!this.ctx){
        this.ctx=new (window.AudioContext||window.webkitAudioContext)();const c=this.ctx;
        this.master=c.createGain();this.music=c.createGain();this.fx=c.createGain();
        this.music.connect(this.master);this.fx.connect(this.master);this.master.connect(c.destination);
        const noise=c.createBuffer(1,c.sampleRate,c.sampleRate),out=noise.getChannelData(0);let seed=17643,last=0;
        for(let i=0;i<out.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;last=last*.47+((seed/4294967296)*2-1)*.53;out[i]=last;}
        this.noise=noise;this.levels();
      }
      this.on=true;await this.ctx.resume();
    }catch{this.on=false;}
  }
  levels(){if(!this.ctx)return;const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(this.s.master*.62,t,.04);this.fx.gain.setTargetAtTime(this.s.sfx,t,.04);this.music.gain.setTargetAtTime(this.s.music,t,.04);}
  pause(){this.on=false;if(this.ctx?.state==='running')this.ctx.suspend().catch(()=>{});}
  tone(hz,end,len,vol,kind='sine',pan=0,music=false,delay=0){
    if(!this.ctx||!this.on)return;const c=this.ctx,t=c.currentTime+delay,amp=c.createGain(),p=c.createStereoPanner();
    const src=kind==='noise'?c.createBufferSource():c.createOscillator();let filter;
    if(kind==='noise'){src.buffer=this.noise;src.loop=true;filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+len);src.connect(filter);filter.connect(amp);}
    else{src.type=kind;src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+len);src.connect(amp);}
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(Math.max(.001,vol),t+Math.min(len*.16,music?.35:.023));amp.gain.exponentialRampToValueAtTime(.0001,t+len);
    p.pan.value=clamp(pan,-1,1);amp.connect(p);p.connect(music?this.music:this.fx);src.start(t);src.stop(t+len+.02);src.onended=()=>{src.disconnect();filter?.disconnect();amp.disconnect();p.disconnect();};
  }
  event(e,g){
    const p=g.s.p,dx=(e.x??p.x)-p.x,dz=(e.z??p.z)-p.z;
    const pan=clamp((-dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/7,-1,1),v=1/(1+Math.hypot(dx,dz)*.08);
    const t=(a,b,l,vol,k='sine',delay=0)=>this.tone(a,b,l,vol*v,k,pan,false,delay);
    switch(e.type){
      case 'swing':t(2100,180,.20,.27,'noise');break;
      case 'hit':case 'blow':t(110,44,.16,.44,'triangle');t(2600,260,.12,.43,'noise');break;
      case 'hurt':t(98,35,.30,.42,'sawtooth');break;
      case 'block':t(1300,620,.28,.19,'triangle');t(720,440,.47,.12);break;
      case 'footfall':{
        const heavy=['knight','boss','statue'].includes(e.kind);
        t(heavy?190:470,heavy?38:81,heavy?.21:.12,heavy?.28:.15,'noise');
        if(['knight','soldier'].includes(e.kind))t(720,405,.16,.054,'triangle',.04);
        if(e.beat%3===0&&e.kind!=='statue')t(e.kind==='spawn'?320:940,135,.38,.085,'noise',.14);
        break;
      }
      case 'threat':t(e.typeId==='boss'?68:290,e.typeId==='boss'?150:410,.30,.17,'triangle');break;
      case 'magic':case 'use':case 'loot':t(410,676,.43,.24);t(641,818,.5,.13,'sine',.09);break;
      case 'gate':case 'seal':case 'stone':t(210,36,1.3,.57,'noise');t(85,40,1.7,.28);break;
      case 'warning':case 'hunter':t(57,42,2.1,.54,'triangle');t(86,59,2.1,.32,'sine',.36);break;
      case 'safe':case 'clear':t(196,196,.8,.25);t(293,293,1.2,.19,'sine',.29);break;
      case 'phase':case 'pulse':t(94,32,1,.48,'sawtooth');break;
      case 'death':t(430,32,.48,.42,'noise');break;
    }
  }
  update(g){
    if(!this.on||!this.ctx)return;const p=g.s.p,c=this.ctx.currentTime;
    if(p.step-this.step>.96||p.step<this.step){this.step=p.step;this.tone(470,65,.105,.27,'noise');this.tone(270,50,.14,.08,'noise',-.35,false,.085);}
    if(c>=this.nextFootfall){
      let foe=null,range=15;
      for(const e of g.s.enemies){
        if(e.hp<=0||e.move<=.1||e.type==='guardian')continue;
        const d=Math.hypot(e.x-p.x,e.z-p.z);
        if(d<range){foe=e;range=d;}
      }
      if(foe)this.event({type:'footfall',kind:foe.type,x:foe.x,z:foe.z,beat:++this.footBeat},g);
      this.nextFootfall=c+(foe?clamp(1.7/foe.move,.37,.9):.32);
    }
    if(c<this.next)return;this.notes++;const b=g.s.seal===g.w.boss,h=['chase','search'].includes(g.s.hunt.stage),phase=g.s.enemies.find(e=>e.type==='boss')?.phase||1;
    this.next=c+(b?(phase===2?.82:1.16):h?1.38:3.5+this.notes%4);
    if(b){const seq=[55,65.41,58.27,82.41,73.42,65.41,49,58.27],f=seq[this.notes%seq.length];
      this.tone(f,f,1.5,.30,'triangle',-.25,true);this.tone(f*1.5,f*1.5,1.9,.13,'sine',.32,true);this.tone(99,33,.3,.40,'noise',0,true);
    }else if(h){const e=g.s.enemies.find(e=>e.type==='guardian');this.event({type:'hunter',x:e?.x,z:e?.z},g);}
    else {this.tone(55,54,4.2,.17,'sine',-.24,true);this.tone(this.notes%3?82.4:87.3,82,3.8,.12,'triangle',.24,true);if(this.notes%3===0)this.tone(890,450,.38,.15,'sine',Math.sin(this.notes));}
  }
}

