import math, numpy as np, sys
from PIL import Image
def mosaic(z, xs, ys):
    W=(xs[1]-xs[0]+1)*256; H=(ys[1]-ys[0]+1)*256
    m=np.zeros((H,W),np.float32)
    for x in range(xs[0],xs[1]+1):
        for y in range(ys[0],ys[1]+1):
            a=np.asarray(Image.open(f'/tmp/dem/{z}/{x}/{y}.png').convert('RGB')).astype(np.float32)
            e=a[...,0]*256+a[...,1]+a[...,2]/256-32768
            m[(y-ys[0])*256:(y-ys[0]+1)*256,(x-xs[0])*256:(x-xs[0]+1)*256]=e
    return m
def equirect(m,z,xs,ys,lon0,lon1,lat0,lat1,res):
    lons=np.arange(lon0,lon1,res)+res/2; lats=np.arange(lat1,lat0,-res)-res/2
    n=2**z
    px=(lons+180)/360*n*256 - xs[0]*256
    la=np.radians(np.clip(lats,-85,85))
    py=(1-np.log(np.tan(la)+1/np.cos(la))/math.pi)/2*n*256 - ys[0]*256
    PX,PY=np.meshgrid(px,py)
    x0=np.clip(np.floor(PX).astype(int),0,m.shape[1]-2); y0=np.clip(np.floor(PY).astype(int),0,m.shape[0]-2)
    fx=PX-x0; fy=PY-y0
    v=(m[y0,x0]*(1-fx)*(1-fy)+m[y0,x0+1]*fx*(1-fy)+m[y0+1,x0]*(1-fx)*fy+m[y0+1,x0+1]*fx*fy)
    return v, lats
def lisser(a,k=1):
    p=np.pad(a,k,mode='edge'); s=np.zeros_like(a)
    for dy in range(-k,k+1):
        for dx in range(-k,k+1): s+=p[k+dy:k+dy+a.shape[0],k+dx:k+dx+a.shape[1]]
    return s/((2*k+1)**2)
def ombre(e,lats,res,exag):
    dy=res*111320.0; dx=dy*np.cos(np.radians(lats))[:,None]
    gy,gx=np.gradient(e)
    gx=gx/dx*exag; gy=-gy/dy*exag  # y vers le nord
    pente=np.arctan(np.hypot(gx,gy)); aspect=np.arctan2(gy,-gx)
    def lum(az,alt):
        az=math.radians(360-az+90); alt=math.radians(alt)
        return np.sin(alt)*np.cos(pente)+np.cos(alt)*np.sin(pente)*np.cos(az-aspect)
    s=0.6*lum(315,40)+0.25*lum(270,50)+0.15*lum(360,55)
    return np.clip(s,0,1)
def coder(e):
    g=np.where(e>=0, 128+127*np.sqrt(np.clip(e,0,6500)/6500), 127*(1-np.sqrt(np.clip(-e,0,6000)/6000)))
    return np.clip(g,0,255).astype(np.uint8)
def faire(nom,z,xs,ys,lon0,lon1,lat0,lat1,res,exag,q):
    m=mosaic(z,xs,ys)
    e,lats=equirect(m,z,xs,ys,lon0,lon1,lat0,lat1,res)
    e=lisser(e,1)
    es=np.maximum(e,0)
    s=ombre(es,lats,res,exag)
    # mer : relief des fonds très atténué
    sm=ombre(np.minimum(e,0)*0.3,lats,res,exag)
    s=np.where(e>0,s,0.5*sm+0.25)
    img=np.dstack([(s*255).astype(np.uint8),coder(e),np.zeros_like(coder(e))])
    im=Image.fromarray(img,'RGB')
    im.save(f'/tmp/build/{nom}.png',optimize=True)
    im.save(f'/tmp/build/{nom}.webp',quality=q,method=6)
    print(nom, im.size)
faire('relief-europe',6,(27,40),(12,27),-26,46,27,72,0.04,16,85)
faire('relief-monde',3,(0,7),(0,7),-180,180,-60,84,0.25,18,85)
faire('relief-coeur',7,(61,70),(39,47),-7,18,41,57,0.02,14,85)
