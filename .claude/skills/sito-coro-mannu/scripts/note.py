#!/usr/bin/env python3
"""Ingrandisce una zona di spartito e scrive il nome delle note su ogni linea e spazio.

uso: note.py pagina.png uscita.png --righi 410:g,640:f [--x0 N --x1 N] [--zoom 2.5]

--righi  centri dei righi (da righi.py) con la chiave: g = violino (anche violino 8 sotto),
         f = basso. Le etichette sono le note SCRITTE, in notazione ABC e scientifica
         (es. "c/C5", "G,,/G2"): con clef=treble-8 in ABC si scrive la nota com'è sul rigo.
Le linee sono cercate a tratti di ~100 px seguendo il rigo, così le etichette restano giuste
anche su righi inclinati. In alto, in verde, le coordinate x della pagina originale: servono
per ritagliare battuta per battuta. Le pagine con interlinea piccola vengono ingrandite prima.
"""
import argparse
import numpy as np
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("pagina")
ap.add_argument("uscita")
ap.add_argument("--righi", required=True)
ap.add_argument("--x0", type=int, default=0)
ap.add_argument("--x1", type=int)
ap.add_argument("--zoom", type=float, default=2.5)
a = ap.parse_args()

orig = Image.open(a.pagina).convert("RGB")
W0, H0 = orig.size
x1_0 = a.x1 or W0
righi0 = [(int(r.split(":")[0]), r.split(":")[1]) for r in a.righi.split(",")]
SCALA = "CDEFGAB"


def nome(chiave, passo):
    """passo 0 = linea più bassa del rigo; positivo verso l'alto."""
    nota, ottava = ("E", 4) if chiave == "g" else ("G", 2)
    i = SCALA.index(nota) + passo
    n, o = SCALA[i % 7], ottava + i // 7
    abc = n.lower() + "'" * (o - 5) if o >= 5 else n + "," * (4 - o)
    return f"{abc}/{n}{o}"


def candidati(grigio, xa, centro, larghezza=100, alto=90):
    """Tutte le quintuple di linee equidistanti vicino al centro atteso."""
    H, W = grigio.shape
    ya = max(0, centro - alto)
    zona = grigio[ya:min(H, centro + alto), max(0, xa):min(W, xa + larghezza)]
    out = []
    for scuro in (150, 215, 236):
        for soglia in (0.7, 0.55, 0.4, 0.3):
            gruppi = []
            for r in np.where((zona < scuro).mean(axis=1) > soglia)[0]:
                if gruppi and r - gruppi[-1][-1] <= 2:
                    gruppi[-1].append(r)
                else:
                    gruppi.append([r])
            ys = [ya + sum(g) / len(g) for g in gruppi]
            for i in range(len(ys) - 4):
                w = ys[i:i + 5]
                d = np.diff(w)
                if d.min() > 8 and d.max() < 1.25 * d.min():
                    out.append(w)
    return out


# 1) interlinea della pagina, per portarla a ~20 px
grigio0 = np.array(orig.convert("L"))
misure = []
for c, _ in righi0:
    for xa in range(a.x0, x1_0, max(60, (x1_0 - a.x0) // 8)):
        for w in candidati(grigio0, xa, c, 160, 60):
            if abs(np.mean(w) - c) < 15:
                misure.append((w[4] - w[0]) / 4)
sp0 = float(np.median(misure)) if misure else 20.0
f = 20.0 / sp0 if sp0 < 16 else 1.0
img = orig.resize((int(W0 * f), int(H0 * f)), Image.LANCZOS) if f != 1 else orig
grigio = np.array(img.convert("L"))
x0, x1 = int(a.x0 * f), int(x1_0 * f)
righi = [(int(c * f), k) for c, k in righi0]

# 2) ritaglio ingrandito ed etichette
y0 = max(0, min(c for c, _ in righi) - 170)
y1 = min(grigio.shape[0], max(c for c, _ in righi) + 170)
z = a.zoom / f
rit = img.crop((x0, y0, x1, y1)).resize((int((x1 - x0) * z), int((y1 - y0) * z)), Image.LANCZOS)
d = ImageDraw.Draw(rit)
def disegna(w, xa, chiave):
    mezzo = (w[4] - w[0]) / 8
    for passo in range(-6, 15):
        y = (w[4] - passo * mezzo - y0) * z
        x = (xa - x0) * z
        col = (220, 0, 0) if passo % 2 == 0 else (0, 110, 230)
        d.line((x, y, x + 10, y), fill=col, width=2)
        d.text((x + 12, y - 6), nome(chiave, passo), fill=col)


# Il rigo si segue dal centro della zona verso i due lati: ogni tratto parte da dove
# era il precedente, così si resta sul rigo giusto anche se è inclinato o curvo.
passi = list(range(x0, x1, 100))
meta = len(passi) // 2
for centro, chiave in righi:
    for verso in (passi[meta:], passi[:meta][::-1]):
        atteso, tolleranza = centro, 30
        for xa in verso:
            cand = [w for w in candidati(grigio, xa, atteso) if 15 < (w[4] - w[0]) / 4 < 26]
            if not cand:
                continue
            w = min(cand, key=lambda w: abs(np.mean(w) - atteso))
            if abs(np.mean(w) - atteso) > tolleranza:
                continue
            atteso, tolleranza = int(np.mean(w)), 12
            disegna(w, xa, chiave)
for xx in range(0, rit.width, int(50 * f * z)):
    d.text((xx + 2, 2), str(a.x0 + int(xx / (z * f))), fill=(0, 150, 0))
rit.save(a.uscita)
print(f"salvato {a.uscita} {rit.size}  (interlinea pagina {sp0:.1f} px, ingrandimento interno x{f:.2f})")
