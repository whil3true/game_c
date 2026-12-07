"""Original repeatable raster surfaces and foundry marks. Python, Pillow, NumPy."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(__file__).resolve().parents[1] / 'assets'
out.mkdir(exist_ok=True)
rng = np.random.default_rng(21649)
N = 384
Y, X = np.mgrid[0:N, 0:N]
def field(size):
    grid = rng.normal(size=(size, size))
    fx, fy = X * size / N, Y * size / N
    ix, iy = fx.astype(int), fy.astype(int)
    a, b = fx % 1, fy % 1
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    return ((1-a)*(1-b)*grid[iy,ix]+a*(1-b)*grid[iy,(ix+1)%size]
            +(1-a)*b*grid[(iy+1)%size,ix]+a*b*grid[(iy+1)%size,(ix+1)%size])
broad, strata, grain = field(6), field(31), field(92)
noise = rng.normal(size=(N,N))
def save(name, value, rgb, moss=0):
    color = np.stack([value*k for k in rgb],axis=-1)
    color[:,:,1] += moss*np.maximum(0,broad-.22)
    img = Image.fromarray(np.uint8(np.clip(color,0,255)))
    img.save(out/(name+'.jpg'),quality=89,subsampling=0)
for i,(name,rows,cols,rgb) in enumerate([
    ('ashlar',6,3,(1.06,1.02,.91)),('schist',8,3,(.91,1.03,1.02)),
    ('basalt',5,4,(1,.94,1.08)),('flagstone',4,4,(1.02,1.00,.92))]):
    rowh=N/rows
    wy=(Y+1.6*strata+.8*grain)%N
    row=(wy//rowh).astype(int)
    wx=(X+1.9*strata+1.2*grain+row%2*N/cols*.5)%N
    col=(wx//(N/cols)).astype(int)
    ry=wy%rowh; rx=wx%(N/cols)
    seam=np.minimum(np.minimum(ry,rowh-ry),np.minimum(rx,N/cols-rx))
    surface=rng.normal(0,8,(rows,cols))[row,col]
    tone=134+surface+12*broad+7*strata+5*grain+5*noise
    tone+=15*np.exp(-abs(ry-3)/2)+10*np.exp(-abs(rx-3)/2)
    tone-=48*np.exp(-seam/1.45)+17*np.exp(-abs(ry-rowh)/4)
    fissure=np.abs(np.sin(X*math.tau/N*3+Y*math.tau/N+1.8*field(8)))
    tone-=np.maximum(0,.085-fissure)*270*(broad>0)
    save(name,tone,rgb,4)
save('rock',141+19*broad+10*strata+6*grain+6*noise,(1.02,1,.95),4)
save('hide',152+15*broad+13*strata+7*grain+4*noise - np.abs(np.sin(X*.19+2*strata))*10,(1.04,.98,.89))
save('iron',152+15*broad+8*strata+10*grain+3*noise+10*np.sin((X+Y)*.38)*(broad>.5),(1,1.02,1.02))
save('cloth',145+13*broad+6*strata+4*grain+5*np.sin(X*math.pi/2)+4*np.cos(Y*math.pi/2),(1,1,1))
# Chased bronze border. Every line is drawn directly onto raster pixels.
trim=Image.open(out/'iron.jpg').resize((384,96))
d=ImageDraw.Draw(trim)
for y in [3,9,83,90]:
    d.line((0,y,384,y),fill=(59,56,48),width=2)
    d.line((0,y+2,384,y+2),fill=(183,174,144),width=1)
for x in range(-24,410,48):
    d.line([(x-22,48),(x,16),(x+22,48),(x,79),(x-22,48)],fill=(64,61,50),width=3)
    d.line([(x-11,49),(x,31),(x+11,49),(x,66)],fill=(168,160,132),width=2)
    d.ellipse((x-2,45,x+3,50),fill=(70,64,44))
trim.save(out/'frieze.jpg',quality=92)
# Seal of the expedition: annular iron, split obelisk and an eclipsed sun.
S=320
seal=Image.new('RGBA',(S,S));d=ImageDraw.Draw(seal)
gold=(198,167,108,255); soft=(141,115,74,255)
for radius,width in [(135,2),(126,1),(96,2),(92,1)]:
    d.ellipse((160-radius,160-radius,160+radius,160+radius),outline=soft,width=width)
for i in range(64):
    a=math.tau*i/64; r=119 if i%4==0 else 124
    d.line((160+math.sin(a)*r,160+math.cos(a)*r,160+math.sin(a)*130,160+math.cos(a)*130),fill=gold,width=2)
for sign in [-1,1]:
    def side(points):return [(160+sign*x,y) for x,y in points]
    d.line(side([(4,222),(39,184),(24,144),(11,118),(7,75),(3,47)]),fill=gold,width=5)
    d.line(side([(5,206),(24,178),(10,143)]),fill=soft,width=3)
    d.polygon(side([(5,230),(19,210),(8,247),(2,264)]),fill=gold)
d.ellipse((148,134,172,158),outline=gold,width=3);d.ellipse((157,139,163,153),fill=gold)
seal.resize((192,192),Image.Resampling.LANCZOS).save(out/'seal.png')

