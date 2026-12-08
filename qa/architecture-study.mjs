// External inspection light and camera for reading the stone beyond the lantern.
// This module is used only by the Playwright capture script.
export async function geometryStudy(page,name) {
  await page.evaluate(name=>{
    const {view:v,g}=__game,w=g.w,p=g.s.p;
    const hall=w.nodes[w.nodes[w.gate].links.find(id=>w.nodes[id].type==='battle')];
    const gate=w.nodes[w.gate],boss=w.nodes[w.boss];
    const site=name==='gate'?gate:name==='heart'?boss:hall;
    const door=name==='gate'?gate.doors.find(d=>d.id===w.start):site.doors[0];
    const r=Math.hypot(door.mid.x-site.x,door.mid.z-site.z);
    const ux=(door.mid.x-site.x)/r,uz=(door.mid.z-site.z)/r;
    const point=(forward,side,y)=>[site.x+ux*forward+uz*side,y,site.z+uz*forward-ux*side];
    const studyLight=(color,power,at)=>{
      const light=new v.lantern.constructor(color,power,110,2);
      light.position.set(...at);v.scene.add(light);
    };
    studyLight(0xffdfbd,2350,point(site.radius*.70,-6,16));
    studyLight(0xacc7dd,2200,point(site.radius+17,10,24));
    studyLight(0xc0ccd0,1800,point(-site.radius*.78,3,21));
    v.scene.fog.near=80;v.scene.fog.far=135;
    const exterior=name==='gate'||name==='arch';
    const from=exterior?point(r+(name==='gate'?37:22),name==='gate'?8:2,name==='gate'?6.5:3.1)
      :point(site.radius*.83,1,site.radius*.84);
    const to=exterior?point(r,0,name==='gate'?12:9):point(-4,0,4.2);
    v.positionCamera=()=>{v.camera.far=160;v.camera.updateProjectionMatrix();v.camera.position.set(...from);v.camera.lookAt(...to);v.camera.updateMatrixWorld(true);};
    v.cullInterior=()=>{for(const entry of v.clusters.values())entry.root.visible=true;};
    v.render(g,0);
    document.querySelector('#hud').style.display='none';
    const legend=document.createElement('div');legend.textContent='ГЕОМЕТРИЯ  /  ТЕХНИЧЕСКИЙ СВЕТ';
    Object.assign(legend.style,{position:'fixed',left:'18px',bottom:'16px',padding:'8px 13px',
      background:'#171c1ee8',color:'#f4d8ac',font:'600 13px system-ui',letterSpacing:'.1em'});
    document.body.append(legend);
  },name);
}
