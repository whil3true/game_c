"""Raster catalogue plates, cut directly into a small pixel buffer."""
from PIL import Image,ImageDraw
from pathlib import Path
import math,random,json,subprocess
root=Path(__file__).resolve().parents[1]
out=root/'assets/icons';out.mkdir(exist_ok=True)
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {items} from './src/content.js'; console.log(JSON.stringify(items))"],cwd=root))
for idx,(key,item) in enumerate(data.items()):
    im=Image.new('RGBA',(96,96));d=ImageDraw.Draw(im);rng=random.Random(idx+12)
    edge='#b4a57e'; gold='#d3b77f'; silver='#bfc9bf'; shade='#61716b'; iron='#53625f'; dark='#373a31'
    def poly(pts,col):d.polygon(pts,fill=col,outline=dark,width=2)
    if item['kind']=='weapon':
        fam=item['family']
        im=Image.new('RGBA',(96,96));d=ImageDraw.Draw(im)
        h=46 if fam in ['sword','great','daggers'] else 30
        d.line((47,83,47,h),fill=dark,width=8);d.line((47,82,47,h),fill='#976e47',width=4)
        for y in range(66,81,4):d.line((44,y,51,y-2),fill=gold,width=2)
        if fam in ['sword','great','daggers','spear']:
            w={'great':10,'spear':8,'daggers':6}.get(fam,7)
            poly([(48,6 if fam!='daggers' else 21),(48+w,24),(49+w//2,h+6),(46-w//2,h+6),(47-w,25)],silver)
            d.polygon([(48,9 if fam!='daggers' else 23),(48,49),(48+w//2,h+4),(48+w-1,24)],fill=shade)
            if fam!='spear':d.line((33,h+5,61,h+5),fill=gold,width=5)
        elif fam=='axe':poly([(42,24),(54,25),(68,15),(72,28),(67,49),(54,51),(57,40),(43,38)],silver);d.line((68,21,63,45),fill=shade,width=3)
        else:poly([(33,20),(59,19),(66,26),(62,43),(34,44),(28,37)],shade);d.line((34,25,60,24),fill=silver,width=4);d.line((36,39,58,39),fill=gold,width=3)
        im=im.rotate(-36,Image.Resampling.BICUBIC)
    elif item['kind']=='shield':
        poly([(18,24),(47,11),(77,24),(72,59),(49,83),(24,61)],shade);d.line([(24,27),(47,17),(71,27),(67,57),(49,74),(30,58),(24,27)],fill=gold,width=3);d.ellipse((41,36,55,50),fill=gold)
    elif item['kind']=='use':
        tone=['#b46349','#be853e','#c5b88a','#a08f9f','#e6b959','#82a997'][idx%6]
        poly([(38,16),(55,16),(55,31),(66,44),(69,68),(61,79),(32,79),(25,66),(28,44),(38,31)],shade)
        poly([(33,49),(60,48),(64,65),(58,74),(35,73),(30,64)],tone);d.rectangle((36,12,57,20),fill=gold);d.line((31,42,37,35),fill=silver,width=3)
    elif item['kind']=='spell':
        col=['#dc9359','#96c0ac','#c6bd85','#b395c1'][idx%4]
        for j in range(3):d.arc((13+j*5,13+j*5,82-j*5,82-j*5),j*85,230+j*85,fill=col,width=2)
        poly([(47,11),(61,45),(47,82),(35,47)],col);d.line((47,25,47,69),fill=dark,width=4)
    else:
        n=3+idx%5;d.arc((22,3,73,53),2,178,fill=gold,width=2);d.ellipse((43,23,53,35),outline=gold,width=3)
        r=23+idx%5;pts=[(48+math.cos(-math.pi/2+j*math.tau/n)*r,55+math.sin(-math.pi/2+j*math.tau/n)*(r+4)) for j in range(n)]
        poly(pts,shade);d.line(pts+[pts[0]],fill=gold,width=3)
        for j in range(2+idx%4):
            a=rng.random()*math.tau;d.line((48+math.cos(a)*15,54+math.sin(a)*16,48+math.cos(a+2)*15,54+math.sin(a+2)*16),fill=silver,width=2)
        d.ellipse((44,50,52,58),fill='#b7806d' if key in ['thorn','husk'] else gold)
    im.resize((64,64),Image.Resampling.LANCZOS).save(out/(key+'.png'))

