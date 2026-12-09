#!/usr/bin/env python3
"""Raddrizza i righi curvi o storti di una scansione (pagine fotografate, libri rilegati).

uso: raddrizza.py pagina.png uscita.png c1,c2,...   (centri dei righi a metà pagina, da righi.py)

Segue ogni rigo lungo x e lo rende orizzontale; ogni fascia alta 240 px viene impilata
nell'immagine di uscita, nell'ordine dato. Pensato per interlinea 17-29 px (pagina a ~200 dpi):
a risoluzioni diverse ricampiona prima la pagina."""
import sys, numpy as np
from PIL import Image
src,out=sys.argv[1],sys.argv[2]; cs=[int(v) for v in sys.argv[3].split(',')]
g=np.array(Image.open(src).convert('L')); a=g<150; H,W=g.shape
def linee(x,c):
    xa,xb=max(0,x-30),min(W,x+30)
    prof=a[c-75:c+75, xa:xb].mean(axis=1)
    rows=np.where(prof>0.4)[0]; gr=[]
    for r in rows:
        if gr and r-gr[-1][-1]<=2: gr[-1].append(r)
        else: gr.append([r])
    ys=[c-75+sum(q)/len(q) for q in gr]
    return ys
bands=[]
for c0 in cs:
    pts={}
    # segue verso destra e verso sinistra da x=W//2
    for direction in (1,-1):
        c=c0; x=W//2
        while 150<x<W-40:
            ys=linee(x,c)
            # cerca 5 linee consecutive con passo 18-28
            best=None
            for i in range(len(ys)-4):
                s=ys[i:i+5]; d=np.diff(s)
                if d.min()>17 and d.max()<29:
                    m=np.mean(s)
                    if best is None or abs(m-c)<abs(best-c): best=m
            if best is not None and abs(best-c)<20:
                pts[x]=best; c=int(round(best))
            x+=20*direction
    xs=sorted(pts); ys=[pts[x] for x in xs]
    cen=np.interp(np.arange(W),xs,ys)
    band=np.full((240,W),255,np.uint8)
    for x in range(W):
        top=int(round(cen[x]))-120
        lo,hi=max(0,top),min(H,top+240)
        band[lo-top:hi-top,x]=g[lo:hi,x]
    bands.append(band); print(c0,len(xs),'punti', round(min(ys)),round(max(ys)))
Image.fromarray(np.vstack(bands)).save(out)
