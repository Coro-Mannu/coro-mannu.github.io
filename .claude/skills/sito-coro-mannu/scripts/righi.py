#!/usr/bin/env python3
"""Trova i righi (pentagrammi) in una pagina di spartito scansionata.

uso: righi.py pagina.png [--x0 N --x1 N]

Stampa un rigo per riga: numero, y della prima e dell'ultima linea, centro, interlinea.
Prova più soglie di scuro, perché molte scansioni hanno le linee grigio chiaro.
I centri servono poi a note.py (--righi centro:chiave,...).
"""
import argparse
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("pagina")
ap.add_argument("--x0", type=int)
ap.add_argument("--x1", type=int)
a = ap.parse_args()

grigio = np.array(Image.open(a.pagina).convert("L"))
H, W = grigio.shape
x0 = a.x0 if a.x0 is not None else W // 4
x1 = a.x1 if a.x1 is not None else W * 3 // 4


def linee(soglia_scuro, soglia_riga):
    prof = (grigio[:, x0:x1] < soglia_scuro).mean(axis=1)
    righe = np.where(prof > soglia_riga)[0]
    gruppi = []
    for r in righe:
        if gruppi and r - gruppi[-1][-1] <= 2:
            gruppi[-1].append(r)
        else:
            gruppi.append([r])
    return [sum(g) / len(g) for g in gruppi]


def righi(ys):
    trovati, i = [], 0
    while i + 4 < len(ys):
        w = ys[i:i + 5]
        d = np.diff(w)
        if d.min() > 6 and d.max() < 1.25 * d.min() and d.max() < 60:
            trovati.append(w)
            i += 5
        else:
            i += 1
    return trovati


def cerca(xa, xb):
    global x0, x1
    x0, x1 = xa, xb
    migliore, scelta = [], None
    for scuro in (150, 200, 215, 236):
        for riga in (0.5, 0.4, 0.3):
            r = righi(linee(scuro, riga))
            if len(r) > len(migliore):
                migliore, scelta = r, (scuro, riga)
    return migliore, scelta


# Più zone orizzontali: un rigo coperto da testo o pause in una zona si trova in un'altra.
zone = [(a.x0, a.x1)] if a.x0 is not None else [(W // 4, W * 3 // 4), (W // 8, W * 3 // 8), (W * 3 // 8, W * 5 // 8), (W * 5 // 8, W * 7 // 8)]
tutti = []
for xa, xb in zone:
    trovati, _ = cerca(xa, xb)
    for w in trovati:
        c = float(np.mean(w))
        if not any(abs(c - np.mean(t)) < (w[4] - w[0]) / 2 for t in tutti):
            tutti.append(w)
tutti.sort(key=lambda w: w[0])
if not tutti:
    print("Nessun rigo trovato: prova con --x0/--x1 su una zona senza testo, o raddrizza.py se i righi sono curvi.")
else:
    print(f"pagina {W}x{H}: {len(tutti)} righi")
    for n, w in enumerate(tutti, 1):
        print(f"rigo {n:2d}: y {w[0]:.0f}-{w[4]:.0f}  centro {np.mean(w):.0f}  interlinea {(w[4]-w[0])/4:.1f}")
